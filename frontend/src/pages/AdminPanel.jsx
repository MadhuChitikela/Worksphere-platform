import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Users,
  UserPlus,
  Search,
  Check,
  X,
  Trash2,
  Lock,
  Mail,
  UserCheck,
  ShieldCheck,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Modal } from '../components/common/Modal';
import { Loader } from '../components/common/Loader';

export const AdminPanel = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [addUserOpen, setAddUserOpen] = useState(false);

  // New user form
  const [newUser, setNewUser] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    role_id: '',
    department: 'Engineering',
    job_title: 'Software Engineer',
  });
  const [creatingUser, setCreatingUser] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, rolesData] = await Promise.all([
        userService.getUsers(),
        userService.getRoles(),
      ]);
      setUsers(usersData);
      setRoles(rolesData);
      if (rolesData.length > 0 && !newUser.role_id) {
        setNewUser((prev) => ({ ...prev, role_id: rolesData[0].id }));
      }
    } catch (err) {
      console.error('Failed to load admin data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRoleId) => {
    try {
      await userService.updateUser(userId, { role_id: parseInt(newRoleId) });
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update user role');
    }
  };

  const handleStatusToggle = async (userId, currentActive) => {
    if (userId === currentUser.id) {
      alert('You cannot deactivate your own administrative account.');
      return;
    }
    try {
      await userService.updateUser(userId, { is_active: !currentActive });
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to toggle account status');
    }
  };

  const handleDeleteUser = async (userId, name) => {
    if (userId === currentUser.id) {
      alert('You cannot delete your own active administrative account.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete user "${name}"? This action cannot be undone.`)) {
      try {
        await userService.deleteUser(userId);
        setUsers((prev) => prev.filter((u) => u.id !== userId));
      } catch (err) {
        alert(err.response?.data?.detail || 'Failed to delete user');
      }
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUser.full_name || !newUser.username || !newUser.email || !newUser.password) {
      setFormError('Please fill in all required fields');
      return;
    }

    try {
      setCreatingUser(true);
      setFormError('');
      await userService.createUser({
        ...newUser,
        role_id: parseInt(newUser.role_id),
      });
      setAddUserOpen(false);
      setNewUser({
        full_name: '',
        username: '',
        email: '',
        password: '',
        role_id: roles[0]?.id || '',
        department: 'Engineering',
        job_title: 'Software Engineer',
      });
      loadData();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to create user');
    } finally {
      setCreatingUser(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      u.full_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      (u.department && u.department.toLowerCase().includes(q))
    );
  });

  const totalUsers = users.length;
  const adminCount = users.filter((u) => u.role?.name === 'admin').length;
  const pmCount = users.filter((u) => u.role?.name === 'project_manager').length;
  const devCount = users.filter((u) => u.role?.name === 'employee').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-purple-600" />
            System Administration & Access Control
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage user accounts, enforce Role-Based Access Control (RBAC), and review telemetry
          </p>
        </div>

        <Button
          variant="primary"
          icon={UserPlus}
          onClick={() => setAddUserOpen(true)}
        >
          Add New User
        </Button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <span className="text-xs font-semibold text-slate-500">Total Accounts</span>
          <p className="text-2xl font-bold text-slate-900 mt-1">{totalUsers}</p>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-semibold text-purple-600">Administrators</span>
          <p className="text-2xl font-bold text-purple-700 mt-1">{adminCount}</p>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-semibold text-blue-600">Project Managers</span>
          <p className="text-2xl font-bold text-blue-700 mt-1">{pmCount}</p>
        </Card>

        <Card className="p-4">
          <span className="text-xs font-semibold text-emerald-600">Employees</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{devCount}</p>
        </Card>
      </div>

      {/* Search & Actions Bar */}
      <Card className="p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search users by name, email, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs rounded-xl border border-slate-300 pl-9 pr-4 py-2.5 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </Card>

      {/* Users Table */}
      {loading ? (
        <Loader message="Loading directory..." />
      ) : (
        <Card noPadding className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Department & Title</th>
                <th className="px-5 py-3.5">Assigned Role</th>
                <th className="px-5 py-3.5">Account Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                  {/* User info */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          u.avatar_url ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(
                            u.full_name
                          )}&background=0D8ABC&color=fff`
                        }
                        alt={u.full_name}
                        className="w-9 h-9 rounded-full object-cover border border-slate-200"
                      />
                      <div>
                        <p className="font-bold text-slate-900">{u.full_name}</p>
                        <p className="text-slate-400 text-[11px] font-mono">{u.email}</p>
                      </div>
                    </div>
                  </td>

                  {/* Dept & Title */}
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">{u.job_title || 'General'}</p>
                    <p className="text-slate-400 text-[11px]">{u.department || 'General'}</p>
                  </td>

                  {/* Role Selector */}
                  <td className="px-5 py-4">
                    <select
                      value={u.role_id}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="text-xs font-semibold rounded-lg border border-slate-300 bg-white py-1 px-2.5 text-slate-800 focus:ring-blue-500"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </td>

                  {/* Status Toggle */}
                  <td className="px-5 py-4">
                    <button
                      onClick={() => handleStatusToggle(u.id, u.is_active)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          u.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                      {u.is_active ? 'Active' : 'Deactivated'}
                    </button>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-4 text-right">
                    {u.id !== currentUser.id ? (
                      <button
                        onClick={() => handleDeleteUser(u.id, u.full_name)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete User"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-semibold italic">
                        Current Admin
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Add User Modal */}
      <Modal
        isOpen={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        title="Create New Organization User"
        subtitle="Add a team member and assign authorization credentials"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg border border-rose-200">
              {formError}
            </div>
          )}

          <Input
            label="Full Name"
            required
            placeholder="e.g. Samantha Wright"
            value={newUser.full_name}
            onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
          />

          <Input
            label="Username"
            required
            placeholder="e.g. swright"
            value={newUser.username}
            onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
          />

          <Input
            label="Email Address"
            type="email"
            required
            placeholder="samantha@worksphere.io"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
          />

          <Input
            label="Initial Password"
            type="password"
            required
            placeholder="••••••••"
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Department"
              value={newUser.department}
              onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
            />

            <Input
              label="Job Title"
              value={newUser.job_title}
              onChange={(e) => setNewUser({ ...newUser, job_title: e.target.value })}
            />
          </div>

          <Select
            label="System Role"
            value={newUser.role_id}
            onChange={(e) => setNewUser({ ...newUser, role_id: e.target.value })}
            options={roles.map((r) => ({
              value: r.id,
              label: r.name.replace('_', ' ').toUpperCase(),
            }))}
          />

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setAddUserOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={creatingUser}>
              Create User
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
