import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { useAcademicCalendar } from '../hooks/useAcademicCalendar';
import { CalendarFilterBar } from '../components/calendar/CalendarFilterBar';
import { CalendarToolbar } from '../components/calendar/CalendarToolbar';
import { CalendarMonthView } from '../components/calendar/CalendarMonthView';
import { CalendarWeekView } from '../components/calendar/CalendarWeekView';
import { CalendarDayView } from '../components/calendar/CalendarDayView';
import { CalendarAgendaView } from '../components/calendar/CalendarAgendaView';
import { EventFormModal } from '../components/calendar/EventFormModal';
import { EventDetailModal } from '../components/calendar/EventDetailModal';

export const AcademicCalendar = ({ data }) => {
  const calendar = useAcademicCalendar(data?.showToast);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [draftDefaults, setDraftDefaults] = useState({ date: null, startTime: '09:00' });
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventToDelete, setEventToDelete] = useState(null);

  const openCreateModal = (dateIso = calendar.selectedDate, startTime = '09:00') => {
    setEditingEvent(null);
    setDraftDefaults({ date: dateIso, startTime });
    setIsFormOpen(true);
  };

  const openEditModal = (ev) => {
    setSelectedEvent(null);
    setEditingEvent(ev);
    setIsFormOpen(true);
  };

  const handleSaveEvent = (payload) => {
    if (editingEvent) {
      calendar.updateEvent(editingEvent.id, payload);
    } else {
      calendar.createEvent(payload);
    }
  };

  const handleOpenDayView = (iso) => {
    calendar.selectDate(iso);
    calendar.setViewMode('day');
  };

  return (
    <div className="space-y-5 text-left">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Academic Calendar
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
            Plan, organize and monitor academic activities and important schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal(calendar.selectedDate)}
          className="btn-primary h-9 px-4 rounded-xl text-[12.5px] flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Event</span>
        </button>
      </div>

      {/* Equal-Height KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Events"
          value={calendar.kpis.total}
          trend="Frontend schedule"
          trendType="primary"
          iconName="CalendarDays"
        />
        <StatCard
          title="Upcoming Events"
          value={calendar.kpis.upcoming}
          trend="Scheduled ahead"
          trendType="positive"
          iconName="CalendarClock"
        />
        <StatCard
          title="Ongoing Events"
          value={calendar.kpis.ongoing}
          trend="Active today"
          trendType="primary"
          iconName="PlayCircle"
        />
        <StatCard
          title="Completed Events"
          value={calendar.kpis.completed}
          trend="Concluded sessions"
          trendType="neutral"
          iconName="CheckCircle2"
        />
      </div>

      {/* Search & Filter Bar */}
      <CalendarFilterBar
        filters={calendar.filters}
        onChangeFilters={calendar.setFilters}
        onClearFilters={calendar.clearFilters}
        hasActiveFilters={calendar.hasActiveFilters}
        courses={data?.courses || []}
        batches={data?.batches || []}
      />

      {/* Interactive Calendar Workspace Card */}
      <div className="org-card overflow-hidden">
        <CalendarToolbar
          viewMode={calendar.viewMode}
          onViewChange={calendar.setViewMode}
          currentDate={calendar.currentDate}
          onPrev={() => calendar.stepPeriod(-1)}
          onNext={() => calendar.stepPeriod(1)}
          onToday={calendar.goToday}
          visibleCount={calendar.filteredEvents.length}
        />

        {calendar.viewMode === 'month' && (
          <CalendarMonthView
            currentDate={calendar.currentDate}
            selectedDate={calendar.selectedDate}
            events={calendar.filteredEvents}
            onSelectDate={calendar.selectDate}
            onSelectEvent={setSelectedEvent}
            onQuickCreateForDate={openCreateModal}
            onOpenDayView={handleOpenDayView}
          />
        )}

        {calendar.viewMode === 'week' && (
          <CalendarWeekView
            currentDate={calendar.currentDate}
            selectedDate={calendar.selectedDate}
            events={calendar.filteredEvents}
            onSelectDate={calendar.selectDate}
            onSelectEvent={setSelectedEvent}
            onQuickCreateForDate={openCreateModal}
          />
        )}

        {calendar.viewMode === 'day' && (
          <CalendarDayView
            selectedDate={calendar.selectedDate}
            events={calendar.filteredEvents}
            onSelectEvent={setSelectedEvent}
            onQuickCreateForDate={openCreateModal}
          />
        )}

        {calendar.viewMode === 'agenda' && (
          <CalendarAgendaView
            events={calendar.filteredEvents}
            onSelectEvent={setSelectedEvent}
            onResetFilters={calendar.clearFilters}
          />
        )}
      </div>

      {/* Create / Edit Modal */}
      <EventFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
        editingEvent={editingEvent}
        defaultDate={draftDefaults.date}
        defaultStartTime={draftDefaults.startTime}
        courses={data?.courses || []}
        batches={data?.batches || []}
      />

      {/* Centered Details Modal */}
      <EventDetailModal
        event={selectedEvent}
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        onEdit={openEditModal}
        onRequestDelete={(ev) => {
          setSelectedEvent(null);
          setEventToDelete(ev);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={Boolean(eventToDelete)}
        onClose={() => setEventToDelete(null)}
        onConfirm={() => {
          if (eventToDelete) calendar.deleteEvent(eventToDelete.id);
        }}
        title="Delete Calendar Event"
        message={
          eventToDelete
            ? `Are you sure you want to remove "${eventToDelete.title}" from the academic calendar?`
            : ''
        }
        confirmText="Delete Event"
        isDestructive
      />
    </div>
  );
};

export default AcademicCalendar;
