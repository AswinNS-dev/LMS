import React, { useState } from 'react';
import { PendingEnrollmentsTable } from '../components/enrollments/PendingEnrollmentsTable';
import { ActiveEnrollmentsTable } from '../components/enrollments/ActiveEnrollmentsTable';
import { EnrollLearnerModal } from '../components/enrollments/EnrollLearnerModal';
import { StatCard } from '../components/common/StatCard';
import { exportToCsv } from '../utils/exportCsv';
import { UserPlus, Download, UserCheck, Clock, CheckCircle } from 'lucide-react';

export const EnrollmentManagement = ({ data }) => {
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'pending'
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);

  const handleExportEnrollments = () => {
    const exportData = data.activeEnrollments.map(e => ({
      Target: e.target,
      Email: e.email,
      Course: e.course,
      Batch: e.batch,
      EnrolledOn: e.enrolledOn,
      Deadline: e.deadline,
      Progress: `${e.progress}%`,
      Status: e.status,
    }));
    exportToCsv(exportData, 'active_enrollments_export');
  };

  return (
    <div className="space-y-5 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Enrollment Management
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
            Process self-enrollment requests, assign students to cohorts, and track completion progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportEnrollments}
            className="btn-secondary h-9 px-3 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Download style={{ width: '15px', height: '15px', color: 'var(--color-primary)' }} />
            <span>Export Enrollments</span>
          </button>

          <button
            type="button"
            onClick={() => setIsEnrollModalOpen(true)}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <UserPlus style={{ width: '15px', height: '15px', color: '#FFFFFF' }} />
            <span>+ Enroll Learner</span>
          </button>
        </div>
      </div>

      {/* 4 Enrollment KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Enrollments"
          value={(data.activeEnrollments?.length || 0) + (data.pendingEnrollments?.length || 0)}
          trend="Across all cohorts"
          trendType="positive"
          iconName="UserPlus"
        />
        <StatCard
          title="Active Enrollments"
          value={data.activeEnrollments?.length ?? 0}
          trend="In training cohorts"
          trendType="positive"
          iconName="UserCheck"
        />
        <StatCard
          title="Pending Approvals"
          value={data.pendingEnrollments?.length ?? 0}
          trend="Action required"
          trendType="warning"
          iconName="Clock"
          onClick={() => setActiveTab('pending')}
        />
        <StatCard
          title="Completed"
          value={(data.activeEnrollments || []).filter((e) => Number(e.progress || 0) >= 100 || e.status === 'Completed').length}
          trend="100% course progress"
          trendType="positive"
          iconName="CheckCircle"
        />
      </div>

      {/* Tabs */}
      <div className="org-tabs" role="tablist" aria-label="Enrollment views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'active'}
          onClick={() => setActiveTab('active')}
          className={`org-tab ${activeTab === 'active' ? 'active' : ''}`}
        >
          <span>Active Enrollments ({data.activeEnrollments.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pending'}
          onClick={() => setActiveTab('pending')}
          className={`org-tab flex items-center gap-1.5 ${activeTab === 'pending' ? 'active' : ''}`}
        >
          <span>Pending Authorizations</span>
          {data.pendingEnrollments.length > 0 && (
            <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded pill-warning tabular-nums font-bold">
              {data.pendingEnrollments.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'active' ? (
        <ActiveEnrollmentsTable
          enrollments={data.activeEnrollments}
          onCancelEnrollment={data.cancelEnrollment}
        />
      ) : (
        <PendingEnrollmentsTable
          pendingEnrollments={data.pendingEnrollments}
          onDecide={data.decideEnrollmentRequest}
        />
      )}

      {/* Manual Enroll Modal */}
      <EnrollLearnerModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        onEnroll={data.createEnrollment}
        learners={data.learners}
        courses={data.courses}
        batches={data.batches}
      />
    </div>
  );
};

export default EnrollmentManagement;
