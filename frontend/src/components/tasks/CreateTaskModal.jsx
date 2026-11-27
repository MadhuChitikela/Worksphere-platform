import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { taskService } from '../../services/taskService';

export const CreateTaskModal = ({
  isOpen,
  onClose,
  projectId: defaultProjectId,
  projects = [],
  members = [],
  defaultStatus = 'todo',
  onTaskCreated,
}) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    project_id: defaultProjectId || '',
    priority: 'medium',
    status: defaultStatus,
    due_date: '',
    estimated_hours: 0,
    assignee_id: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setError('Task title is required');
      return;
    }
    const finalProjectId = defaultProjectId || formData.project_id;
    if (!finalProjectId) {
      setError('Please select a project');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const payload = {
        project_id: parseInt(finalProjectId),
        title: formData.title.trim(),
        description: formData.description.trim(),
        priority: formData.priority,
        status: formData.status || 'todo',
        due_date: formData.due_date || null,
        estimated_hours: parseFloat(formData.estimated_hours) || 0,
        assignee_id: formData.assignee_id ? parseInt(formData.assignee_id) : null,
      };

      const newTask = await taskService.createTask(payload);
      if (onTaskCreated) onTaskCreated(newTask);
      onClose();
      // Reset
      setFormData({
        title: '',
        description: '',
        project_id: defaultProjectId || '',
        priority: 'medium',
        status: defaultStatus,
        due_date: '',
        estimated_hours: 0,
        assignee_id: '',
      });
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Task"
      subtitle="Add an actionable work item with priority, deadline, and owner"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg border border-rose-200">
            {error}
          </div>
        )}

        {!defaultProjectId && (
          <Select
            label="Project"
            required
            value={formData.project_id}
            onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
            options={[
              { value: '', label: 'Select a project...' },
              ...projects.map((p) => ({ value: p.id, label: `${p.name} (${p.key})` })),
            ]}
          />
        )}

        <Input
          label="Task Title"
          required
          placeholder="e.g. Implement OAuth2 Refresh Token flow"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
        />

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Description
          </label>
          <textarea
            rows={3}
            placeholder="Detailed requirements, acceptance criteria, or links..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full text-xs rounded-lg border border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 p-3"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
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
          <Select
            label="Initial Status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: 'todo', label: 'To Do' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'review', label: 'Review' },
              { value: 'completed', label: 'Completed' },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Assignee"
            value={formData.assignee_id}
            onChange={(e) => setFormData({ ...formData, assignee_id: e.target.value })}
            options={[
              { value: '', label: 'Unassigned' },
              ...members.map((m) => ({
                value: m.id || m.user_id,
                label: m.full_name || m.user?.full_name,
              })),
            ]}
          />
          <Input
            label="Due Date"
            type="date"
            value={formData.due_date}
            onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
          />
        </div>

        <Input
          label="Estimated Hours"
          type="number"
          step="0.5"
          placeholder="e.g. 8.0"
          value={formData.estimated_hours}
          onChange={(e) => setFormData({ ...formData, estimated_hours: e.target.value })}
        />

        <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
          <Button variant="outline" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading}>
            Create Task
          </Button>
        </div>
      </form>
    </Modal>
  );
};
