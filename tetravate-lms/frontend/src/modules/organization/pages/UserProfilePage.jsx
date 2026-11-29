import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  Lock,
  Clock,
  LayoutDashboard,
  ArrowLeft,
  KeyRound,
} from 'lucide-react';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { ProfileSummaryCards } from '../components/profile/ProfileSummaryCards';
import { ProfileTabs } from '../components/profile/ProfileTabs';
import { UserProfileView } from '../components/profile/UserProfileView';
import { UserFormModal } from '../components/users/UserFormModal';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';

export const UserProfilePage = ({ data }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (['overview', 'account', 'permissions', 'activity'].includes(tabParam)) {
        return tabParam;
      }
    } catch {
      // fallback
    }
    return 'overview';
  });
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isToggleModalOpen, setIsToggleModalOpen] = useState(false);

  const users = data?.users || [];
  const user = users.find((u) => String(u.id) === String(id));

  if (!user) {
    return (
      <div className="surface-card p-12 text-center rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs max-w-lg mx-auto my-12">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
          <Users className="w-6 h-6" />
        </div>
        <h3 className="font-display font-bold text-[18px] text-slate-900 dark:text-slate-100">
          User Account Not Found
        </h3>
        <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
          The requested user ID &quot;{id}&quot; does not match any registered accounts in this organization.
        </p>
        <button
          type="button"
          onClick={() => navigate('/organization/users')}
          className="btn-primary h-9 px-4 rounded-xl text-[12.5px] mt-6 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to User Directory</span>
        </button>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'account', label: 'Security & Access', icon: Lock },
    { id: 'permissions', label: 'RBAC Permissions', icon: ShieldCheck },
    { id: 'activity', label: 'Account Audit', icon: Clock },
  ];

  const handleToggleStatus = () => {
    data.toggleUserStatus(user.id);
    const nextStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    data.showToast?.(`User account status changed to ${nextStatus}`);
  };

  const handleDelete = () => {
    data.deleteUser(user.id);
    data.showToast?.(`User ${user.name} was successfully removed`);
    navigate('/organization/users');
  };

  const handleUpdate = (updatedUserData) => {
    data.updateUser({ ...user, ...updatedUserData });
    data.showToast?.(`User profile for ${updatedUserData.name} updated successfully`);
    setIsEditModalOpen(false);
  };

  const handleResetPassword = (email) => {
    data.showToast?.(`Password reset link dispatched to ${email || user.email}`);
  };

  const userView = UserProfileView({
    user,
    onResetPassword: handleResetPassword,
  });

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <ProfileHeader
        name={user.name}
        role={user.role}
        idBadge={`USR-${user.id}`}
        status={user.status}
        email={user.email}
        phone={user.phone || '+1 (555) 019-8833'}
        department={user.dept}
        registeredAt={user.registeredAt || '2026-01-10'}
        lastActive={user.lastActive || 'Today, 14:22'}
        backUrl="/organization/users"
        backLabel="Back to Users"
        onEdit={() => setIsEditModalOpen(true)}
        onToggleStatus={() => setIsToggleModalOpen(true)}
        onDelete={() => setIsDeleteModalOpen(true)}
        onResetPassword={() => handleResetPassword(user.email)}
      />

      {/* KPI Summary Cards */}
      <ProfileSummaryCards
        type="user"
        stats={{
          status: user.status,
          role: user.role,
          department: user.dept,
          lastActive: user.lastActive || 'Today',
          permissionLevel: user.role === 'Organization Admin' ? 'Full Tenant Control' : 'Assigned Role Scope',
          loginCount: 24,
        }}
      />

      {/* Tabs */}
      <ProfileTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Tab Content */}
      <div className="pt-1">
        {activeTab === 'overview' && userView.renderOverview()}
        {activeTab === 'account' && userView.renderAccount()}
        {activeTab === 'permissions' && userView.renderPermissions()}
        {activeTab === 'activity' && userView.renderActivity()}
      </div>

      {/* Modals & Dialogs */}
      {isEditModalOpen && (
        <UserFormModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={handleUpdate}
          initialData={user}
          initialRole={user.role}
        />
      )}

      {isDeleteModalOpen && (
        <ConfirmationDialog
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleDelete}
          title="Delete User Account"
          message={`Are you sure you want to delete ${user.name} (${user.email})? All user sessions, preferences, and activity will be permanently deleted.`}
          confirmText="Delete User"
          isDestructive={true}
        />
      )}

      {isToggleModalOpen && (
        <ConfirmationDialog
          isOpen={isToggleModalOpen}
          onClose={() => setIsToggleModalOpen(false)}
          onConfirm={handleToggleStatus}
          title={user.status === 'Active' ? 'Deactivate User Account' : 'Activate User Account'}
          message={`Are you sure you want to ${
            user.status === 'Active' ? 'deactivate' : 'activate'
          } ${user.name}? ${
            user.status === 'Active'
              ? 'The user will be logged out and cannot sign in until reactivated.'
              : 'The user will regain access immediately.'
          }`}
          confirmText={user.status === 'Active' ? 'Deactivate' : 'Activate'}
          isDestructive={user.status === 'Active'}
        />
      )}
    </div>
  );
};

export default UserProfilePage;
