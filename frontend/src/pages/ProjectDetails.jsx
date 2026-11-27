import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  Clock,
  DollarSign,
  User,
  Users,
  CheckCircle2,
  Plus,
  ArrowLeft,
  Kanban,
  Edit2,
  Trash2,
  UserPlus,
  Activity,
  Layers,
  Search,
} from 'lucide-react';
import { projectService } from '../services/projectService';
import { userService } from '../services/userService';
import { taskService } from '../services/taskService';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Loader } from '../components/common/Loader';
import { Modal } from '../components/common/Modal';
import { Select } from '../components/common/Select';
import { TaskDetailModal } from '../components/tasks/TaskDetailModal';
import { CreateTaskModal } from '../components/tasks/CreateTaskModal';
import { ProjectModal } from '../components/projects/ProjectModal';

export const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isProjectManager } = useAuth();

  const [project, setProject] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('tasks'); // 'tasks' | 'members' | 'activities' | 'settings'

  // Modals
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDetailOpen, setTaskDetailOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);

  // New member form
  const [newMemberUserId, setNewMemberUserId] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('member');
  const [addingMember, setAddingMember] = useState(false);

  // Task filter
  const [taskSearch, setTaskSearch] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState('');

  useEffect(() => {
    loadProjectDetails();
    loadAllUsers();
  }, [id]);

  const loadProjectDetails = async () => {
    try {
      setLoading(true);
      const data = await projectService.getProject(id);
      setProject(data);
    } catch (err) {
      console.error('Failed to load project details', err);
    } finally {
      setLoading(false);
    }
  };

  const loadAllUsers = async () => {
    try {
      const data = await userService.getUsers();
      setAllUsers(data);
    } catch (err) {
      console.error('Failed to load users', err);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberUserId) return;
    try {
      setAddingMember(true);
      await projectService.addMember(project.id, {
        user_id: parseInt(newMemberUserId),
        project_role: newMemberRole,
      });
      setAddMemberOpen(false);
      setNewMemberUserId('');
      loadProjectDetails();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add member');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (window.confirm('Remove this member from the project?')) {
      try {
        await projectService.removeMember(project.id, userId);
        loadProjectDetails();
      } catch (err) {
        alert(err.response?.data?.detail || 'Failed to remove member');
      }
    }
  };

  const handleDeleteProject = async () => {
    if (window.confirm(`Permanently delete project "${project.name}"?`)) {
      try {
        await projectService.deleteProject(project.id);
        navigate('/projects');
      } catch (err) {
        alert(err.response?.data?.detail || 'Failed to delete project');
      }
    }
  };

  if (loading) {
    return <Loader message="Loading project workspace..." />;
  }

  if (!project) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <h3 className="text-base font-bold text-slate-800">Project Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">The requested project does not exist or was deleted.</p>
        <Link to="/projects" className="mt-4 inline-block">
          <Button variant="primary" size="sm" icon={ArrowLeft}>
            Back to Projects
          </Button>
        </Link>
      </div>
    );
  }

  const isManager = project.manager_id === user?.id;
  const canManage = isAdmin || isManager;

  const filteredTasks = (project.tasks || []).filter((t) => {
    if (taskStatusFilter && t.status !== taskStatusFilter) return false;
    if (taskSearch) {
      const q = taskSearch.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Available users not yet members
  const existingMemberIds = (project.members || []).map((m) => m.user_id);
  const availableUsers = allUsers.filter((u) => !existingMemberIds.includes(u.id));

  return (
    <div className="space-y-6">
      {/* Back button & Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Projects Portfolio
        </Link>

        <div className="flex items-center gap-2">
          <Link to={`/kanban?project=${project.id}`}>
            <Button variant="outline" size="sm" icon={Kanban}>
              Kanban Board
            </Button>
          </Link>
          {canManage && (
            <Button
              variant="outline"
              size="sm"
              icon={Edit2}
              onClick={() => setEditProjectOpen(true)}
            >
              Edit Project
            </Button>
          )}
        </div>
      </div>

      {/* Project Overview Hero Banner */}
      <Card className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                {project.key}
              </span>
              <Badge variant={project.status}>{project.status.replace('_', ' ').toUpperCase()}</Badge>
              <Badge variant={project.priority} dot>{project.priority.toUpperCase()}</Badge>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {project.name}
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              {project.description || 'No detailed description specified.'}
            </p>
          </div>

          {/* Quick Metrics Badge Container */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 flex-shrink-0">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Completion
              </span>
              <span className="text-lg font-bold text-slate-900">
                {project.progress_percentage || 0}%
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Tasks
              </span>
              <span className="text-lg font-bold text-slate-900">
                {project.completed_tasks_count}/{project.tasks_count}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Team
              </span>
              <span className="text-lg font-bold text-slate-900">
                {project.members_count || 0} members
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                Budget
              </span>
              <span className="text-lg font-bold text-slate-900">
                ${project.budget ? project.budget.toLocaleString() : '0'}
              </span>
            </div>
          </div>
        </div>

        {/* Timeline Bar */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              Project Manager: <strong className="text-slate-800">{project.manager?.full_name || 'Unassigned'}</strong>
            </span>
            {project.start_date && (
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Start: <strong className="text-slate-800">{new Date(project.start_date).toLocaleDateString()}</strong>
              </span>
            )}
            {project.end_date && (
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Target Due: <strong className="text-slate-800">{new Date(project.end_date).toLocaleDateString()}</strong>
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-6 text-xs font-bold uppercase tracking-wider">
          {[
            { id: 'tasks', label: `Tasks (${project.tasks?.length || 0})` },
            { id: 'members', label: `Team Members (${project.members?.length || 0})` },
            { id: 'activities', label: `Activity History (${project.activities?.length || 0})` },
            ...(canManage ? [{ id: 'settings', label: 'Project Settings' }] : []),
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 border-b-2 font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* TAB 1: TASKS */}
      {activeTab === 'tasks' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter tasks by name or description..."
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 pl-9 pr-3.5 py-2 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <select
                value={taskStatusFilter}
                onChange={(e) => setTaskStatusFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-700"
              >
                <option value="">All Statuses</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <Button
              size="sm"
              variant="primary"
              icon={Plus}
              onClick={() => setCreateTaskOpen(true)}
            >
              Add Task
            </Button>
          </div>

          {filteredTasks.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-xs text-slate-400">No tasks found matching your filters.</p>
            </Card>
          ) : (
            <Card noPadding>
              <div className="divide-y divide-slate-100">
                {filteredTasks.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => {
                      setSelectedTask(t);
                      setTaskDetailOpen(true);
                    }}
                    className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={t.priority} dot>
                          {t.priority.toUpperCase()}
                        </Badge>
                        <Badge variant={t.status}>
                          {t.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      <h4 className="text-xs font-semibold text-slate-900 truncate">
                        {t.title}
                      </h4>
                      {t.description && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {t.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-6 text-xs text-slate-500 flex-shrink-0">
                      {t.assignee ? (
                        <div className="flex items-center gap-1.5" title={t.assignee.full_name}>
                          <img
                            src={
                              t.assignee.avatar_url ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                t.assignee.full_name
                              )}&background=0D8ABC&color=fff`
                            }
                            alt={t.assignee.full_name}
                            className="w-5 h-5 rounded-full object-cover"
                          />
                          <span className="hidden md:inline font-medium text-slate-700">
                            {t.assignee.full_name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}

                      {t.due_date && (
                        <span className="hidden sm:inline font-medium text-slate-600">
                          Due {new Date(t.due_date).toLocaleDateString()}
                        </span>
                      )}

                      <span className="font-semibold text-slate-700">
                        {t.actual_hours}/{t.estimated_hours}h
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: TEAM MEMBERS */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              Assigned Project Team ({project.members?.length || 0})
            </h3>
            {canManage && (
              <Button
                size="sm"
                variant="primary"
                icon={UserPlus}
                onClick={() => setAddMemberOpen(true)}
              >
                Add Member
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {project.members?.map((m) => (
              <Card key={m.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={
                      m.user?.avatar_url ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        m.user?.full_name || 'Member'
                      )}&background=0D8ABC&color=fff`
                    }
                    alt={m.user?.full_name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {m.user?.full_name}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{m.user?.job_title}</p>
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded uppercase tracking-wider mt-1 inline-block">
                      {m.project_role}
                    </span>
                  </div>
                </div>

                {canManage && (
                  <button
                    onClick={() => handleRemoveMember(m.user_id)}
                    className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Remove from project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ACTIVITIES */}
      {activeTab === 'activities' && (
        <Card noPadding>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {(!project.activities || project.activities.length === 0) ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No recorded activity for this project yet.
              </div>
            ) : (
              project.activities.map((act) => (
                <div key={act.id} className="p-4 flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-600 mt-0.5">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        {act.user?.full_name || 'Contributor'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(act.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{act.details}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {/* TAB 4: SETTINGS */}
      {activeTab === 'settings' && canManage && (
        <Card className="p-6 max-w-2xl">
          <h3 className="text-sm font-bold text-slate-900 mb-1">Project Danger Zone</h3>
          <p className="text-xs text-slate-500 mb-4">
            Deleting this project will permanently cascade delete all associated tasks, comments, and members.
          </p>
          <Button variant="danger" icon={Trash2} onClick={handleDeleteProject}>
            Permanently Delete Project
          </Button>
        </Card>
      )}

      {/* Add Member Modal */}
      <Modal
        isOpen={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        title="Add Team Member"
        subtitle={`Assign contributor to ${project.name}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <Select
            label="Select Employee"
            required
            value={newMemberUserId}
            onChange={(e) => setNewMemberUserId(e.target.value)}
            options={[
              { value: '', label: 'Choose employee...' },
              ...availableUsers.map((u) => ({
                value: u.id,
                label: `${u.full_name} (${u.job_title} - ${u.department})`,
              })),
            ]}
          />

          <Select
            label="Project Role"
            value={newMemberRole}
            onChange={(e) => setNewMemberRole(e.target.value)}
            options={[
              { value: 'developer', label: 'Developer' },
              { value: 'lead', label: 'Technical Lead' },
              { value: 'designer', label: 'UI/UX Designer' },
              { value: 'qa', label: 'QA Engineer' },
              { value: 'member', label: 'General Contributor' },
            ]}
          />

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setAddMemberOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={addingMember}>
              Add to Team
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Project Modal */}
      <ProjectModal
        isOpen={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        project={project}
        users={allUsers}
        onSaved={(updated) => {
          setProject(updated);
          loadProjectDetails();
        }}
      />

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        projectId={project.id}
        members={project.members?.map((m) => m.user) || []}
        onTaskCreated={() => loadProjectDetails()}
      />

      {/* Task Detail & Comments Modal */}
      {selectedTask && (
        <TaskDetailModal
          isOpen={taskDetailOpen}
          onClose={() => {
            setTaskDetailOpen(false);
            setSelectedTask(null);
          }}
          task={selectedTask}
          members={project.members?.map((m) => m.user) || []}
          onTaskUpdated={() => loadProjectDetails()}
          onTaskDeleted={() => loadProjectDetails()}
        />
      )}
    </div>
  );
};
