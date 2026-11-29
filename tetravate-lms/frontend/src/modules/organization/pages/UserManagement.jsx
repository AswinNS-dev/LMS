import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  Download,
  Upload,
  UserPlus,
  Search,
  X,
  RotateCcw,
  MoreVertical,
  Edit3,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Shield,
  GraduationCap,
  BookOpen,
  SlidersHorizontal,
} from 'lucide-react';
import { Pagination } from '../components/common/Pagination';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { UserFormModal } from '../components/users/UserFormModal';
import { BulkImportModal } from '../components/users/BulkImportModal';
import { exportToCsv } from '../utils/exportCsv';
import { USER_ROLES, DEPARTMENTS } from '../constants/organizationConstants';

export const UserManagement = ({ data }) => {
  const navigate = useNavigate();
  // Search & Filter state
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');

  // Sorting state
  const [sortField, setSortField] = useState('name');
  const [sortAsc, setSortAsc] = useState(true);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Selection & Dropdown state
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [activeMenuUserId, setActiveMenuUserId] = useState(null);

  // Modals state
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [isBulkDeleteModal, setIsBulkDeleteModal] = useState(false);

  const actionMenuRef = useRef(null);

  // Close 3-dot dropdown menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) {
        setActiveMenuUserId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Compute live statistics for 4 KPI Cards
  const totalUsersCount = data.users.length;
  const activeUsersCount = data.users.filter(u => u.status === 'Active').length;
  const inactiveUsersCount = data.users.filter(u => u.status === 'Inactive').length;
  const adminUsersCount = data.users.filter(u => u.role === USER_ROLES.ORG_ADMIN).length;

  // Active filter count
  const activeFilterCount = (roleFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (deptFilter !== 'ALL' ? 1 : 0) +
    (search.trim() ? 1 : 0);

  // Filter and sort users
  const filteredUsers = useMemo(() => {
    let result = [...data.users];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        u =>
          (u.name && u.name.toLowerCase().includes(q)) ||
          (u.email && u.email.toLowerCase().includes(q)) ||
          (u.id && u.id.toLowerCase().includes(q)) ||
          (u.dept && u.dept.toLowerCase().includes(q))
      );
    }

    if (roleFilter !== 'ALL') {
      result = result.filter(u => u.role === roleFilter);
    }

    if (statusFilter !== 'ALL') {
      result = result.filter(u => u.status === statusFilter);
    }

    if (deptFilter !== 'ALL') {
      result = result.filter(u => u.dept === deptFilter);
    }

    result.sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [data.users, search, roleFilter, statusFilter, deptFilter, sortField, sortAsc]);

  // Paginated records
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Reset page when search or filters change
  const handleSearchChange = (val) => {
    setSearch(val);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearch('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setDeptFilter('ALL');
    setCurrentPage(1);
  };

  // Sorting Handler
  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const renderSortIndicator = (field) => {
    if (sortField !== field) {
      return <ArrowUpDown style={{ width: '13px', height: '13px', opacity: 0.4 }} />;
    }
    return sortAsc
      ? <ArrowUp style={{ width: '13px', height: '13px', color: 'var(--color-primary)' }} />
      : <ArrowDown style={{ width: '13px', height: '13px', color: 'var(--color-primary)' }} />;
  };

  // Checkbox Selection
  const allPageSelected = paginatedUsers.length > 0 && paginatedUsers.every(u => selectedUserIds.includes(u.id));
  const somePageSelected = paginatedUsers.some(u => selectedUserIds.includes(u.id)) && !allPageSelected;

  const handleToggleSelectAllOnPage = () => {
    if (allPageSelected) {
      const pageIds = new Set(paginatedUsers.map(u => u.id));
      setSelectedUserIds(prev => prev.filter(id => !pageIds.has(id)));
    } else {
      const pageIds = paginatedUsers.map(u => u.id);
      setSelectedUserIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelectUser = (userId) => {
    setSelectedUserIds(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  // Bulk Operations
  const handleBulkActivate = () => {
    if (data.bulkActivateUsers) {
      data.bulkActivateUsers(selectedUserIds);
    } else {
      selectedUserIds.forEach(id => {
        const u = data.users.find(user => user.id === id);
        if (u && u.status !== 'Active') data.toggleUserStatus(id);
      });
      data.showToast?.(`Activated ${selectedUserIds.length} user accounts`);
    }
    setSelectedUserIds([]);
  };

  const handleBulkDeactivate = () => {
    if (data.bulkDeactivateUsers) {
      data.bulkDeactivateUsers(selectedUserIds);
    } else {
      selectedUserIds.forEach(id => {
        const u = data.users.find(user => user.id === id);
        if (u && u.status === 'Active') data.toggleUserStatus(id);
      });
      data.showToast?.(`Deactivated ${selectedUserIds.length} user accounts`);
    }
    setSelectedUserIds([]);
  };

  const handleBulkDeleteConfirm = () => {
    if (data.bulkDeleteUsers) {
      data.bulkDeleteUsers(selectedUserIds);
    } else {
      selectedUserIds.forEach(id => data.deleteUser(id));
      data.showToast?.(`Deleted ${selectedUserIds.length} user accounts`);
    }
    setSelectedUserIds([]);
    setIsBulkDeleteModal(false);
  };

  // Export CSV
  const handleExportUsers = () => {
    const exportDataset = filteredUsers.map(u => ({
      'User ID': u.id,
      'Full Name': u.name,
      'Email': u.email,
      'Role': u.role,
      'Department': u.dept,
      'Status': u.status,
      'Date Registered': u.registeredAt || '2026-01-10',
      'Last Active': u.lastActive,
      'Courses': u.coursesCount || 0,
    }));
    exportToCsv(exportDataset, `users_export_${new Date().toISOString().split('T')[0]}`);
    data.showToast?.(`Exported ${exportDataset.length} users to CSV`);
  };

  // Helpers for user avatar & role badges
  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const getRoleBadge = (role) => {
    if (role === USER_ROLES.ORG_ADMIN) {
      return (
        <span className="pill-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: 600 }}>
          <Shield style={{ width: '12px', height: '12px' }} />
          <span>Org Admin</span>
        </span>
      );
    }
    if (role === USER_ROLES.INSTRUCTOR) {
      return (
        <span className="pill-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: 600 }}>
          <GraduationCap style={{ width: '12px', height: '12px' }} />
          <span>Instructor</span>
        </span>
      );
    }
    return (
      <span className="pill-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11px', fontWeight: 600 }}>
        <BookOpen style={{ width: '12px', height: '12px' }} />
        <span>Learner</span>
      </span>
    );
  };

  const getAvatarStyle = (role) => {
    if (role === USER_ROLES.ORG_ADMIN) {
      return { backgroundColor: 'var(--color-primary-soft)', color: 'var(--color-primary)', borderColor: 'var(--color-primary-border)' };
    }
    if (role === USER_ROLES.INSTRUCTOR) {
      return { backgroundColor: 'var(--color-success-soft)', color: 'var(--color-success)', borderColor: 'var(--color-success-border)' };
    }
    return { backgroundColor: 'rgba(2, 132, 199, 0.1)', color: '#0284C7', borderColor: 'rgba(2, 132, 199, 0.3)' };
  };

  return (
    <div className="space-y-6 text-left" style={{ width: '100%' }}>
      {/* SECTION 1: Page Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)', margin: 0 }}>
              User Management
            </h1>
            <span
              className="pill-badge"
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: '9999px',
                backgroundColor: 'var(--color-bg-subtle)',
                color: 'var(--color-text-muted)',
                border: '1px solid var(--color-border)',
              }}
            >
              {totalUsersCount} Total Accounts
            </span>
          </div>
          <p className="text-[13px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Manage organization members, role allocations, security credentials, and directory rosters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportUsers}
            className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            title="Export filtered user records to CSV"
          >
            <Download style={{ width: '15px', height: '15px', color: 'var(--color-primary)' }} />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBulkImportOpen(true)}
            className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            title="Import users in batch from CSV template"
          >
            <Upload style={{ width: '15px', height: '15px', color: 'var(--color-primary)' }} />
            <span>Bulk CSV Import</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingUser(null);
              setIsAddUserOpen(true);
            }}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            title="Create new user account"
          >
            <UserPlus style={{ width: '15px', height: '15px', color: '#FFFFFF' }} />
            <span>+ Add User</span>
          </button>
        </div>
      </div>

      {/* SECTION 2: Compact User KPI Statistics (4 Balanced Cards) */}
      <div className="org-user-kpi-grid">
        {/* Card 1: Total Users */}
        <div className="surface-card p-4 rounded-2xl flex items-center justify-between gap-3">
          <div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
              Total Users
            </span>
            <div className="font-display font-bold text-[26px] tabular-nums mt-0.5" style={{ color: 'var(--color-text-primary)' }}>
              {totalUsersCount}
            </div>
            <span style={{ fontSize: '11px', color: 'var(--color-primary)', fontWeight: 500 }}>
              +2 added this month
            </span>
          </div>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: 'var(--color-primary-soft)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Users style={{ width: '18px', height: '18px' }} />
          </div>
        </div>

        {/* Card 2: Active Users */}
        <div className="surface-card p-4 rounded-2xl flex items-center justify-between gap-3">
          <div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
              Active Users
            </span>
            <div className="font-display font-bold text-[26px] tabular-nums mt-0.5" style={{ color: 'var(--color-text-primary)' }}>
              {activeUsersCount}
            </div>
            <span style={{ fontSize: '11px', color: 'var(--color-success)', fontWeight: 600 }}>
              {Math.round((activeUsersCount / (totalUsersCount || 1)) * 100)}% engagement rate
            </span>
          </div>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: 'var(--color-success-soft)',
              color: 'var(--color-success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <UserCheck style={{ width: '18px', height: '18px' }} />
          </div>
        </div>

        {/* Card 3: Inactive Users */}
        <div className="surface-card p-4 rounded-2xl flex items-center justify-between gap-3">
          <div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
              Inactive Users
            </span>
            <div className="font-display font-bold text-[26px] tabular-nums mt-0.5" style={{ color: 'var(--color-text-primary)' }}>
              {inactiveUsersCount}
            </div>
            <span style={{ fontSize: '11px', color: inactiveUsersCount > 0 ? 'var(--color-warning)' : 'var(--color-text-muted)', fontWeight: 500 }}>
              {inactiveUsersCount > 0 ? 'Pending verification' : 'Zero inactive'}
            </span>
          </div>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: 'var(--color-warning-soft)',
              color: 'var(--color-warning)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <UserX style={{ width: '18px', height: '18px' }} />
          </div>
        </div>

        {/* Card 4: Org Administrators */}
        <div className="surface-card p-4 rounded-2xl flex items-center justify-between gap-3">
          <div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
              Org Administrators
            </span>
            <div className="font-display font-bold text-[26px] tabular-nums mt-0.5" style={{ color: 'var(--color-text-primary)' }}>
              {adminUsersCount}
            </div>
            <span style={{ fontSize: '11px', color: 'var(--color-primary)', fontWeight: 500 }}>
              Full administrative privileges
            </span>
          </div>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: 'rgba(37, 99, 235, 0.1)',
              color: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck style={{ width: '18px', height: '18px' }} />
          </div>
        </div>
      </div>

      {/* SECTION 3: Filter & Search Toolbar */}
      <div className="surface-card p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Field */}
        <div className="relative flex-1 max-w-md">
          <Search
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '16px',
              height: '16px',
              color: 'var(--color-text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name, email, or user ID..."
            className="input-field"
            style={{
              width: '100%',
              height: '38px',
              paddingLeft: '36px',
              paddingRight: search ? '34px' : '12px',
              fontSize: '13px',
              borderRadius: '10px',
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="cursor-pointer"
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text-muted)',
                padding: '2px',
              }}
              title="Clear search"
            >
              <X style={{ width: '14px', height: '14px' }} />
            </button>
          )}
        </div>

        {/* Dropdowns & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role Filter */}
          <div className="flex items-center gap-1.5">
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="input-field cursor-pointer"
              style={{ height: '38px', padding: '0 28px 0 10px', fontSize: '12.5px', borderRadius: '10px' }}
            >
              <option value="ALL">All Roles</option>
              <option value={USER_ROLES.ORG_ADMIN}>Org Admins</option>
              <option value={USER_ROLES.INSTRUCTOR}>Instructors</option>
              <option value={USER_ROLES.LEARNER}>Learners</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="input-field cursor-pointer"
              style={{ height: '38px', padding: '0 28px 0 10px', fontSize: '12.5px', borderRadius: '10px' }}
            >
              <option value="ALL">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {/* Department Filter */}
          <div className="flex items-center gap-1.5">
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Dept:</span>
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="input-field cursor-pointer"
              style={{ height: '38px', padding: '0 28px 0 10px', fontSize: '12.5px', borderRadius: '10px' }}
            >
              <option value="ALL">All Departments</option>
              {DEPARTMENTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Active Filter Counter & Clear Button */}
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn-secondary h-9 px-3 rounded-xl text-[12px] flex items-center gap-1.5 cursor-pointer"
              style={{ color: 'var(--color-primary)' }}
              title="Reset all search and filter conditions"
            >
              <RotateCcw style={{ width: '13px', height: '13px' }} />
              <span>Clear ({activeFilterCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION 4: Bulk Action Bar (when rows are selected) */}
      {selectedUserIds.length > 0 && (
        <div className="org-bulk-banner">
          <div className="flex items-center gap-2">
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-primary)' }}>
              ✓ {selectedUserIds.length} user{selectedUserIds.length > 1 ? 's' : ''} selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBulkActivate}
              className="btn-secondary h-8 px-3 rounded-lg text-[12px] flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle style={{ width: '14px', height: '14px', color: 'var(--color-success)' }} />
              <span>Activate</span>
            </button>

            <button
              type="button"
              onClick={handleBulkDeactivate}
              className="btn-secondary h-8 px-3 rounded-lg text-[12px] flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle style={{ width: '14px', height: '14px', color: 'var(--color-warning)' }} />
              <span>Deactivate</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBulkDeleteModal(true)}
              className="btn-secondary h-8 px-3 rounded-lg text-[12px] flex items-center gap-1.5 cursor-pointer"
              style={{ color: 'var(--color-error)' }}
            >
              <Trash2 style={{ width: '14px', height: '14px', color: 'var(--color-error)' }} />
              <span>Delete</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedUserIds([])}
              className="text-[12px] text-slate-500 hover:text-slate-800 dark:hover:text-white px-2 py-1 cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* SECTION 5: Enterprise User Data Table */}
      <div className="surface-card rounded-2xl p-4">
        {paginatedUsers.length === 0 ? (
          <EmptyState
            title="No users match the criteria"
            description="Try adjusting your search query, or clear active role, status, and department filters."
            actionText="Clear All Filters"
            onAction={handleClearFilters}
          />
        ) : (
          <>
            <div className="org-table-container">
              <table className="org-table">
                <thead>
                  <tr>
                    {/* Master Checkbox */}
                    <th style={{ width: '44px', textAlign: 'center', padding: '12px 14px' }}>
                      <input
                        type="checkbox"
                        checked={allPageSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = somePageSelected;
                        }}
                        onChange={handleToggleSelectAllOnPage}
                        className="cursor-pointer"
                        style={{ width: '16px', height: '16px', borderRadius: '4px', accentColor: 'var(--color-primary)' }}
                        aria-label="Select all users on this page"
                      />
                    </th>

                    {/* User Column */}
                    <th
                      onClick={() => handleSort('name')}
                      className="cursor-pointer"
                      style={{ minWidth: '200px' }}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>User</span>
                        {renderSortIndicator('name')}
                      </span>
                    </th>

                    {/* Role Column */}
                    <th style={{ minWidth: '130px' }}>
                      <span>Role & Permission</span>
                    </th>

                    {/* Department Column */}
                    <th
                      onClick={() => handleSort('dept')}
                      className="cursor-pointer"
                      style={{ minWidth: '130px' }}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>Department</span>
                        {renderSortIndicator('dept')}
                      </span>
                    </th>

                    {/* Status Column */}
                    <th
                      onClick={() => handleSort('status')}
                      className="cursor-pointer"
                      style={{ minWidth: '90px' }}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>Status</span>
                        {renderSortIndicator('status')}
                      </span>
                    </th>

                    {/* Last Active Column */}
                    <th
                      onClick={() => handleSort('lastActive')}
                      className="cursor-pointer"
                      style={{ minWidth: '110px' }}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>Last Active</span>
                        {renderSortIndicator('lastActive')}
                      </span>
                    </th>

                    {/* Actions Column */}
                    <th style={{ width: '70px', textAlign: 'right' }}>
                      <span>Actions</span>
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedUsers.map((user, idx) => {
                    const isSelected = selectedUserIds.includes(user.id);
                    const isMenuOpen = activeMenuUserId === user.id;
                    const isBottomRow = idx >= paginatedUsers.length - 2 && paginatedUsers.length > 3;

                    return (
                      <tr
                        key={user.id}
                        style={{
                          backgroundColor: isSelected ? 'var(--color-primary-soft)' : undefined,
                        }}
                      >
                        {/* Checkbox */}
                        <td style={{ textAlign: 'center', padding: '14px' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectUser(user.id)}
                            className="cursor-pointer"
                            style={{ width: '16px', height: '16px', borderRadius: '4px', accentColor: 'var(--color-primary)' }}
                            aria-label={`Select ${user.name}`}
                          />
                        </td>

                        {/* User Identity (Avatar + Name + Clean Email) */}
                        <td>
                          <div className="flex items-center gap-3">
                            <div
                              className="org-user-avatar"
                              style={getAvatarStyle(user.role)}
                            >
                              {getInitials(user.name)}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => navigate(`/organization/users/${user.id}`)}
                                className="font-semibold text-[13.5px] hover:underline cursor-pointer block text-left truncate"
                                style={{ color: 'var(--color-text-primary)', background: 'transparent', border: 'none', padding: 0 }}
                                title="Click to view full user profile"
                              >
                                {user.name}
                              </button>
                              <span className="org-user-email truncate">
                                {user.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Role Column */}
                        <td>
                          {getRoleBadge(user.role)}
                        </td>

                        {/* Department Column */}
                        <td>
                          <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-text-primary)' }}>
                            {user.dept}
                          </span>
                        </td>

                        {/* Status Column */}
                        <td>
                          <StatusBadge status={user.status} />
                        </td>

                        {/* Last Active Column */}
                        <td>
                          <span style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                            {user.lastActive}
                          </span>
                        </td>

                        {/* Actions Column (3-Dot Action Popover Menu) */}
                        <td style={{ textAlign: 'right', position: 'relative' }}>
                          <div style={{ position: 'relative', display: 'inline-block' }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuUserId(isMenuOpen ? null : user.id);
                              }}
                              className="org-btn-icon"
                              title="User options"
                              aria-haspopup="true"
                              aria-expanded={isMenuOpen}
                            >
                              <MoreVertical style={{ width: '16px', height: '16px' }} />
                            </button>

                            {/* Dropdown Popover */}
                            {isMenuOpen && (
                              <div
                                ref={actionMenuRef}
                                className="org-table-actions-menu"
                                style={isBottomRow ? { top: 'auto', bottom: 'calc(100% + 4px)' } : {}}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuUserId(null);
                                    navigate(`/organization/users/${user.id}`);
                                  }}
                                  className="org-table-action-item"
                                >
                                  <Eye style={{ width: '14px', height: '14px', color: 'var(--color-primary)' }} />
                                  <span>View Profile</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingUser(user);
                                    setActiveMenuUserId(null);
                                  }}
                                  className="org-table-action-item"
                                >
                                  <Edit3 style={{ width: '14px', height: '14px', color: 'var(--color-text-muted)' }} />
                                  <span>Edit User</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    data.toggleUserStatus(user.id);
                                    setActiveMenuUserId(null);
                                  }}
                                  className="org-table-action-item"
                                >
                                  {user.status === 'Active' ? (
                                    <>
                                      <XCircle style={{ width: '14px', height: '14px', color: 'var(--color-warning)' }} />
                                      <span>Deactivate</span>
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle style={{ width: '14px', height: '14px', color: 'var(--color-success)' }} />
                                      <span>Activate</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteCandidate(user);
                                    setActiveMenuUserId(null);
                                  }}
                                  className="org-table-action-item danger"
                                >
                                  <Trash2 style={{ width: '14px', height: '14px', color: 'var(--color-error)' }} />
                                  <span>Delete User</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination & Page Size Control */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3.5 border-t mt-3" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-2 text-[12.5px] whitespace-nowrap" style={{ color: 'var(--color-text-muted)', flexShrink: 0 }}>
                <span>Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="input-field cursor-pointer"
                  style={{ height: '32px', padding: '0 24px 0 8px', fontSize: '12px', borderRadius: '8px' }}
                >
                  <option value={8}>8</option>
                  <option value={16}>16</option>
                  <option value={24}>24</option>
                </select>
              </div>

              <Pagination
                currentPage={currentPage}
                totalItems={filteredUsers.length}
                pageSize={pageSize}
                onPageChange={(page) => setCurrentPage(page)}
              />
            </div>
          </>
        )}
      </div>

      {/* SECTION 6: Dialog Modals & Drawers */}
      {/* Add / Edit User Modal */}
      <UserFormModal
        isOpen={isAddUserOpen || !!editingUser}
        onClose={() => {
          setIsAddUserOpen(false);
          setEditingUser(null);
        }}
        initialData={editingUser}
        onSubmit={(userData) => {
          if (editingUser) {
            if (data.updateUser) {
              data.updateUser(editingUser.id, userData);
            } else {
              data.updateUserRole(editingUser.id, userData.role);
            }
          } else {
            data.addUser(userData);
          }
          setIsAddUserOpen(false);
          setEditingUser(null);
        }}
        initialRole="Learner"
      />

      {/* Bulk CSV Import Modal */}
      <BulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        onImport={(importedUsers) => {
          data.bulkImportUsers(importedUsers);
        }}
      />


      {/* Single User Deletion Confirmation */}
      <ConfirmationDialog
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (deleteCandidate) {
            data.deleteUser(deleteCandidate.id);
            setDeleteCandidate(null);
          }
        }}
        title="Delete User Record"
        message={`Are you sure you want to permanently delete "${deleteCandidate?.name}"? All associated enrollment records and roster bindings will be detached.`}
        confirmText="Confirm Delete"
      />

      {/* Bulk User Deletion Confirmation */}
      <ConfirmationDialog
        isOpen={isBulkDeleteModal}
        onClose={() => setIsBulkDeleteModal(false)}
        onConfirm={handleBulkDeleteConfirm}
        title="Delete Multiple Users"
        message={`Are you sure you want to permanently delete all ${selectedUserIds.length} selected users? This action cannot be undone.`}
        confirmText={`Delete ${selectedUserIds.length} Users`}
      />
    </div>
  );
};

export default UserManagement;
