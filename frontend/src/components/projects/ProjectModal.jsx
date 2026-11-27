import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { projectService } from '../../services/projectService';

export const ProjectModal = ({
  isOpen,
  onClose,
  project,
  users = [],
  onSaved,
}) => {
  const isEditing = !!project;
  const [formData, setFormData] = useState({
    name: '',
    key: '',
    description: '',
    status: 'planning',
    priority: 'medium',
    start_date: '',
    end_date: '',
    budget: '',
    manager_id: '',
    member_ids: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (project && isOpen) {
      setFormData({
        name: project.name || '',
        key: project.key || '',
        description: project.description || '',
        status: project.status || 'planning',
        priority: project.priority || 'medium',
        start_date: project.start_date || '',
        end_date: project.end_date || '',
        budget: project.budget || '',
        manager_id: project.manager_id || '',
        member_ids: project.members ? project.members.map((m) => m.user_id) : [],
      });
    } else if (!project && isOpen) {
      setFormData({
        name: '',
        key: '',
        description: '',
        status: 'planning',
        priority: 'medium',
        start_date: '',
        end_date: '',
        budget: '',
        manager_id: '',
        member_ids: [],
      });
    }
  }, [project, isOpen]);

  const handleMemberToggle = (userId) => {
    setFormData((prev) => {
      const exists = prev.member_ids.includes(userId);
      return {
        ...prev,
        member_ids: exists
          ? prev.member_ids.filter((id) => id !== userId)
          : [...prev.member_ids, userId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.key.trim()) {
      setError('Project name and key are required');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const payload = {
        name: formData.name.trim(),
        key: formData.key.trim().toUpperCase(),
        description: formData.description.trim(),
        status: formData.status,
        priority: formData.priority,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
        budget: parseFloat(formData.budget) || 0,
        manager_id: formData.manager_id ? parseInt(formData.manager_id) : null,
      };

      if (!isEditing) {
        payload.member_ids = formData.member_ids;
        const created = await projectService.createProject(payload);
        if (onSaved) onSaved(created);
      } else {
        const updated = await projectService.updateProject(project.id, payload);
        if (onSaved) onSaved(updated);
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Project' : 'Create New Project'}
      subtitle={
        isEditing
          ? `Editing ${project.name}`
          : 'Define project scope, timeline, manager, and team members'
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg border border-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Input
              label="Project Name"
              required
              placeholder="e.g. NextGen Microservices Platform"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div>
            <Input
              label="Project Key"
              required
              placeholder="e.g. NMP-01"
              disabled={isEditing}
              value={formData.key}
              onChange={(e) => setFormData({ ...formData, key: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Description
          </label>
          <textarea
            rows={3}
            placeholder="High-level project goals, objectives, and deliverables..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full text-xs rounded-lg border border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 p-3"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: 'planning', label: 'Planning' },
              { value: 'active', label: 'Active' },
              { value: 'on_hold', label: 'On Hold' },
              { value: 'completed', label: 'Completed' },
            ]}
          />
          <Select
            label="Priority"
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Start Date"
            type="date"
            value={formData.start_date}
            onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
          />
          <Input
            label="End Date"
            type="date"
            value={formData.end_date}
            onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Budget (USD $)"
            type="number"
            step="1000"
            placeholder="e.g. 75000"
            value={formData.budget}
            onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
          />
          <Select
            label="Project Manager"
            value={formData.manager_id}
            onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
            options={[
              { value: '', label: 'Select Project Manager' },
              ...users.map((u) => ({
                value: u.id,
                label: `${u.full_name} (${u.role?.name || u.role})`,
              })),
            ]}
          />
        </div>

        {!isEditing && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Add Initial Team Members
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
              {users.map((u) => {
                const selected = formData.member_ids.includes(u.id);
                return (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => handleMemberToggle(u.id)}
                    className={`flex items-center gap-2 p-2 rounded-lg text-xs font-medium text-left border transition-all ${
                      selected
                        ? 'bg-blue-50 border-blue-300 text-blue-700 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => {}}
                      className="rounded text-blue-600 pointer-events-none"
                    />
                    <span className="truncate">{u.full_name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
          <Button variant="outline" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading}>
            {isEditing ? 'Update Project' : 'Create Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
