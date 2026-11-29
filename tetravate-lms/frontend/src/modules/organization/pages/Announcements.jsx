import React, { useState, useMemo } from 'react';
import { AnnouncementForm } from '../components/announcements/AnnouncementForm';
import { AnnouncementPreviewModal } from '../components/announcements/AnnouncementPreviewModal';
import { AnnouncementDetailModal } from '../components/announcements/AnnouncementDetailModal';
import { AnnouncementHistoryList } from '../components/announcements/AnnouncementHistoryList';
import { StatCard } from '../components/common/StatCard';
import { Bell, CheckCircle, Clock, FileText } from 'lucide-react';

export const Announcements = ({ data }) => {
  const [previewData, setPreviewData] = useState(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const announcements = data.announcements || [];

  const handleConfirmBroadcast = () => {
    if (previewData) {
      data.broadcastAnnouncement({
        ...previewData,
        status: previewData.publishOption === 'draft' ? 'Draft' : previewData.publishOption === 'scheduled' ? 'Scheduled' : 'Published',
      });
      setPreviewData(null);
    }
  };

  const handleFormBroadcast = (formData) => {
    data.broadcastAnnouncement({
      ...formData,
      status: formData.publishOption === 'draft' ? 'Draft' : formData.publishOption === 'scheduled' ? 'Scheduled' : 'Published',
    });
  };

  // Dynamic counts for KPI cards
  const totalCount = announcements.length;
  const publishedCount = announcements.filter(a => (a.status || 'Published') === 'Published').length;
  const scheduledCount = announcements.filter(a => a.status === 'Scheduled').length;
  const draftsCount = announcements.filter(a => a.status === 'Draft').length;

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      const aStatus = a.status || 'Published';
      const matchSearch =
        !search.trim() ||
        a.subject.toLowerCase().includes(search.toLowerCase()) ||
        a.message.toLowerCase().includes(search.toLowerCase()) ||
        a.audience.toLowerCase().includes(search.toLowerCase()) ||
        (a.author && a.author.toLowerCase().includes(search.toLowerCase()));

      const matchStatus =
        statusFilter === 'ALL' || aStatus === statusFilter;

      const matchType =
        typeFilter === 'ALL' || a.type === typeFilter;

      return matchSearch && matchStatus && matchType;
    });
  }, [announcements, search, statusFilter, typeFilter]);

  return (
    <div className="space-y-6 text-left">
      {/* Page Heading */}
      <div>
        <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
          Announcements &amp; Communication
        </h1>
        <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
          Broadcast high-priority notices, schedule adjustments, and maintenance windows to learners and faculty.
        </p>
      </div>

      {/* 4 Interactive Announcement KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Announcements"
          value={totalCount}
          trend={statusFilter === 'ALL' ? 'Showing all notices' : 'Click to view all'}
          trendType="neutral"
          iconName="Bell"
          onClick={() => { setStatusFilter('ALL'); setTypeFilter('ALL'); }}
        />
        <StatCard
          title="Published"
          value={publishedCount}
          trend="Delivered to inboxes"
          trendType="positive"
          iconName="CheckCircle"
          onClick={() => setStatusFilter('Published')}
        />
        <StatCard
          title="Scheduled"
          value={scheduledCount}
          trend="Upcoming delivery"
          trendType="primary"
          iconName="Clock"
          onClick={() => setStatusFilter('Scheduled')}
        />
        <StatCard
          title="Drafts"
          value={draftsCount}
          trend="Pending review"
          trendType="neutral"
          iconName="FileText"
          onClick={() => setStatusFilter('Draft')}
        />
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Compose Broadcast Form (5 cols) */}
        <div className="lg:col-span-5">
          <AnnouncementForm
            onBroadcast={handleFormBroadcast}
            onPreview={setPreviewData}
          />
        </div>

        {/* Right Column: History Feed (7 cols) */}
        <div className="lg:col-span-7">
          <AnnouncementHistoryList
            announcements={filteredAnnouncements}
            onDeleteAnnouncement={data.deleteAnnouncement}
            onViewAnnouncement={setSelectedAnnouncement}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
          />
        </div>
      </div>

      {/* Preview Modal */}
      <AnnouncementPreviewModal
        isOpen={!!previewData}
        onClose={() => setPreviewData(null)}
        onConfirmSend={handleConfirmBroadcast}
        announcement={previewData}
      />

      {/* Full Detail Modal */}
      <AnnouncementDetailModal
        isOpen={!!selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
        announcement={selectedAnnouncement}
        onDelete={data.deleteAnnouncement}
      />
    </div>
  );
};

export default Announcements;
