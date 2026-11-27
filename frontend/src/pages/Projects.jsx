import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  Search,
  Filter,
  Calendar,
  DollarSign,
  User,
  Users,
  CheckCircle2,
  Clock,
  MoreVertical,
  ExternalLink,
  Edit2,
  Trash2,
  LayoutGrid,
  List,
} from 'lucide-react';
import { projectService } from '../services/projectService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Loader } from '../components/common/Loader';
import { EmptyState } from '../components/common/EmptyState';
import { ProjectModal } from '../components/projects/ProjectModal';

export const Projects = () => {
  const { user, isAdmin, isProjectManager } = useAuth();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  useEffect(() => {
    loadProjects();
    loadUsers();
  }, [statusFilter]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const data = await projectService.getProjects(params);
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects', err);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await userService.getUsers();
      setUsers(data);
    } catch (err) {
      console.error('Failed to load users', err);
    }
  };

  const handleDeleteProject = async (id, name) => {
    if (window.confirm(`Are you sure you want to permanently delete project "${name}"?`)) {
      try {
        await projectService.deleteProject(id);
        setProjects((prev) => prev.filter((p) => p.id !== id));
      } catch (err) {
        alert(err.response?.data?.detail || 'Failed to delete project');
      }
    }
  };

  const filteredProjects = projects.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.key.toLowerCase().includes(q) ||
      (p.description && p.description.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Projects Portfolio
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage organization initiatives, deadlines, budgets, and cross-functional teams
          </p>
        </div>

        {(isAdmin || isProjectManager) && (
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
          >
            Create New Project
          </Button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by project name, key (e.g. ECM-01), or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-300 pl-9 pr-4 py-2.5 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
            {['', 'planning', 'active', 'on_hold', 'completed'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {st === '' ? 'All Projects' : st.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div className="hidden sm:flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md ${
                viewMode === 'grid'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md ${
                viewMode === 'table'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>

      {/* Projects Content */}
      {loading ? (
        <Loader message="Loading projects..." />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No projects found"
          description={
            search || statusFilter
              ? 'No projects match your current filter criteria.'
              : 'Get started by creating your organization’s first project.'
          }
          actionLabel={isAdmin || isProjectManager ? 'Create First Project' : null}
          onAction={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
        />
      ) : viewMode === 'grid' ? (
        /* Grid Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((p) => {
            const isManager = p.manager_id === user?.id;
            const canEdit = isAdmin || isManager;

            return (
              <Card
                key={p.id}
                className="flex flex-col justify-between hover:shadow-md hover:border-blue-200 transition-all p-5"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {p.key}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={p.status}>{p.status.replace('_', ' ').toUpperCase()}</Badge>
                      <Badge variant={p.priority} dot>{p.priority.toUpperCase()}</Badge>
                    </div>
                  </div>

                  <Link to={`/projects/${p.id}`}>
                    <h3 className="text-base font-bold text-slate-900 hover:text-blue-600 transition-colors tracking-tight line-clamp-1 mb-1.5">
                      {p.name}
                    </h3>
                  </Link>

                  <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                    {p.description || 'No detailed description provided.'}
                  </p>

                  {/* Progress Bar */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1">
                      <span>Progress</span>
                      <span>{p.progress_percentage || 0}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(100, p.progress_percentage || 0)}%` }}
                      />
                    </div>
                  </div>

                  {/* Meta Details */}
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{p.manager?.full_name || 'No PM'}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                      <span>{p.completed_tasks_count}/{p.tasks_count} tasks</span>
                    </div>

                    {p.start_date && (
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{new Date(p.start_date).toLocaleDateString()}</span>
                      </div>
                    )}

                    {p.budget > 0 && (
                      <div className="flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                        <span>${p.budget.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
                  <Link
                    to={`/projects/${p.id}`}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    View Details <ExternalLink className="w-3 h-3" />
                  </Link>

                  {canEdit && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingProject(p);
                          setModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Edit Project"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteProject(p.id, p.name)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete Project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* Data Table View */
        <Card noPadding className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Key</th>
                <th className="px-5 py-3.5">Project Name</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Priority</th>
                <th className="px-5 py-3.5">Manager</th>
                <th className="px-5 py-3.5">Progress</th>
                <th className="px-5 py-3.5">Budget</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProjects.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-5 py-4 font-mono font-bold text-blue-700">{p.key}</td>
                  <td className="px-5 py-4 font-semibold text-slate-900">
                    <Link to={`/projects/${p.id}`} className="hover:text-blue-600">
                      {p.name}
                    </Link>
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={p.status}>{p.status.replace('_', ' ').toUpperCase()}</Badge>
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant={p.priority} dot>{p.priority.toUpperCase()}</Badge>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{p.manager?.full_name || 'None'}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-blue-600 h-1.5 rounded-full"
                          style={{ width: `${Math.min(100, p.progress_percentage || 0)}%` }}
                        />
                      </div>
                      <span className="font-semibold text-slate-700">{p.progress_percentage || 0}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-700 font-medium">
                    {p.budget ? `$${p.budget.toLocaleString()}` : '$0'}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/projects/${p.id}`}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Project Modal */}
      <ProjectModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        project={editingProject}
        users={users}
        onSaved={(savedProj) => {
          if (editingProject) {
            setProjects((prev) =>
              prev.map((p) => (p.id === savedProj.id ? savedProj : p))
            );
          } else {
            setProjects((prev) => [savedProj, ...prev]);
          }
        }}
      />
    </div>
  );
};
