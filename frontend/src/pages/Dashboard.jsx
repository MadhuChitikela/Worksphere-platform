import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  TrendingUp,
  Calendar,
  Activity,
  ArrowUpRight,
  Layers,
  ChevronRight,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import { analyticsService } from '../services/analyticsService';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Loader } from '../components/common/Loader';
import { Button } from '../components/common/Button';

export const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await analyticsService.getDashboardAnalytics();
        setData(res);
      } catch (err) {
        console.error('Failed to load dashboard metrics', err);
        setError('Failed to load dashboard analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return <Loader message="Compiling real-time project metrics..." />;
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-rose-200">
        <p className="text-sm font-semibold text-rose-600">{error || 'No data available'}</p>
      </div>
    );
  }

  const {
    metrics,
    project_status_distribution,
    task_priority_distribution,
    team_productivity,
    upcoming_deadlines,
    recent_activities,
  } = data;

  const statCards = [
    {
      label: 'Total Projects',
      value: metrics.total_projects,
      sublabel: `${metrics.active_projects} active in flight`,
      icon: Briefcase,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      to: '/projects',
    },
    {
      label: 'Tasks Pending',
      value: metrics.pending_tasks,
      sublabel: `${metrics.completed_tasks} tasks completed`,
      icon: Clock,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      to: '/kanban',
    },
    {
      label: 'Overdue Tasks',
      value: metrics.overdue_tasks,
      sublabel: 'Require immediate triage',
      icon: AlertTriangle,
      color: metrics.overdue_tasks > 0 ? 'text-rose-600' : 'text-emerald-600',
      bgColor: metrics.overdue_tasks > 0 ? 'bg-rose-50' : 'bg-emerald-50',
      to: '/tasks',
    },
    {
      label: 'Team Members',
      value: metrics.total_team_members,
      sublabel: 'Active contributors',
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      to: '/team',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 rounded-2xl p-6 sm:p-8 text-white shadow-lg shadow-blue-500/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
            WorkSphere Executive Intelligence
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-1">
            Welcome back, {user?.full_name}!
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/90 mt-1 max-w-xl">
            Here is the current operational status across all active enterprise projects, task queues, and team productivity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/kanban">
            <Button variant="secondary" size="sm" icon={Layers}>
              Open Kanban
            </Button>
          </Link>
          <Link to="/projects">
            <Button variant="outline" size="sm" className="bg-white/10 hover:bg-white/20 text-white border-white/20">
              Manage Projects
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.to}>
              <Card className="hover:shadow-md hover:border-blue-200 transition-all p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                  <div className={`p-2 rounded-xl ${card.bgColor} ${card.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900 tracking-tight">
                    {card.value}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 font-medium">{card.sublabel}</p>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Project Status Chart */}
        <Card
          title="Project Distribution"
          subtitle="Lifecycle stages across all enterprise projects"
          className="lg:col-span-1"
        >
          <div className="h-64 flex flex-col items-center justify-center">
            {project_status_distribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={project_status_distribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {project_status_distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400">No project status data</p>
            )}
          </div>
        </Card>

        {/* Team Productivity Bar Chart */}
        <Card
          title="Team Productivity & Workload"
          subtitle="Completed vs pending tasks by contributor"
          className="lg:col-span-2"
        >
          <div className="h-64">
            {team_productivity.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={team_productivity.slice(0, 6)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="user_name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend iconType="circle" />
                  <Bar dataKey="completed_tasks" name="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending_tasks" name="Pending" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400 text-center py-20">No team activity recorded</p>
            )}
          </div>
        </Card>
      </div>

      {/* Deadlines & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Deadlines */}
        <Card
          title="Upcoming Deadlines"
          subtitle="Priority items due in the coming days"
          headerAction={
            <Link to="/tasks" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
          noPadding
        >
          <div className="divide-y divide-slate-100">
            {upcoming_deadlines.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No approaching deadlines. You're all caught up!
              </div>
            ) : (
              upcoming_deadlines.map((task) => {
                const isOverdue = new Date(task.due_date) < new Date();
                return (
                  <div key={task.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={task.priority} dot>
                          {task.priority.toUpperCase()}
                        </Badge>
                        <span className="text-[11px] text-slate-400 font-medium truncate">
                          {task.project_name}
                        </span>
                      </div>
                      <h4 className="text-xs font-semibold text-slate-900 truncate">
                        {task.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Assigned to: <span className="font-medium text-slate-700">{task.assignee_name}</span>
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className={`text-xs font-bold flex items-center gap-1 justify-end ${
                        isOverdue ? 'text-rose-600' : 'text-slate-700'
                      }`}>
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {isOverdue ? 'Overdue' : 'Due date'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Recent Activities */}
        <Card
          title="Recent Activity Stream"
          subtitle="Audit log of project and task lifecycle events"
          noPadding
        >
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {recent_activities.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No recent activity recorded yet.
              </div>
            ) : (
              recent_activities.map((act) => (
                <div key={act.id} className="p-4 hover:bg-slate-50 transition-colors flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-600 mt-0.5 flex-shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        {act.user?.full_name || 'System Actor'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{act.details}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="default" className="text-[9px] uppercase px-1.5 py-0">
                        {act.action_type.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
