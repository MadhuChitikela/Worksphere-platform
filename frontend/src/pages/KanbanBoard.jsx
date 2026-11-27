import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Kanban as KanbanIcon, Plus, Filter, Search, RefreshCw } from 'lucide-react';
import { taskService } from '../services/taskService';
import { projectService } from '../services/projectService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { KanbanColumn } from '../components/kanban/KanbanColumn';
import { TaskDetailModal } from '../components/tasks/TaskDetailModal';
import { CreateTaskModal } from '../components/tasks/CreateTaskModal';
import { Button } from '../components/common/Button';
import { Loader } from '../components/common/Loader';
import { Card } from '../components/common/Card';

export const KanbanBoard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialProjectId = searchParams.get('project') || '';
  const { user, isAdmin, isProjectManager } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId);
  const [selectedPriority, setSelectedPriority] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [activeTask, setActiveTask] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createStatusTarget, setCreateStatusTarget] = useState('todo');

  useEffect(() => {
    loadProjects();
    loadUsers();
  }, []);

  useEffect(() => {
    loadTasks();
  }, [selectedProjectId, selectedPriority]);

  const loadProjects = async () => {
    try {
      const data = await projectService.getProjects();
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects', err);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await userService.getUsers();
      setAllUsers(data);
    } catch (err) {
      console.error('Failed to load users', err);
    }
  };

  const loadTasks = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedProjectId) params.project_id = selectedProjectId;
      if (selectedPriority) params.priority = selectedPriority;
      const data = await taskService.getTasks(params);
      setTasks(data);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMoveStatus = async (taskId, newStatus) => {
    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      await taskService.updateStatus(taskId, { status: newStatus });
    } catch (err) {
      console.error('Failed to update status', err);
      // Revert if error
      loadTasks();
    }
  };

  const handleProjectFilterChange = (val) => {
    setSelectedProjectId(val);
    if (val) {
      setSearchParams({ project: val });
    } else {
      setSearchParams({});
    }
  };

  // Group tasks by column
  const filteredTasks = tasks.filter((t) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      (t.description && t.description.toLowerCase().includes(q))
    );
  });

  const columns = {
    todo: filteredTasks.filter((t) => t.status === 'todo'),
    in_progress: filteredTasks.filter((t) => t.status === 'in_progress'),
    review: filteredTasks.filter((t) => t.status === 'review'),
    completed: filteredTasks.filter((t) => t.status === 'completed'),
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <KanbanIcon className="w-6 h-6 text-blue-600" />
            Interactive Kanban Board
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Visualize workflow, balance capacity, and manage task states across projects
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={loadTasks}
            title="Refresh board"
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => {
              setCreateStatusTarget('todo');
              setCreateModalOpen(true);
            }}
          >
            Add Task
          </Button>
        </div>
      </div>

      {/* Control Bar: Project Selector, Search & Priority filter */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* Project Filter */}
            <select
              value={selectedProjectId}
              onChange={(e) => handleProjectFilterChange(e.target.value)}
              className="text-xs font-medium rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-800 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none"
            >
              <option value="">All Active Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} – {p.name}
                </option>
              ))}
            </select>

            {/* Priority Filter */}
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="text-xs font-medium rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-800 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none"
            >
              <option value="">All Priorities</option>
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="critical">Critical Priority</option>
            </select>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-300 pl-9 pr-3.5 py-2.5 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>
      </Card>

      {/* Board Columns Container */}
      {loading ? (
        <Loader message="Loading Kanban lanes..." />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-6 items-start">
          <KanbanColumn
            status="todo"
            tasks={columns.todo}
            onTaskClick={(t) => {
              setActiveTask(t);
              setDetailModalOpen(true);
            }}
            onMoveStatus={handleMoveStatus}
            onAddTask={(st) => {
              setCreateStatusTarget(st);
              setCreateModalOpen(true);
            }}
            canCreateTask={isAdmin || isProjectManager}
          />

          <KanbanColumn
            status="in_progress"
            tasks={columns.in_progress}
            onTaskClick={(t) => {
              setActiveTask(t);
              setDetailModalOpen(true);
            }}
            onMoveStatus={handleMoveStatus}
            onAddTask={(st) => {
              setCreateStatusTarget(st);
              setCreateModalOpen(true);
            }}
            canCreateTask={isAdmin || isProjectManager}
          />

          <KanbanColumn
            status="review"
            tasks={columns.review}
            onTaskClick={(t) => {
              setActiveTask(t);
              setDetailModalOpen(true);
            }}
            onMoveStatus={handleMoveStatus}
            onAddTask={(st) => {
              setCreateStatusTarget(st);
              setCreateModalOpen(true);
            }}
            canCreateTask={isAdmin || isProjectManager}
          />

          <KanbanColumn
            status="completed"
            tasks={columns.completed}
            onTaskClick={(t) => {
              setActiveTask(t);
              setDetailModalOpen(true);
            }}
            onMoveStatus={handleMoveStatus}
            onAddTask={(st) => {
              setCreateStatusTarget(st);
              setCreateModalOpen(true);
            }}
            canCreateTask={isAdmin || isProjectManager}
          />
        </div>
      )}

      {/* Task Details Modal */}
      {activeTask && (
        <TaskDetailModal
          isOpen={detailModalOpen}
          onClose={() => {
            setDetailModalOpen(false);
            setActiveTask(null);
          }}
          task={activeTask}
          members={allUsers}
          onTaskUpdated={() => loadTasks()}
          onTaskDeleted={() => loadTasks()}
        />
      )}

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        projectId={selectedProjectId}
        projects={projects}
        members={allUsers}
        defaultStatus={createStatusTarget}
        onTaskCreated={() => loadTasks()}
      />
    </div>
  );
};
