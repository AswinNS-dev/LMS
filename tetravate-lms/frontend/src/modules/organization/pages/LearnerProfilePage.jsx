import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Award,
  CheckCircle,
  Clock,
  LayoutDashboard,
  ArrowLeft,
  FileText,
} from 'lucide-react';
import { ProfileHeader } from '../components/profile/ProfileHeader';
import { ProfileSummaryCards } from '../components/profile/ProfileSummaryCards';
import { ProfileTabs } from '../components/profile/ProfileTabs';
import { LearnerProfileView } from '../components/profile/LearnerProfileView';
import { LearnerFormModal } from '../components/learners/LearnerFormModal';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';

export const LearnerProfilePage = ({ data }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(() => {
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (['overview', 'enrollments', 'progress', 'certificates', 'activity'].includes(tabParam)) {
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

  const learners = data?.learners || [];
  const learner = learners.find(
    (l) => String(l.id) === String(id) || String(l.learnerId) === String(id)
  );

  if (!learner) {
    return (
      <div className="surface-card p-12 text-center rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs max-w-lg mx-auto my-12">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
          <FileText className="w-6 h-6" />
        </div>
        <h3 className="font-display font-bold text-[18px] text-slate-900 dark:text-slate-100">
          Learner Record Not Found
        </h3>
        <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
          The requested learner ID &quot;{id}&quot; does not match any registered students in this organization.
        </p>
        <button
          type="button"
          onClick={() => navigate('/organization/learners')}
          className="btn-primary h-9 px-4 rounded-xl text-[12.5px] mt-6 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Learner Directory</span>
        </button>
      </div>
    );
  }

  const enrolledCourses = learner.enrolledCourses || [];
  const completedCourses = enrolledCourses.filter(
    (c) => c.progress === 100 || c.status === 'Completed'
  );
  const certificatesCount = learner.certificatesCount || completedCourses.length || 0;
  const progressAvg =
    typeof learner.progressAvg === 'number'
      ? learner.progressAvg
      : parseInt(learner.progressAvg, 10) || 0;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'enrollments',
      label: 'Enrollments',
      icon: BookOpen,
      count: enrolledCourses.length,
    },
    { id: 'progress', label: 'Progress & Exams', icon: CheckCircle },
    {
      id: 'certificates',
      label: 'Certificates',
      icon: Award,
      count: certificatesCount,
    },
    { id: 'activity', label: 'Account Audit', icon: Clock },
  ];

  const handleToggleStatus = () => {
    data.toggleLearnerStatus(learner.id);
    const nextStatus = learner.status === 'Active' ? 'Inactive' : 'Active';
    data.showToast?.(`Learner account status changed to ${nextStatus}`);
  };

  const handleDelete = () => {
    data.deleteLearner(learner.id);
    data.showToast?.(`Learner ${learner.name} was successfully removed`);
    navigate('/organization/learners');
  };

  const handleUpdate = (updatedLearner) => {
    data.updateLearner(updatedLearner);
    data.showToast?.(`Learner profile for ${updatedLearner.name} updated successfully`);
    setIsEditModalOpen(false);
  };

  const learnerView = LearnerProfileView({ learner, courses: data?.courses || [] });

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <ProfileHeader
        name={learner.name}
        role="Learner"
        idBadge={learner.learnerId || `AT-LRN-${learner.id}`}
        status={learner.status}
        email={learner.email}
        phone={learner.phone || '+1 (555) 019-3322'}
        department={learner.dept}
        registeredAt={learner.registeredAt}
        lastActive={learner.lastActive || 'Today, 14:10'}
        backUrl="/organization/learners"
        backLabel="Back to Learners"
        onEdit={() => setIsEditModalOpen(true)}
        onToggleStatus={() => setIsToggleModalOpen(true)}
        onDelete={() => setIsDeleteModalOpen(true)}
      />

      {/* KPI Summary Cards */}
      <ProfileSummaryCards
        type="learner"
        stats={{
          enrolledCount: enrolledCourses.length,
          activeCount: enrolledCourses.length - completedCourses.length,
          progressAvg,
          completedCount: completedCourses.length,
          completionRate:
            enrolledCourses.length > 0
              ? Math.round((completedCourses.length / enrolledCourses.length) * 100)
              : 0,
          certificatesCount,
        }}
      />

      {/* Tabs */}
      <ProfileTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Tab Content */}
      <div className="pt-1">
        {activeTab === 'overview' && learnerView.renderOverview()}
        {activeTab === 'enrollments' && learnerView.renderEnrollments()}
        {activeTab === 'progress' && learnerView.renderProgress()}
        {activeTab === 'certificates' && learnerView.renderCertificates()}
        {activeTab === 'activity' && learnerView.renderActivity()}
      </div>

      {/* Modals & Dialogs */}
      {isEditModalOpen && (
        <LearnerFormModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onUpdate={handleUpdate}
          initialData={learner}
          existingLearners={learners}
        />
      )}

      {isDeleteModalOpen && (
        <ConfirmationDialog
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleDelete}
          title="Delete Learner Account"
          message={`Are you sure you want to delete ${learner.name} (${learner.learnerId || learner.id})? All enrollment records and learning progress will be permanently erased.`}
          confirmText="Delete Learner"
          isDestructive={true}
        />
      )}

      {isToggleModalOpen && (
        <ConfirmationDialog
          isOpen={isToggleModalOpen}
          onClose={() => setIsToggleModalOpen(false)}
          onConfirm={handleToggleStatus}
          title={learner.status === 'Active' ? 'Deactivate Learner' : 'Activate Learner'}
          message={`Are you sure you want to ${
            learner.status === 'Active' ? 'deactivate' : 'activate'
          } ${learner.name}? ${
            learner.status === 'Active'
              ? 'The learner will lose access to course materials until reactivated.'
              : 'The learner will immediately regain full access to their courses.'
          }`}
          confirmText={learner.status === 'Active' ? 'Deactivate' : 'Activate'}
          isDestructive={learner.status === 'Active'}
        />
      )}
    </div>
  );
};

export default LearnerProfilePage;
