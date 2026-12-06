import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  RefreshCw,
  Calendar,
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  UserPlus,
  Award,
  AlertTriangle,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { organizationApi } from '../services/organizationApi';
import {
  REPORT_TABS,
  DATE_RANGE_OPTIONS,
  buildOrganizationReportModel,
} from '../services/reportsAnalyticsService';
import { ExecutiveOverviewTab } from '../components/reports/tabs/ExecutiveOverviewTab';
import { LearnerReportsTab } from '../components/reports/tabs/LearnerReportsTab';
import { CourseReportsTab } from '../components/reports/tabs/CourseReportsTab';
import { InstructorReportsTab } from '../components/reports/tabs/InstructorReportsTab';
import { EnrollmentReportsTab } from '../components/reports/tabs/EnrollmentReportsTab';
import { CompletionReportsTab } from '../components/reports/tabs/CompletionReportsTab';
import { ExportReportModal } from '../components/reports/ExportReportModal';

const TAB_ICONS = {
  executive: LayoutDashboard,
  learners: Users,
  courses: BookOpen,
  instructors: GraduationCap,
  enrollments: UserPlus,
  completion: Award,
};

const VALID_TAB_IDS = new Set(REPORT_TABS.map((t) => t.id));
const VALID_RANGE_IDS = new Set(DATE_RANGE_OPTIONS.map((r) => r.id));

export const ReportsAnalytics = ({ data }) => {
  const auth = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramTab = searchParams.get('tab');
  const paramRange = searchParams.get('range');

  const activeTab = VALID_TAB_IDS.has(paramTab) ? paramTab : 'executive';
  const dateRange = VALID_RANGE_IDS.has(paramRange) ? paramRange : '30d';

  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return d.toISOString().split('T')[0];
  });
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().split('T')[0]);

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportOverride, setExportOverride] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [backendState, setBackendState] = useState({
    organization: null,
    members: [],
    courses: [],
  });

  const activeOrganizationId =
    auth?.organization?.id ||
    auth?.user?.organizationId ||
    data?.activeOrganizationId ||
    '11111111-1111-1111-1111-111111111111';

  const organizationName =
    backendState.organization?.name ||
    auth?.organization?.name ||
    data?.orgSettings?.name ||
    'Apex Tech Academy';

  const syncBackendData = useCallback(async (showFeedback = false) => {
    setSyncing(true);
    try {
      const [orgRes, membersRes, coursesRes] = await Promise.all([
        organizationApi.getCurrentOrganization(),
        organizationApi.getOrganizationMembers(),
        organizationApi.getCourses(),
      ]);
      setBackendState({
        organization: orgRes?.data || null,
        members: membersRes?.data?.users || [],
        courses: coursesRes?.data?.courses || [],
      });
      if (showFeedback && data?.showToast) {
        data.showToast('Analytics data refreshed from organization records');
      }
    } finally {
      setSyncing(false);
    }
  }, [data]);

  useEffect(() => {
    syncBackendData(false);
  }, [activeOrganizationId]);

  const handleTabChange = (nextTabId) => {
    if (!VALID_TAB_IDS.has(nextTabId)) return;
    setSearchParams({ tab: nextTabId, range: dateRange });
  };

  const handleRangeChange = (nextRangeId) => {
    if (!VALID_RANGE_IDS.has(nextRangeId)) return;
    setSearchParams({ tab: activeTab, range: nextRangeId });
  };

  const model = useMemo(
    () =>
      buildOrganizationReportModel({
        data,
        backendState,
        activeOrganizationId,
        rangeId: dateRange,
        customStart,
        customEnd,
      }),
    [data, backendState, activeOrganizationId, dateRange, customStart, customEnd]
  );

  const handleOpenExportFromTable = (key, rows) => {
    setExportOverride({ key, rows });
    setIsExportOpen(true);
  };

  const handleOpenGlobalExport = () => {
    setExportOverride(null);
    setIsExportOpen(true);
  };

  const renderActiveReport = () => {
    switch (activeTab) {
      case 'learners':
        return <LearnerReportsTab model={model} onExportRows={handleOpenExportFromTable} />;
      case 'courses':
        return <CourseReportsTab model={model} onExportRows={handleOpenExportFromTable} />;
      case 'instructors':
        return <InstructorReportsTab model={model} onExportRows={handleOpenExportFromTable} />;
      case 'enrollments':
        return <EnrollmentReportsTab model={model} onExportRows={handleOpenExportFromTable} />;
      case 'completion':
        return <CompletionReportsTab model={model} onExportRows={handleOpenExportFromTable} />;
      case 'executive':
      default:
        return (
          <ExecutiveOverviewTab
            model={model}
            onSwitchTab={handleTabChange}
            onExportRows={handleOpenExportFromTable}
          />
        );
    }
  };

  return (
    <div className="org-rep-page">
      {/* A. Global Report Page Header */}
      <header className="org-rep-header">
        <div>
          <div className="org-rep-breadcrumb">Organization / Reports &amp; Analytics</div>
          <h1 className="org-rep-title">Reports &amp; Learning Analytics</h1>
          <p className="org-rep-subtitle">
            Gain actionable insights into learner performance, course effectiveness and organizational learning outcomes.
          </p>
        </div>

        <div className="org-rep-header-actions">
          <div className="org-rep-date-select-wrap">
            <Calendar className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
            <select
              aria-label="Select reporting date range"
              value={dateRange}
              onChange={(e) => handleRangeChange(e.target.value)}
              className="input-field org-rep-date-select"
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => syncBackendData(true)}
            disabled={syncing}
            className="btn-secondary org-rep-btn"
            title="Refresh organization analytics data"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenGlobalExport}
            className="btn-primary org-rep-btn"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </header>

      {/* Custom Date Inputs & Active Reporting Period Bar */}
      <div className="org-rep-period-bar">
        <div className="org-rep-period-info">
          <span className="org-rep-period-chip">
            <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--color-primary)' }} />
            <span>
              Reporting Period: <strong>{model.window.label}</strong>
            </span>
          </span>
          <span className="org-rep-scope-chip">
            <Building2 className="w-3.5 h-3.5" />
            <span>Scope: {organizationName}</span>
          </span>
        </div>

        {dateRange === 'custom' && (
          <div className="org-rep-custom-dates">
            <label className="org-rep-custom-field">
              <span>From</span>
              <input
                type="date"
                aria-label="Custom start date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="input-field org-rep-date-input"
              />
            </label>
            <label className="org-rep-custom-field">
              <span>To</span>
              <input
                type="date"
                aria-label="Custom end date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="input-field org-rep-date-input"
              />
            </label>
          </div>
        )}
      </div>

      {!model.window.valid && model.window.error && (
        <div className="org-ann-error-banner" role="alert">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{model.window.error}</span>
        </div>
      )}

      {/* B. Distinct Segmented Report Navigation Container */}
      <nav className="org-rep-tabs-shell custom-scroll" aria-label="Report Categories">
        <div className="org-rep-tabs-list" role="tablist">
          {REPORT_TABS.map((tab) => {
            const Icon = TAB_ICONS[tab.id] || LayoutDashboard;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabChange(tab.id)}
                className={`org-rep-tab-btn ${isActive ? 'active' : ''}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* C. Active Report Tab Content */}
      <main key={`${activeTab}-${dateRange}`} aria-live="polite">
        {renderActiveReport()}
      </main>

      {/* Export Modal */}
      <ExportReportModal
        isOpen={isExportOpen}
        onClose={() => {
          setIsExportOpen(false);
          setExportOverride(null);
        }}
        activeTab={activeTab}
        rangeId={dateRange}
        dateLabel={model.window.label}
        organizationName={organizationName}
        model={model}
        customExportOverride={exportOverride}
        onExportComplete={(msg, type = 'success') => {
          if (data?.showToast) data.showToast(msg, type);
        }}
      />
    </div>
  );
};

export default ReportsAnalytics;
