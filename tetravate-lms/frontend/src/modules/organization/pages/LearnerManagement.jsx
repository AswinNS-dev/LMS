import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchBar } from '../components/common/SearchBar';
import { FilterDropdown } from '../components/common/FilterDropdown';
import { Pagination } from '../components/common/Pagination';
import { StatusBadge } from '../components/common/StatusBadge';
import { StatCard } from '../components/common/StatCard';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { LearnerFormModal } from '../components/learners/LearnerFormModal';
import { exportToCsv } from '../utils/exportCsv';
import {
  UserPlus,
  Download,
  Award,
  Users,
  CheckCircle,
  Clock,
  GraduationCap,
  RotateCcw,
  MoreVertical,
  BookOpen,
  Edit3,
  Trash2,
  ShieldAlert,
  UserX,
  UserCheck,
} from 'lucide-react';
import { DEPARTMENTS } from '../constants/organizationConstants';
import { getInitials } from '../utils/formatters';

export const LearnerManagement = ({ data }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [progressTierFilter, setProgressTierFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(() => {
    return new URLSearchParams(window.location.search).get('modal') === 'register';
  });
  const [editingLearner, setEditingLearner] = useState(null);

  // Action candidates for confirmations
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [statusToggleCandidate, setStatusToggleCandidate] = useState(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);

  // Bulk row selection
  const [selectedLearnerIds, setSelectedLearnerIds] = useState([]);

  // 3-dot dropdown popover
  const [activeTableMenuId, setActiveTableMenuId] = useState(null);
  const tableMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tableMenuRef.current && !tableMenuRef.current.contains(e.target)) {
        setActiveTableMenuId(null);
      }
    };
    if (activeTableMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeTableMenuId]);

  const learners = data?.learners || [];

  // --- Dynamic Real-Data KPI Calculations ---
  const totalLearners = learners.length;
  const activeLearners = learners.filter((l) => l.status === 'Active').length;
  const inactiveLearners = learners.filter((l) => l.status === 'Inactive').length;
  const activeRate = totalLearners > 0 ? Math.round((activeLearners / totalLearners) * 100) : 100;
  const inactivePercentage = totalLearners > 0 ? Math.round((inactiveLearners / totalLearners) * 100) : 0;

  const averageProgress = useMemo(() => {
    if (totalLearners === 0) return 0;
    const sum = learners.reduce((acc, l) => {
      const p = typeof l.progressAvg === 'number' ? l.progressAvg : parseInt(l.progressAvg, 10) || 0;
      return acc + p;
    }, 0);
    return Math.round(sum / totalLearners);
  }, [learners, totalLearners]);

  const highProgressCount = useMemo(() => {
    return learners.filter((l) => {
      const p = typeof l.progressAvg === 'number' ? l.progressAvg : parseInt(l.progressAvg, 10) || 0;
      return p >= 70;
    }).length;
  }, [learners]);

  const uniqueDepartmentsCount = useMemo(() => {
    const set = new Set();
    learners.forEach((l) => {
      if (l.dept) set.add(l.dept);
    });
    return set.size || DEPARTMENTS.length;
  }, [learners]);

  // Active filter count
  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (deptFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (progressTierFilter !== 'ALL' ? 1 : 0);

  const handleClearFilters = () => {
    setSearch('');
    setDeptFilter('ALL');
    setStatusFilter('ALL');
    setProgressTierFilter('ALL');
    setCurrentPage(1);
  };

  // --- Filtered Learners Dataset ---
  const filteredLearners = useMemo(() => {
    return learners.filter((lrn) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        (lrn.name && lrn.name.toLowerCase().includes(q)) ||
        (lrn.email && lrn.email.toLowerCase().includes(q)) ||
        (lrn.learnerId && lrn.learnerId.toLowerCase().includes(q)) ||
        (lrn.dept && lrn.dept.toLowerCase().includes(q)) ||
        ((lrn.enrolledCourses || []).some(
          (c) =>
            (c.title && c.title.toLowerCase().includes(q)) ||
            (c.code && c.code.toLowerCase().includes(q))
        ));

      const matchDept = deptFilter === 'ALL' || lrn.dept === deptFilter;
      const matchStatus = statusFilter === 'ALL' || lrn.status === statusFilter;

      let matchProgress = true;
      const prog = typeof lrn.progressAvg === 'number' ? lrn.progressAvg : parseInt(lrn.progressAvg, 10) || 0;
      if (progressTierFilter === 'HIGH') {
        matchProgress = prog >= 70;
      } else if (progressTierFilter === 'MID') {
        matchProgress = prog >= 40 && prog < 70;
      } else if (progressTierFilter === 'LOW') {
        matchProgress = prog < 40;
      }

      return matchSearch && matchDept && matchStatus && matchProgress;
    });
  }, [learners, search, deptFilter, statusFilter, progressTierFilter]);

  const paginatedLearners = filteredLearners.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // --- Bulk Selection Operations ---
  const handleSelectAllOnPage = () => {
    const pageIds = paginatedLearners.map((l) => l.id);
    const allSelected = pageIds.every((id) => selectedLearnerIds.includes(id));
    if (allSelected) {
      setSelectedLearnerIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedLearnerIds((prev) => [...new Set([...prev, ...pageIds])]);
    }
  };

  const handleToggleSelectLearner = (id) => {
    setSelectedLearnerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkActivate = () => {
    if (data?.bulkActivateLearners) {
      data.bulkActivateLearners(selectedLearnerIds);
    } else {
      selectedLearnerIds.forEach((id) => {
        const l = learners.find((item) => item.id === id);
        if (l && l.status !== 'Active') data?.toggleLearnerStatus(id);
      });
    }
    setSelectedLearnerIds([]);
  };

  const handleBulkDeactivate = () => {
    if (data?.bulkDeactivateLearners) {
      data.bulkDeactivateLearners(selectedLearnerIds);
    } else {
      selectedLearnerIds.forEach((id) => {
        const l = learners.find((item) => item.id === id);
        if (l && l.status === 'Active') data?.toggleLearnerStatus(id);
      });
    }
    setSelectedLearnerIds([]);
  };

  const handleBulkDeleteConfirm = () => {
    if (data?.bulkDeleteLearners) {
      data.bulkDeleteLearners(selectedLearnerIds);
    } else if (data?.deleteLearner) {
      selectedLearnerIds.forEach((id) => data.deleteLearner(id));
    }
    setSelectedLearnerIds([]);
    setIsBulkDeleteOpen(false);
  };

  // --- Export Roster to CSV ---
  const handleExportRoster = () => {
    const exportData = filteredLearners.map((l) => ({
      'Learner ID': l.learnerId || `AT-LRN-${l.id}`,
      'Full Name': l.name,
      'Email': l.email,
      'Contact Phone': l.phone || '—',
      'Department': l.dept,
      'Account Status': l.status,
      'Enrolled Courses Count': l.coursesCount || l.enrolledCourses?.length || 0,
      'Average Progress': `${l.progressAvg || 0}%`,
      'Certificates Earned': l.certificatesCount || 0,
      'Registered Date': l.registeredAt || '2026-04-05',
    }));
    exportToCsv(
      exportData,
      `tetravate_learners_roster_${new Date().toISOString().split('T')[0]}`
    );
    data?.showToast?.(`Exported ${exportData.length} learner records to CSV`);
  };

  // Helper for progress bar color
  const getProgressColor = (percent) => {
    if (percent >= 70) return 'var(--color-success)';
    if (percent >= 40) return 'var(--color-primary)';
    return 'var(--color-warning)';
  };

  return (
    <div className="space-y-5 text-left" style={{ width: '100%' }}>
      {/* SECTION 1: Breadcrumbs & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1 text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
            <span>TETRAVATE</span>
            <span>/</span>
            <span>ORGANIZATION MANAGEMENT</span>
            <span>/</span>
            <span className="text-blue-600 dark:text-blue-400">LEARNERS</span>
          </div>

          <div className="flex items-center gap-2.5">
            <h1
              className="font-display font-bold text-[24px] tracking-tight"
              style={{ color: 'var(--color-text-primary)', margin: 0 }}
            >
              Learner Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[12px] font-semibold pill-primary font-mono">
              {totalLearners} Learners
            </span>
          </div>

          <p className="text-[13px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Monitor learner accounts, enrollment activity, learning progress and academic achievements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportRoster}
            className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <Download style={{ width: '15px', height: '15px', color: 'var(--color-primary)' }} />
            <span>Export Roster</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingLearner(null);
              setIsAddOpen(true);
            }}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <UserPlus style={{ width: '15px', height: '15px', color: '#FFFFFF' }} />
            <span>+ Register Learner</span>
          </button>
        </div>
      </div>

      {/* SECTION 2: 4 Real-Data Dynamic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Learners"
          value={totalLearners}
          trend={`Across ${uniqueDepartmentsCount} departments`}
          trendType="neutral"
          iconName="Users"
        />
        <StatCard
          title="Active Learners"
          value={activeLearners}
          trend={`${activeRate}% engagement rate`}
          trendType="positive"
          iconName="CheckCircle"
        />
        <StatCard
          title="Inactive Learners"
          value={inactiveLearners}
          trend={inactiveLearners === 0 ? 'Zero dormant accounts' : `${inactivePercentage}% roster dormant`}
          trendType={inactiveLearners === 0 ? 'positive' : 'warning'}
          iconName="Clock"
        />
        <StatCard
          title="Curriculum Progress"
          value={`${averageProgress}%`}
          trend={`${highProgressCount} learners ≥ 70%`}
          trendType="primary"
          iconName="GraduationCap"
        />
      </div>

      {/* SECTION 3: Search, Filters & Reset Toolbar */}
      <div className="surface-card p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div className="flex-1 min-w-[260px]">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setCurrentPage(1);
            }}
            placeholder="Search by learner name, email, ID, department or course..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Department"
            value={deptFilter}
            onChange={(val) => {
              setDeptFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'ALL', label: 'All Departments' },
              ...DEPARTMENTS.map((d) => ({ value: d, label: d })),
            ]}
          />

          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'ALL', label: 'All Status' },
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ]}
          />

          <FilterDropdown
            label="Progress"
            value={progressTierFilter}
            onChange={(val) => {
              setProgressTierFilter(val);
              setCurrentPage(1);
            }}
            options={[
              { value: 'ALL', label: 'All Progress Tiers' },
              { value: 'HIGH', label: 'High Progress (≥ 70%)' },
              { value: 'MID', label: 'Mid Progress (40–69%)' },
              { value: 'LOW', label: 'Needs Support (< 40%)' },
            ]}
          />

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn-secondary h-9 px-3 rounded-xl text-[12px] flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-slate-900"
              title="Reset all search filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ({activeFilterCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION 4: Bulk Action Bar */}
      {selectedLearnerIds.length > 0 && (
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 flex items-center justify-between flex-wrap gap-2.5">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[13px] text-blue-900 dark:text-blue-200">
              {selectedLearnerIds.length} learner{selectedLearnerIds.length > 1 ? 's' : ''} selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBulkActivate}
              className="btn-secondary h-7 px-2.5 rounded-lg text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 flex items-center gap-1 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Activate</span>
            </button>

            <button
              type="button"
              onClick={handleBulkDeactivate}
              className="btn-secondary h-7 px-2.5 rounded-lg text-[11.5px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/60 flex items-center gap-1 cursor-pointer"
            >
              <UserX className="w-3.5 h-3.5" />
              <span>Deactivate</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBulkDeleteOpen(true)}
              className="btn-secondary h-7 px-2.5 rounded-lg text-[11.5px] font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedLearnerIds([])}
              className="text-[11.5px] text-slate-500 hover:underline px-1.5 cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* SECTION 5: Enterprise Learner Roster Table */}
      <div className="surface-card rounded-2xl shadow-xs overflow-hidden">
        {filteredLearners.length === 0 ? (
          <div className="p-8">
            <EmptyState
              iconName="Users"
              title="No learners match the filter criteria"
              description="Adjust search keywords or clear department and progress filters to view all enrolled students."
              actionText="Clear All Filters"
              onAction={handleClearFilters}
            />
          </div>
        ) : (
          <>
            <div className="org-table-container" style={{ overflowX: 'auto', width: '100%' }}>
              <table className="org-table" style={{ width: '100%', minWidth: '960px', tableLayout: 'fixed' }}>
                <thead>
                  <tr>
                    <th style={{ width: '3.5%', textAlign: 'center', padding: '12px 6px' }}>
                      <input
                        type="checkbox"
                        checked={
                          paginatedLearners.length > 0 &&
                          paginatedLearners.every((l) => selectedLearnerIds.includes(l.id))
                        }
                        onChange={handleSelectAllOnPage}
                        className="rounded border-slate-300 dark:border-slate-600 cursor-pointer"
                        title="Select all on this page"
                      />
                    </th>
                    <th style={{ width: '23%', padding: '12px 12px' }}>Learner</th>
                    <th style={{ width: '12%', padding: '12px 10px' }}>Learner ID</th>
                    <th style={{ width: '13%', padding: '12px 10px' }}>Department</th>
                    <th style={{ width: '9%', padding: '12px 8px' }}>Enrolled</th>
                    <th style={{ width: '13%', padding: '12px 10px' }}>Progress</th>
                    <th style={{ width: '10%', padding: '12px 10px' }}>Certificates</th>
                    <th style={{ width: '8.5%', padding: '12px 8px' }}>Status</th>
                    <th style={{ width: '8%', textAlign: 'right', padding: '12px 16px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLearners.map((lrn) => {
                    const enrolledCount = lrn.coursesCount || lrn.enrolledCourses?.length || 0;
                    const prog =
                      typeof lrn.progressAvg === 'number'
                        ? lrn.progressAvg
                        : parseInt(lrn.progressAvg, 10) || 0;
                    const certsCount = lrn.certificatesCount || 0;
                    const isSelected = selectedLearnerIds.includes(lrn.id);

                    return (
                      <tr
                        key={lrn.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td style={{ textAlign: 'center', padding: '12px 6px' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectLearner(lrn.id)}
                            className="rounded border-slate-300 dark:border-slate-600 cursor-pointer"
                          />
                        </td>

                        {/* Learner Identity */}
                        <td style={{ padding: '12px 12px' }}>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="relative shrink-0">
                              <div
                                className="w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-white text-[12px]"
                                style={{
                                  background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                                }}
                              >
                                {getInitials(lrn.name)}
                              </div>
                              <span
                                className={`org-status-beacon ${
                                  lrn.status === 'Active' ? 'active' : 'inactive'
                                }`}
                                style={{ bottom: '0px', right: '0px' }}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => navigate(`/organization/learners/${lrn.id}`)}
                                className="font-semibold text-[13px] text-left hover:underline truncate block cursor-pointer bg-transparent border-0 p-0 shadow-none outline-none"
                                style={{ color: 'var(--color-text-primary)', background: 'transparent', border: 'none', padding: 0 }}
                                title={lrn.name}
                              >
                                {lrn.name}
                              </button>
                              <span
                                className="font-mono text-[11px] block truncate"
                                style={{ color: 'var(--color-text-muted)' }}
                                title={lrn.email}
                              >
                                {lrn.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Learner ID */}
                        <td style={{ padding: '12px 10px' }}>
                          <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                            {lrn.learnerId || `AT-LRN-${lrn.id}`}
                          </span>
                        </td>

                        {/* Department */}
                        <td style={{ padding: '12px 10px' }}>
                          <div
                            className="text-[12.5px] font-medium truncate"
                            style={{ color: 'var(--color-text-primary)' }}
                            title={lrn.dept}
                          >
                            {lrn.dept}
                          </div>
                        </td>

                        {/* Enrolled Courses */}
                        <td style={{ padding: '12px 8px' }}>
                          <span className="font-mono text-[12px] font-semibold tabular-nums text-slate-800 dark:text-slate-200 flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                            {enrolledCount}
                          </span>
                        </td>

                        {/* Curriculum Progress */}
                        <td style={{ padding: '12px 10px' }}>
                          <div className="space-y-1 pr-1">
                            <div className="flex items-center justify-between text-[11px] font-medium">
                              <span style={{ color: 'var(--color-text-muted)' }}>Progress</span>
                              <span
                                className="font-mono font-bold"
                                style={{ color: getProgressColor(prog) }}
                              >
                                {prog}%
                              </span>
                            </div>
                            <div
                              className="h-1.5 w-full rounded-full overflow-hidden"
                              style={{ backgroundColor: 'var(--color-border)' }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.max(0, prog))}%`,
                                  backgroundColor: getProgressColor(prog),
                                }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Certificates */}
                        <td style={{ padding: '12px 10px' }}>
                          <span
                            className="font-mono text-[12px] flex items-center gap-1 font-semibold"
                            style={{ color: certsCount > 0 ? 'var(--color-success)' : 'var(--color-text-muted)' }}
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>{certsCount}</span>
                          </span>
                        </td>

                        {/* Status Badge */}
                        <td style={{ padding: '12px 8px' }}>
                          <StatusBadge status={lrn.status} />
                        </td>

                        {/* Actions */}
                        <td className="text-right" style={{ padding: '12px 16px' }}>
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/organization/learners/${lrn.id}`)}
                              className="btn-secondary h-7 px-2.5 rounded-lg text-[11.5px] font-semibold cursor-pointer"
                            >
                              Profile
                            </button>

                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveTableMenuId(
                                    activeTableMenuId === lrn.id ? null : lrn.id
                                  )
                                }
                                className="org-btn-icon btn-secondary flex items-center justify-center cursor-pointer rounded-lg h-7 w-7"
                                title="Learner options"
                              >
                                <MoreVertical className="w-3.5 h-3.5 text-slate-500" />
                              </button>

                              {activeTableMenuId === lrn.id && (
                                <div className="org-table-actions-menu" ref={tableMenuRef}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveTableMenuId(null);
                                      navigate(`/organization/learners/${lrn.id}`);
                                    }}
                                    className="org-table-action-item"
                                  >
                                    <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                                    <span>View Profile</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveTableMenuId(null);
                                      setEditingLearner(lrn);
                                    }}
                                    className="org-table-action-item"
                                  >
                                    <Edit3 className="w-3.5 h-3.5 text-indigo-500" />
                                    <span>Edit Learner</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveTableMenuId(null);
                                      if (lrn.status === 'Active') {
                                        setStatusToggleCandidate(lrn);
                                      } else {
                                        data?.toggleLearnerStatus(lrn.id);
                                      }
                                    }}
                                    className="org-table-action-item"
                                  >
                                    {lrn.status === 'Active' ? (
                                      <>
                                        <UserX className="w-3.5 h-3.5 text-amber-500" />
                                        <span>Deactivate Learner</span>
                                      </>
                                    ) : (
                                      <>
                                        <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                                        <span>Activate Learner</span>
                                      </>
                                    )}
                                  </button>

                                  <div
                                    className="my-1 border-t"
                                    style={{ borderColor: 'var(--color-border)' }}
                                  />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveTableMenuId(null);
                                      setDeleteCandidate(lrn);
                                    }}
                                    className="org-table-action-item"
                                    style={{ color: 'var(--color-error)' }}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" style={{ color: 'var(--color-error)' }} />
                                    <span>Delete Learner</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <Pagination
                currentPage={currentPage}
                totalItems={filteredLearners.length}
                pageSize={pageSize}
                onPageChange={(page) => setCurrentPage(page)}
              />
            </div>
          </>
        )}
      </div>

      {/* --- MODALS & DRAWERS --- */}

      {/* Register New Learner Modal */}
      <LearnerFormModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdd={data?.addLearner}
        existingLearners={learners}
      />

      {/* Edit Learner Modal */}
      <LearnerFormModal
        isOpen={!!editingLearner}
        onClose={() => setEditingLearner(null)}
        initialData={editingLearner}
        onUpdate={data?.updateLearner}
        existingLearners={learners}
      />


      {/* Deactivate Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!statusToggleCandidate}
        onClose={() => setStatusToggleCandidate(null)}
        onConfirm={() => {
          if (statusToggleCandidate) {
            data?.toggleLearnerStatus(statusToggleCandidate.id);
            setStatusToggleCandidate(null);
          }
        }}
        title="Deactivate Learner Account"
        message={`Are you sure you want to deactivate "${statusToggleCandidate?.name}"? Deactivating will suspend system login, but all course enrollments, learning progress, assessment history, and certificates will remain 100% preserved.`}
        confirmText="Deactivate Account"
        danger={false}
      />

      {/* Single Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (deleteCandidate) {
            if (data?.deleteLearner) {
              data.deleteLearner(deleteCandidate.id);
            } else if (data?.deleteUser) {
              data.deleteUser(deleteCandidate.id);
            }
            setDeleteCandidate(null);
          }
        }}
        title="Delete Learner Record"
        message={`Are you sure you want to permanently delete "${deleteCandidate?.name}"? This will revoke system credentials and remove this record from the active roster.`}
        confirmText="Delete Learner"
        danger={true}
      />

      {/* Bulk Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        onConfirm={handleBulkDeleteConfirm}
        title="Delete Selected Learners"
        message={`Are you sure you want to permanently delete ${selectedLearnerIds.length} learner accounts? This action cannot be undone.`}
        confirmText={`Delete ${selectedLearnerIds.length} Accounts`}
        danger={true}
      />
    </div>
  );
};

export default LearnerManagement;
