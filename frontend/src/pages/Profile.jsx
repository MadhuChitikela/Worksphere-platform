import React, { useState } from 'react';
import {
  User,
  Mail,
  Building,
  Briefcase,
  Phone,
  Lock,
  Save,
  CheckCircle2,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { Card } from '../components/common/Card';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';

export const Profile = () => {
  const { user, role, updateUser } = useAuth();

  // Profile fields
  const [profileData, setProfileData] = useState({
    full_name: user?.full_name || '',
    department: user?.department || '',
    job_title: user?.job_title || '',
    phone: user?.phone || '',
    avatar_url: user?.avatar_url || '',
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // Password fields
  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      setProfileLoading(true);
      setProfileSuccess('');
      setProfileError('');
      const updated = await authService.updateProfile(profileData);
      updateUser(updated);
      setProfileSuccess('Profile updated successfully!');
      setTimeout(() => setProfileSuccess(''), 4000);
    } catch (err) {
      setProfileError(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordError('New passwords do not match');
      return;
    }
    if (passwordData.new_password.length < 6) {
      setPasswordError('New password must be at least 6 characters long');
      return;
    }

    try {
      setPasswordLoading(true);
      setPasswordSuccess('');
      setPasswordError('');
      await authService.changePassword({
        old_password: passwordData.old_password,
        new_password: passwordData.new_password,
      });
      setPasswordSuccess('Password changed successfully!');
      setPasswordData({ old_password: '', new_password: '', confirm_password: '' });
      setTimeout(() => setPasswordSuccess(''), 4000);
    } catch (err) {
      setPasswordError(err.response?.data?.detail || 'Failed to update password');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <User className="w-6 h-6 text-blue-600" />
          Account & Profile Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Manage your enterprise credentials, personal information, and contact preferences
        </p>
      </div>

      {/* Profile Overview Card */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <img
            src={
              profileData.avatar_url ||
              user?.avatar_url ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                user?.full_name || 'User'
              )}&background=0D8ABC&color=fff`
            }
            alt={user?.full_name}
            className="w-20 h-20 rounded-2xl object-cover border-2 border-white shadow-md shadow-slate-200"
          />

          <div className="space-y-1 text-center sm:text-left flex-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-lg font-bold text-slate-900">{user?.full_name}</h2>
              <Badge variant={role || 'employee'}>
                {role ? role.replace('_', ' ').toUpperCase() : 'EMPLOYEE'}
              </Badge>
            </div>

            <p className="text-xs text-slate-500">{user?.email}</p>
            <p className="text-xs font-semibold text-blue-600">
              {user?.job_title} • {user?.department}
            </p>
          </div>
        </div>
      </Card>

      {/* Edit Profile Details */}
      <Card title="Personal Information" subtitle="Update your name, job title, and team assignment">
        {profileSuccess && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {profileSuccess}
          </div>
        )}
        {profileError && (
          <div className="mb-4 p-3 bg-rose-50 text-rose-800 text-xs rounded-xl border border-rose-200 font-medium">
            {profileError}
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              value={profileData.full_name}
              onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
            />

            <Input
              label="Email Address (Read Only)"
              disabled
              value={user?.email || ''}
              className="bg-slate-100 cursor-not-allowed opacity-80"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Department"
              value={profileData.department}
              onChange={(e) => setProfileData({ ...profileData, department: e.target.value })}
            />

            <Input
              label="Job Title"
              value={profileData.job_title}
              onChange={(e) => setProfileData({ ...profileData, job_title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Phone Number"
              placeholder="+1 (555) 000-0000"
              value={profileData.phone}
              onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
            />

            <Input
              label="Avatar Image URL"
              placeholder="https://..."
              value={profileData.avatar_url}
              onChange={(e) => setProfileData({ ...profileData, avatar_url: e.target.value })}
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" loading={profileLoading} icon={Save}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      {/* Change Password Card */}
      <Card title="Security & Credentials" subtitle="Update your account login password">
        {passwordSuccess && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {passwordSuccess}
          </div>
        )}
        {passwordError && (
          <div className="mb-4 p-3 bg-rose-50 text-rose-800 text-xs rounded-xl border border-rose-200 font-medium">
            {passwordError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            required
            value={passwordData.old_password}
            onChange={(e) => setPasswordData({ ...passwordData, old_password: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="New Password"
              type="password"
              required
              placeholder="Min. 6 characters"
              value={passwordData.new_password}
              onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
            />

            <Input
              label="Confirm New Password"
              type="password"
              required
              placeholder="Repeat new password"
              value={passwordData.confirm_password}
              onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" loading={passwordLoading} icon={Lock}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
