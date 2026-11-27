import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Search,
  Filter,
  MessageSquare,
  Tag,
  ArrowRight,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Loader } from '../components/common/Loader';
import { EmptyState } from '../components/common/EmptyState';
import { TaskDetailModal } from '../components/tasks/TaskDetailModal';

export const MyTasks = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');

  const [selectedTask, setSelectedTask] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  useEffect(() => {
    loadMyTasks();
  }, [statusFilter, priorityFilter]);

  const loadMyTasks = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      const data = await taskService.getMyTasks(params);
      setTasks(data);
    } catch (err) {
      console.error('Failed to load my tasks', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickStatusChange = async (e, taskId, newStatus) => {
    e.stopPropagation();
    try {
      await taskService.updateStatus(taskId, { status: newStatus });
      loadMyTasks();
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      (t.description && t.description.toLowerCase().includes(q))
    );
  });

  // Calculate personal metrics
  const total = tasks.length;
  const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const overdue = tasks.filter(
    (t) =>
      t.due_date &&
      new Date(t.due_date) < new Date() &&
      t.status !== 'completed'
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <CheckSquare className="w-6 h-6 text-blue-600" />
          My Personal Workload
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Tasks assigned directly to you across all enterprise projects
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <span className="text-xs font-semibold text-slate-500">Total Assigned</span>
          <p className="text-2xl font-bold text-slate-900 mt-1">{total}</p>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-semibold text-blue-600">In Progress</span>
          <p className="text-2xl font-bold text-blue-700 mt-1">{inProgress}</p>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-semibold text-emerald-600">Completed</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{completed}</p>
        </Card>

        <Card className="p-4">
          <span className={`text-xs font-semibold ${overdue > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
            Overdue
          </span>
          <p className={`text-2xl font-bold mt-1 ${overdue > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
            {overdue}
          </p>
        </Card>
      </div>

      {/* Search & Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search your assigned tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-300 pl-9 pr-4 py-2.5 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-medium rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-800"
            >
              <option value="">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="completed">Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="text-xs font-medium rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-800"
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Task List */}
      {loading ? (
        <Loader message="Loading assigned tasks..." />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks assigned"
          description="You currently have no tasks assigned matching your filters."
        />
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((t) => {
            const isOverdue =
              t.due_date &&
              new Date(t.due_date) < new Date() &&
              t.status !== 'completed';

            return (
              <Card
                key={t.id}
                onClick={() => {
                  setSelectedTask(t);
                  setDetailModalOpen(true);
                }}
                className="p-5 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={t.priority} dot>
                        {t.priority.toUpperCase()}
                      </Badge>
                      <Badge variant={t.status}>
                        {t.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {t.title}
                    </h3>

                    {t.description && (
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {t.description}
                      </p>
                    )}
                  </div>

                  {/* Actions & Meta */}
                  <div className="flex items-center gap-4 flex-shrink-0">
                    {t.due_date && (
                      <div
                        className={`text-xs font-semibold flex items-center gap-1 ${
                          isOverdue ? 'text-rose-600' : 'text-slate-600'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(t.due_date).toLocaleDateString()}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{t.actual_hours}/{t.estimated_hours}h</span>
                    </div>

                    {/* Quick Move Status Selector */}
                    <select
                      value={t.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleQuickStatusChange(e, t.id, e.target.value)}
                      className="text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 py-1.5 px-2.5 text-slate-800"
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="review">Review</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Task Details Modal */}
      {selectedTask && (
        <TaskDetailModal
          isOpen={detailModalOpen}
          onClose={() => {
            setDetailModalOpen(false);
            setSelectedTask(null);
          }}
          task={selectedTask}
          onTaskUpdated={() => loadMyTasks()}
          onTaskDeleted={() => loadMyTasks()}
        />
      )}
    </div>
  );
};
