import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  User,
  MessageSquare,
  Trash2,
  Send,
  AlertCircle,
  Tag,
  CheckCircle2,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { taskService } from '../../services/taskService';
import { commentService } from '../../services/commentService';
import { useAuth } from '../../context/AuthContext';

export const TaskDetailModal = ({
  task: initialTask,
  isOpen,
  onClose,
  onTaskUpdated,
  onTaskDeleted,
  members = [],
}) => {
  const { user, isAdmin, isProjectManager } = useAuth();
  const [task, setTask] = useState(initialTask);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialTask && isOpen) {
      setTask(initialTask);
      setEditData({
        title: initialTask.title,
        description: initialTask.description || '',
        status: initialTask.status,
        priority: initialTask.priority,
        assignee_id: initialTask.assignee_id || '',
        estimated_hours: initialTask.estimated_hours || 0,
        actual_hours: initialTask.actual_hours || 0,
      });
      loadComments(initialTask.id);
    }
  }, [initialTask, isOpen]);

  const loadComments = async (taskId) => {
    try {
      const data = await commentService.getComments(taskId);
      setComments(data);
    } catch (err) {
      console.error('Failed to load comments', err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      setSubmittingComment(true);
      const created = await commentService.addComment(task.id, newComment.trim());
      setComments((prev) => [...prev, created]);
      setNewComment('');
    } catch (err) {
      console.error('Failed to post comment', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await commentService.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      console.error('Failed to delete comment', err);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const updated = await taskService.updateStatus(task.id, { status: newStatus });
      setTask(updated);
      if (onTaskUpdated) onTaskUpdated(updated);
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const handleSaveEdit = async () => {
    try {
      setSaving(true);
      const payload = {
        title: editData.title,
        description: editData.description,
        status: editData.status,
        priority: editData.priority,
        assignee_id: editData.assignee_id ? parseInt(editData.assignee_id) : null,
        estimated_hours: parseFloat(editData.estimated_hours) || 0,
        actual_hours: parseFloat(editData.actual_hours) || 0,
      };
      const updated = await taskService.updateTask(task.id, payload);
      setTask(updated);
      setIsEditing(false);
      if (onTaskUpdated) onTaskUpdated(updated);
    } catch (err) {
      console.error('Failed to update task', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async () => {
    if (window.confirm(`Are you sure you want to delete task "${task.title}"?`)) {
      try {
        await taskService.deleteTask(task.id);
        if (onTaskDeleted) onTaskDeleted(task.id);
        onClose();
      } catch (err) {
        console.error('Failed to delete task', err);
      }
    }
  };

  if (!task) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Task' : task.title}
      subtitle={`Created on ${new Date(task.created_at).toLocaleDateString()}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Status:</span>
            <select
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="text-xs font-semibold rounded-lg border-slate-200 bg-slate-50 py-1 px-2.5 text-slate-800 focus:ring-blue-500"
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {!isEditing ? (
              <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
                Edit Details
              </Button>
            ) : (
              <Button size="sm" variant="primary" loading={saving} onClick={handleSaveEdit}>
                Save Changes
              </Button>
            )}

            {(isAdmin || isProjectManager) && (
              <Button size="sm" variant="danger" icon={Trash2} onClick={handleDeleteTask}>
                Delete
              </Button>
            )}
          </div>
        </div>

        {/* Task Details / Edit Form */}
        {isEditing ? (
          <div className="space-y-4">
            <Input
              label="Task Title"
              value={editData.title}
              onChange={(e) => setEditData({ ...editData, title: e.target.value })}
              required
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={editData.description}
                onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                className="w-full text-sm rounded-lg border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 p-3"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Priority"
                value={editData.priority}
                onChange={(e) => setEditData({ ...editData, priority: e.target.value })}
                options={[
                  { value: 'low', label: 'Low' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'high', label: 'High' },
                  { value: 'critical', label: 'Critical' },
                ]}
              />
              <Select
                label="Assignee"
                value={editData.assignee_id}
                onChange={(e) => setEditData({ ...editData, assignee_id: e.target.value })}
                options={[
                  { value: '', label: 'Unassigned' },
                  ...members.map((m) => ({
                    value: m.id || m.user_id,
                    label: m.full_name || m.user?.full_name,
                  })),
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Estimated Hours"
                type="number"
                step="0.5"
                value={editData.estimated_hours}
                onChange={(e) => setEditData({ ...editData, estimated_hours: e.target.value })}
              />
              <Input
                label="Actual Hours Logged"
                type="number"
                step="0.5"
                value={editData.actual_hours}
                onChange={(e) => setEditData({ ...editData, actual_hours: e.target.value })}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Description */}
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Description
              </h4>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50/70 p-3.5 rounded-xl border border-slate-100">
                {task.description || 'No description provided.'}
              </p>
            </div>

            {/* Attributes Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/60 p-4 rounded-xl border border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 block mb-1">Priority</span>
                <Badge variant={task.priority} dot>
                  {task.priority.toUpperCase()}
                </Badge>
              </div>

              <div>
                <span className="text-slate-400 block mb-1">Assignee</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1.5 truncate">
                  {task.assignee ? task.assignee.full_name : 'Unassigned'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block mb-1">Due Date</span>
                <span className="font-medium text-slate-700">
                  {task.due_date ? new Date(task.due_date).toLocaleDateString() : 'None'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block mb-1">Hours Logged</span>
                <span className="font-medium text-slate-700">
                  {task.actual_hours || 0} / {task.estimated_hours || 0} hrs
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Comments Section */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Activity & Comments ({comments.length})
            </h4>
          </div>

          {/* Comment list */}
          <div className="space-y-3 mb-4 max-h-52 overflow-y-auto pr-1">
            {comments.map((c) => (
              <div
                key={c.id}
                className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1 relative group"
              >
                <div className="flex items-center justify-between text-slate-500">
                  <span className="font-bold text-slate-800">
                    {c.author?.full_name || 'Team Member'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">
                      {new Date(c.created_at).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {(c.author_id === user?.id || isAdmin) && (
                      <button
                        onClick={() => handleDeleteComment(c.id)}
                        className="text-slate-300 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Delete comment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-slate-700 leading-normal">{c.content}</p>
              </div>
            ))}

            {comments.length === 0 && (
              <p className="text-xs text-slate-400 italic py-2">
                No comments yet. Start the conversation below.
              </p>
            )}
          </div>

          {/* Add comment input */}
          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              placeholder="Write a comment or update..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="flex-1 text-xs rounded-xl border border-slate-300 px-3.5 py-2.5 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none"
            />
            <Button
              type="submit"
              size="sm"
              loading={submittingComment}
              disabled={!newComment.trim()}
              icon={Send}
            >
              Post
            </Button>
          </form>
        </div>
      </div>
    </Modal>
  );
};
