import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Mail,
  Phone,
  Briefcase,
  CheckSquare,
  Building,
  UserCheck,
} from 'lucide-react';
import { userService } from '../services/userService';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Loader } from '../components/common/Loader';
import { EmptyState } from '../components/common/EmptyState';

export const TeamMembers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  useEffect(() => {
    loadUsers();
  }, [roleFilter, departmentFilter]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (roleFilter) params.role = roleFilter;
      if (departmentFilter) params.department = departmentFilter;
      const data = await userService.getUsers(params);
      setUsers(data);
    } catch (err) {
      console.error('Failed to load team members', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      u.full_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.department && u.department.toLowerCase().includes(q)) ||
      (u.job_title && u.job_title.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <Users className="w-6 h-6 text-blue-600" />
          Enterprise Team Directory
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Browse organization members, job titles, departments, and cross-functional roles
        </p>
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by member name, job title, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs rounded-xl border border-slate-300 pl-9 pr-4 py-2.5 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="text-xs font-medium rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-800"
            >
              <option value="">All Roles</option>
              <option value="admin">System Admin</option>
              <option value="project_manager">Project Manager</option>
              <option value="employee">Employee</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Directory Cards */}
      {loading ? (
        <Loader message="Loading team members..." />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members found"
          description="Try adjusting your search criteria."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredUsers.map((u) => {
            const roleName = u.role?.name || u.role || 'employee';

            return (
              <Card
                key={u.id}
                className="p-5 flex flex-col justify-between hover:border-blue-200 hover:shadow-md transition-all"
              >
                <div>
                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <img
                      src={
                        u.avatar_url ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(
                          u.full_name
                        )}&background=0D8ABC&color=fff`
                      }
                      alt={u.full_name}
                      className="w-12 h-12 rounded-2xl object-cover border border-slate-200 shadow-xs"
                    />

                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={roleName}>
                        {roleName.replace('_', ' ').toUpperCase()}
                      </Badge>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200">
                        Active Account
                      </span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                    {u.full_name}
                  </h3>
                  <p className="text-xs font-semibold text-blue-600 mt-0.5">
                    {u.job_title || 'Team Member'}
                  </p>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1 mb-4">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>{u.department || 'General'}</span>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-1.5 pt-3 border-t border-slate-100 text-xs text-slate-600">
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <a href={`mailto:${u.email}`} className="hover:text-blue-600 truncate">
                        {u.email}
                      </a>
                    </div>
                    {u.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span>{u.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                  <span>Joined {new Date(u.created_at).toLocaleDateString()}</span>
                  <span className="font-mono text-[11px] text-slate-400 font-bold">
                    ID #{u.id}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
