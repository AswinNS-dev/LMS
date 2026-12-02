import React, { useState, useMemo, useRef } from 'react';
import { History, Plus } from 'lucide-react';
import { AnnouncementForm } from '../components/announcements/AnnouncementForm';
import { AnnouncementPreviewModal } from '../components/announcements/AnnouncementPreviewModal';
import { AnnouncementDetailModal } from '../components/announcements/AnnouncementDetailModal';
import { AnnouncementHistoryList } from '../components/announcements/AnnouncementHistoryList';
import { StatCard } from '../components/common/StatCard';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';

const PRIORITY_RANK = { Urgent: 3, High: 2, Normal: 1, Low: 0 };

export const Announcements = ({ data }) => {
  const [previewData, setPreviewData] = useState(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [cancelScheduleCandidate, setCancelScheduleCandidate] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const composerRef = useRef(null);
  const subjectInputRef = useRef(null);

  const announcements = data.announcements || [];

  // Dynamic KPI metrics
  const totalCount = announcements.length;
  const publishedCount = announcements.filter(
    (a) => (a.status || 'Published') === 'Published'
  ).length;
  const scheduledCount = announcements.filter(
    (a) => a.status === 'Scheduled'
  ).length;
  const draftsCount = announcements.filter(
    (a) => a.status === 'Draft'
  ).length;

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    priorityFilter !== 'ALL';

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setPriorityFilter('ALL');
  };

  const filteredAnnouncements = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = announcements.filter((a) => {
      const aStatus = a.status || 'Published';
      const aPriority = a.priority || 'Normal';

      const matchSearch =
        !q ||
        (a.subject && a.subject.toLowerCase().includes(q)) ||
        (a.message && a.message.toLowerCase().includes(q)) ||
        (a.audience && a.audience.toLowerCase().includes(q)) ||
        (a.author && a.author.toLowerCase().includes(q));

      const matchStatus = statusFilter === 'ALL' || aStatus === statusFilter;
      const matchType = typeFilter === 'ALL' || a.type === typeFilter;
      const matchPriority =
        priorityFilter === 'ALL' || aPriority === priorityFilter;

      return matchSearch && matchStatus && matchType && matchPriority;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return (a.sortTimestamp || 0) - (b.sortTimestamp || 0);
      }
      if (sortBy === 'priority') {
        const diff =
          (PRIORITY_RANK[b.priority || 'Normal'] || 0) -
          (PRIORITY_RANK[a.priority || 'Normal'] || 0);
        return diff !== 0 ? diff : (b.sortTimestamp || 0) - (a.sortTimestamp || 0);
      }
      if (sortBy === 'title') {
        return (a.subject || '').localeCompare(b.subject || '');
      }
      // newest
      return (b.sortTimestamp || 0) - (a.sortTimestamp || 0);
    });
  }, [announcements, search, statusFilter, typeFilter, priorityFilter, sortBy]);

  const focusComposer = () => {
    composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      subjectInputRef.current?.focus();
    }, 180);
  };

  const scrollToHistory = () => {
    document
      .getElementById('org-ann-history-panel')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCreateNew = () => {
    setEditingAnnouncement(null);
    focusComposer();
  };

  const handleSubmitAnnouncement = (formData, existingId) => {
    if (existingId && data.updateAnnouncement) {
      data.updateAnnouncement(existingId, formData);
      setEditingAnnouncement(null);
    } else {
      data.broadcastAnnouncement(formData);
    }
  };

  const handleEditAnnouncement = (item) => {
    setEditingAnnouncement({ ...item, _forceSchedule: false });
    focusComposer();
  };

  const handleScheduleAnnouncement = (item) => {
    setEditingAnnouncement({ ...item, _forceSchedule: true });
    focusComposer();
  };

  const handlePublishAnnouncement = (item) => {
    if (data.publishAnnouncement) {
      data.publishAnnouncement(item.id);
    }
    if (editingAnnouncement?.id === item.id) {
      setEditingAnnouncement(null);
    }
  };

  const confirmCancelScheduled = () => {
    if (!cancelScheduleCandidate) return;
    if (data.cancelScheduledAnnouncement) {
      data.cancelScheduledAnnouncement(cancelScheduleCandidate.id);
    }
    if (editingAnnouncement?.id === cancelScheduleCandidate.id) {
      setEditingAnnouncement(null);
    }
    setCancelScheduleCandidate(null);
  };

  const confirmDeleteAnnouncement = () => {
    if (!deleteCandidate) return;
    data.deleteAnnouncement(deleteCandidate.id);
    if (editingAnnouncement?.id === deleteCandidate.id) {
      setEditingAnnouncement(null);
    }
    if (selectedAnnouncement?.id === deleteCandidate.id) {
      setSelectedAnnouncement(null);
    }
    setDeleteCandidate(null);
  };

  return (
    <div className="org-ann-page">
      {/* A. Page Header */}
      <header className="org-ann-page-header">
        <div>
          <div className="org-ann-breadcrumb">Organization / Announcements</div>
          <h1 className="org-ann-title">Announcements &amp; Communication</h1>
          <p className="org-ann-subtitle">
            Create, schedule and manage important updates for your organization.
          </p>
        </div>

        <div className="org-ann-header-actions">
          <button
            type="button"
            onClick={scrollToHistory}
            className="btn-secondary org-ann-btn"
          >
            <History className="w-4 h-4" />
            <span>View Delivery History</span>
          </button>
          <button
            type="button"
            onClick={handleCreateNew}
            className="btn-primary org-ann-btn"
          >
            <Plus className="w-4 h-4" />
            <span>Create Announcement</span>
          </button>
        </div>
      </header>

      {/* B. Equal-Height KPI Section */}
      <section className="org-ann-kpi-grid" aria-label="Announcement summary metrics">
        <div className={`org-ann-kpi-slot ${statusFilter === 'ALL' ? 'is-active' : ''}`}>
          <StatCard
            title="Total Announcements"
            value={totalCount}
            trend="All organization notices"
            trendType="neutral"
            iconName="Bell"
            onClick={() => handleClearFilters()}
          />
        </div>
        <div className={`org-ann-kpi-slot ${statusFilter === 'Published' ? 'is-active' : ''}`}>
          <StatCard
            title="Published"
            value={publishedCount}
            trend="Delivered to audience"
            trendType="positive"
            iconName="CheckCircle"
            onClick={() => setStatusFilter('Published')}
          />
        </div>
        <div className={`org-ann-kpi-slot ${statusFilter === 'Scheduled' ? 'is-active' : ''}`}>
          <StatCard
            title="Scheduled"
            value={scheduledCount}
            trend="Queued for delivery"
            trendType="primary"
            iconName="Clock"
            onClick={() => setStatusFilter('Scheduled')}
          />
        </div>
        <div className={`org-ann-kpi-slot ${statusFilter === 'Draft' ? 'is-active' : ''}`}>
          <StatCard
            title="Drafts"
            value={draftsCount}
            trend="Saved in progress"
            trendType="neutral"
            iconName="FileText"
            onClick={() => setStatusFilter('Draft')}
          />
        </div>
      </section>

      {/* C. Coordinated Two-Column Workspace (40% Composer / 60% History) */}
      <div className="org-ann-main-grid">
        <div ref={composerRef} className="org-ann-composer-col min-w-0">
          <AnnouncementForm
            onSubmitAnnouncement={handleSubmitAnnouncement}
            onPreview={setPreviewData}
            editingAnnouncement={editingAnnouncement}
            onCancelEdit={() => setEditingAnnouncement(null)}
            courses={data.courses || []}
            batches={data.batches || []}
            subjectInputRef={subjectInputRef}
          />
        </div>

        <div className="org-ann-history-col min-w-0">
          <AnnouncementHistoryList
            announcements={filteredAnnouncements}
            totalCount={totalCount}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            priorityFilter={priorityFilter}
            onPriorityFilterChange={setPriorityFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
            editingId={editingAnnouncement?.id || null}
            onViewAnnouncement={setSelectedAnnouncement}
            onEditAnnouncement={handleEditAnnouncement}
            onPublishAnnouncement={handlePublishAnnouncement}
            onScheduleAnnouncement={handleScheduleAnnouncement}
            onCancelScheduled={setCancelScheduleCandidate}
            onDeleteAnnouncement={setDeleteCandidate}
            onCreateNew={handleCreateNew}
          />
        </div>
      </div>

      {/* Preview Modal (Unsaved Form Preview Only) */}
      <AnnouncementPreviewModal
        isOpen={Boolean(previewData)}
        onClose={() => setPreviewData(null)}
        announcement={previewData}
        organizationName={data.orgSettings?.name || 'Tetravate Academy'}
      />

      {/* Full Announcement Details Modal */}
      <AnnouncementDetailModal
        isOpen={Boolean(selectedAnnouncement)}
        onClose={() => setSelectedAnnouncement(null)}
        announcement={selectedAnnouncement}
        onEdit={handleEditAnnouncement}
        onPublish={handlePublishAnnouncement}
        onReschedule={handleScheduleAnnouncement}
        onCancelScheduled={setCancelScheduleCandidate}
        onDelete={setDeleteCandidate}
      />

      {/* Cancel Scheduled Delivery Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(cancelScheduleCandidate)}
        onClose={() => setCancelScheduleCandidate(null)}
        onConfirm={confirmCancelScheduled}
        title="Cancel Scheduled Announcement"
        message={
          cancelScheduleCandidate
            ? `Cancel scheduled delivery for "${cancelScheduleCandidate.subject}" and return it to Drafts?`
            : ''
        }
        confirmText="Move to Drafts"
        cancelText="Keep Scheduled"
        isDestructive={false}
      />

      {/* Delete Announcement Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deleteCandidate)}
        onClose={() => setDeleteCandidate(null)}
        onConfirm={confirmDeleteAnnouncement}
        title="Delete Announcement"
        message={
          deleteCandidate
            ? `Are you sure you want to permanently delete "${deleteCandidate.subject}"? This action cannot be undone.`
            : ''
        }
        confirmText="Delete Announcement"
        cancelText="Cancel"
        isDestructive
      />
    </div>
  );
};

export default Announcements;
