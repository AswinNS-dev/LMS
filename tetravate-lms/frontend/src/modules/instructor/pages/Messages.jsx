import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  CheckCheck,
  ChevronUp,
  Inbox,
  MailCheck,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import {
  Badge,
  Button,
  ConfirmDialog,
  FormAlert,
  IconButton,
  Input,
  Select,
  Textarea,
} from '../components/shared/ui';
import { NewConversationModal } from '../components/messaging/NewConversationModal';

function formatMessageTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatThreadTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function Messages() {
  const [conversations, setConversations] = useState([]);
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState({
    totalActive: 0,
    totalArchived: 0,
    totalUnreadMessages: 0,
    unreadConversations: 0,
  });
  const [listPagination, setListPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [courseFilter, setCourseFilter] = useState('');
  const [sortFilter, setSortFilter] = useState('recent');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [listPage, setListPage] = useState(1);

  const [selectedId, setSelectedId] = useState(null);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgPagination, setMsgPagination] = useState({ page: 1, totalPages: 1, hasMore: false });
  const [threadLoading, setThreadLoading] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [threadError, setThreadError] = useState('');

  const [draftMessage, setDraftMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [composerError, setComposerError] = useState('');
  const [banner, setBanner] = useState(null);

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [confirmStatusAction, setConfirmStatusAction] = useState(null);
  const [statusActionLoading, setStatusActionLoading] = useState(false);

  const sendingLockRef = useRef(false);
  const historyEndRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setListPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadConversations = useCallback(async () => {
    setListLoading(true);
    setListError('');
    try {
      const res = await instructorApi.getConversations({
        status: statusFilter,
        courseId: courseFilter || undefined,
        search: debouncedSearch || undefined,
        unreadOnly,
        sort: sortFilter,
        page: listPage,
        limit: 20,
      });
      const data = res?.data || {};
      setConversations(data.conversations || []);
      setCourses(data.courses || []);
      setSummary(
        data.summary || {
          totalActive: 0,
          totalArchived: 0,
          totalUnreadMessages: 0,
          unreadConversations: 0,
        }
      );
      setListPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setListError(err.message || 'Failed to load conversations.');
    } finally {
      setListLoading(false);
    }
  }, [statusFilter, courseFilter, debouncedSearch, unreadOnly, sortFilter, listPage]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const openConversation = useCallback(
    async (conversationId, { autoMarkRead = true } = {}) => {
      if (!conversationId) return;
      setSelectedId(conversationId);
      setThreadLoading(true);
      setThreadError('');
      setComposerError('');
      try {
        const res = await instructorApi.getConversationById(conversationId, { page: 1, limit: 30 });
        const data = res?.data || {};
        const conv = data.conversation || null;
        setActiveConversation(conv);
        setMessages(data.messages || []);
        setMsgPagination(data.pagination || { page: 1, totalPages: 1, hasMore: false });

        if (autoMarkRead && conv && conv.unreadCount > 0) {
          await instructorApi.markConversationRead(conversationId);
          setActiveConversation((prev) => (prev ? { ...prev, unreadCount: 0 } : prev));
          setConversations((prev) =>
            prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
          );
          setSummary((prev) => ({
            ...prev,
            totalUnreadMessages: Math.max(0, prev.totalUnreadMessages - conv.unreadCount),
            unreadConversations: Math.max(0, prev.unreadConversations - 1),
          }));
        }
      } catch (err) {
        setThreadError(err.message || 'Failed to load conversation history.');
      } finally {
        setThreadLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!threadLoading && messages.length > 0 && msgPagination.page === 1) {
      historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, threadLoading, msgPagination.page]);

  const handleLoadOlder = async () => {
    if (!selectedId || loadingOlder || !msgPagination.hasMore) return;
    setLoadingOlder(true);
    try {
      const nextPage = msgPagination.page + 1;
      const res = await instructorApi.getConversationById(selectedId, {
        page: nextPage,
        limit: 30,
      });
      const data = res?.data || {};
      const older = data.messages || [];
      setMessages((prev) => [...older, ...prev]);
      setMsgPagination(data.pagination || { page: nextPage, totalPages: 1, hasMore: false });
    } catch (err) {
      setThreadError(err.message || 'Failed to load older messages.');
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!selectedId || sendingLockRef.current || sending) return;
    setComposerError('');

    const trimmed = draftMessage.trim();
    if (!trimmed) {
      setComposerError('Message cannot be empty or whitespace only.');
      return;
    }
    if (trimmed.length > 5000) {
      setComposerError('Message must be 5000 characters or fewer.');
      return;
    }

    sendingLockRef.current = true;
    setSending(true);
    try {
      const res = await instructorApi.sendConversationMessage(selectedId, trimmed);
      const createdMsg = res?.data?.message;
      if (createdMsg) {
        setMessages((prev) => [...prev, createdMsg]);
      }
      setDraftMessage('');
      await loadConversations();
    } catch (err) {
      setComposerError(err.message || 'Failed to send message.');
    } finally {
      sendingLockRef.current = false;
      setSending(false);
    }
  };

  const handleMarkReadManual = async () => {
    if (!selectedId) return;
    try {
      await instructorApi.markConversationRead(selectedId);
      setActiveConversation((prev) => (prev ? { ...prev, unreadCount: 0 } : prev));
      await loadConversations();
      setBanner({ variant: 'success', message: 'Conversation marked as read.' });
    } catch (err) {
      setBanner({ variant: 'error', message: err.message || 'Failed to update read state.' });
    }
  };

  const handleConfirmArchiveOrRestore = async () => {
    if (!confirmStatusAction || !selectedId) return;
    setStatusActionLoading(true);
    try {
      if (confirmStatusAction === 'archive') {
        await instructorApi.archiveConversation(selectedId);
        setBanner({ variant: 'success', message: 'Conversation archived.' });
      } else {
        await instructorApi.restoreConversation(selectedId);
        setBanner({ variant: 'success', message: 'Conversation restored to Active.' });
      }
      setConfirmStatusAction(null);
      await Promise.all([loadConversations(), openConversation(selectedId, { autoMarkRead: false })]);
    } catch (err) {
      setBanner({ variant: 'error', message: err.message || 'Action failed.' });
      setConfirmStatusAction(null);
    } finally {
      setStatusActionLoading(false);
    }
  };

  const otherParticipant = activeConversation?.participants?.find(
    (p) => p.role !== 'INSTRUCTOR'
  ) || activeConversation?.participants?.[0];

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Messages</h1>
          <p className="inst-asg-subheading">
            Direct communication with learners enrolled in your courses.{' '}
            {summary.totalUnreadMessages > 0 && (
              <strong>({summary.totalUnreadMessages} unread)</strong>
            )}
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button variant="primary" onClick={() => setNewModalOpen(true)}>
            <Plus size={16} /> New Message
          </Button>
        </div>
      </div>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>
            <span>{banner.message}</span>
            <IconButton
              aria-label="Dismiss notification"
              size="sm"
              onClick={() => setBanner(null)}
            >
              <X size={14} />
            </IconButton>
          </FormAlert>
        </div>
      )}

      <div className={`inst-msg-workspace ${selectedId ? 'has-selection' : ''}`}>
        <aside className="inst-msg-sidebar" aria-label="Conversation list">
          <div className="inst-msg-sidebar-controls">
            <div className="inst-search-wrap">
              <Search size={15} className="inst-search-icon" />
              <Input
                className="inst-search-input"
                placeholder="Search learner, course, or message..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search conversations"
              />
            </div>

            <div className="inst-msg-filter-row">
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setListPage(1);
                }}
                aria-label="Filter conversations by status"
              >
                <option value="ACTIVE">Active ({summary.totalActive})</option>
                <option value="ARCHIVED">Archived ({summary.totalArchived})</option>
                <option value="ALL">All Conversations</option>
              </Select>

              <Select
                value={sortFilter}
                onChange={(e) => {
                  setSortFilter(e.target.value);
                  setListPage(1);
                }}
                aria-label="Sort conversations"
              >
                <option value="recent">Most Recent</option>
                <option value="unread">Unread First</option>
                <option value="oldest">Oldest Activity</option>
              </Select>
            </div>

            <div className="inst-msg-filter-row">
              <Select
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value);
                  setListPage(1);
                }}
                aria-label="Filter conversations by course"
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>

              <Button
                size="sm"
                variant={unreadOnly ? 'primary' : 'outline'}
                onClick={() => {
                  setUnreadOnly((v) => !v);
                  setListPage(1);
                }}
              >
                Unread Only
              </Button>
            </div>
          </div>

          <div className="inst-msg-thread-list">
            {listLoading ? (
              <div style={{ padding: 14, display: 'grid', gap: 10 }}>
                {[1, 2, 3].map((n) => (
                  <div key={n} className="inst-skeleton" style={{ height: 64, borderRadius: 8 }} />
                ))}
              </div>
            ) : listError ? (
              <div style={{ padding: 14 }}>
                <FormAlert variant="error">
                  <span>{listError}</span>
                </FormAlert>
                <Button
                  size="sm"
                  variant="secondary"
                  style={{ marginTop: 10 }}
                  onClick={loadConversations}
                >
                  <RefreshCw size={14} /> Retry
                </Button>
              </div>
            ) : conversations.length === 0 ? (
              <div className="inst-msg-empty-pane">
                <Inbox size={26} />
                <strong style={{ color: 'var(--color-text-primary)' }}>No conversations</strong>
                <span style={{ fontSize: 13 }}>
                  {debouncedSearch || courseFilter || unreadOnly
                    ? 'No conversations match your current filters.'
                    : 'Start a conversation with an enrolled learner.'}
                </span>
              </div>
            ) : (
              conversations.map((conv) => {
                const peer = conv.participants?.[0];
                const isSelected = conv.id === selectedId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    className={`inst-msg-thread-item ${isSelected ? 'active' : ''}`}
                    onClick={() => openConversation(conv.id)}
                  >
                    <div className="inst-msg-thread-top">
                      <span className="inst-msg-thread-name">
                        {peer?.name || conv.subject || 'Learner'}
                      </span>
                      <span className="inst-msg-thread-time">
                        {formatThreadTime(conv.lastMessageAt)}
                      </span>
                    </div>

                    <div className="inst-msg-thread-meta">
                      <span className="inst-asg-course-pill" style={{ maxWidth: 210 }}>
                        {conv.courseTitle || 'Course'}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="inst-msg-unread-pill">{conv.unreadCount}</span>
                      )}
                    </div>

                    <div className="inst-msg-thread-preview">
                      {conv.latestMessage?.content || conv.subject || 'No messages yet'}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {listPagination.totalPages > 1 && (
            <div className="inst-msg-sidebar-footer">
              <Button
                size="sm"
                variant="outline"
                disabled={listPagination.page <= 1}
                onClick={() => setListPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Button>
              <span>
                Page {listPagination.page} of {listPagination.totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={listPagination.page >= listPagination.totalPages}
                onClick={() => setListPage((p) => Math.min(listPagination.totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </aside>

        <section className="inst-msg-main" aria-label="Conversation detail">
          {!selectedId ? (
            <div className="inst-msg-empty-pane">
              <MessageSquare size={32} />
              <strong style={{ color: 'var(--color-text-primary)', fontSize: 16 }}>
                Select a conversation
              </strong>
              <span style={{ fontSize: 13.5, maxWidth: 340 }}>
                Choose a learner conversation from the list or start a new message thread.
              </span>
              <Button variant="primary" onClick={() => setNewModalOpen(true)} style={{ marginTop: 8 }}>
                <Plus size={15} /> New Message
              </Button>
            </div>
          ) : threadLoading ? (
            <div style={{ padding: 20, display: 'grid', gap: 12 }}>
              <div className="inst-skeleton" style={{ height: 56, borderRadius: 10 }} />
              <div className="inst-skeleton" style={{ height: 260, borderRadius: 10 }} />
            </div>
          ) : threadError || !activeConversation ? (
            <div className="inst-msg-empty-pane">
              <FormAlert variant="error">
                <span>{threadError || 'Conversation could not be loaded.'}</span>
              </FormAlert>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <Button variant="outline" onClick={() => setSelectedId(null)}>
                  <ArrowLeft size={14} /> Back
                </Button>
                <Button variant="secondary" onClick={() => openConversation(selectedId)}>
                  <RefreshCw size={14} /> Retry
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="inst-msg-header">
                <div className="inst-msg-header-info">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="inst-msg-mobile-back"
                    onClick={() => setSelectedId(null)}
                    aria-label="Back to conversation list"
                  >
                    <ArrowLeft size={16} />
                  </Button>
                  <div>
                    <div className="inst-msg-header-title">
                      {otherParticipant?.name || 'Learner Conversation'}
                    </div>
                    <div className="inst-msg-header-sub">
                      {otherParticipant?.email && <span>{otherParticipant.email}</span>}
                      {activeConversation.courseTitle && (
                        <span className="inst-asg-course-pill">
                          {activeConversation.courseTitle}
                        </span>
                      )}
                      <Badge
                        variant={
                          activeConversation.status === 'ARCHIVED' ? 'neutral' : 'success'
                        }
                      >
                        {activeConversation.status}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="inst-msg-header-actions">
                  {activeConversation.unreadCount > 0 && (
                    <Button size="sm" variant="outline" onClick={handleMarkReadManual}>
                      <MailCheck size={14} /> Mark Read
                    </Button>
                  )}
                  {activeConversation.status === 'ACTIVE' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmStatusAction('archive')}
                    >
                      <Archive size={14} /> Archive
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmStatusAction('restore')}
                    >
                      <RotateCcw size={14} /> Restore
                    </Button>
                  )}
                </div>
              </div>

              <div className="inst-msg-history">
                {msgPagination.hasMore && (
                  <div style={{ textAlign: 'center' }}>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={loadingOlder}
                      onClick={handleLoadOlder}
                    >
                      <ChevronUp size={14} /> Load Older Messages
                    </Button>
                  </div>
                )}

                {messages.length === 0 ? (
                  <div className="inst-msg-empty-pane">
                    <span>No messages in this conversation yet.</span>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderRole === 'INSTRUCTOR';
                    return (
                      <div
                        key={msg.id}
                        className={`inst-msg-bubble-row ${isMine ? 'mine' : 'theirs'}`}
                      >
                        <div className="inst-msg-bubble">{msg.content}</div>
                        <div className="inst-msg-bubble-meta">
                          <span>{isMine ? 'You' : msg.senderName}</span>
                          <span>•</span>
                          <span>{formatMessageTime(msg.createdAt)}</span>
                          {isMine && <CheckCheck size={12} />}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={historyEndRef} />
              </div>

              <form className="inst-msg-composer" onSubmit={handleSendMessage}>
                {composerError && (
                  <FormAlert variant="error">
                    <span>{composerError}</span>
                  </FormAlert>
                )}
                {activeConversation.status === 'ARCHIVED' ? (
                  <FormAlert variant="info">
                    <span>
                      This conversation is archived. Restore it to Active to send new messages.
                    </span>
                  </FormAlert>
                ) : (
                  <>
                    <div className="inst-msg-composer-row">
                      <Textarea
                        rows={2}
                        value={draftMessage}
                        onChange={(e) => {
                          setDraftMessage(e.target.value);
                          if (composerError) setComposerError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        placeholder="Write a reply... (Press Enter to send, Shift+Enter for new line)"
                        maxLength={5000}
                        disabled={sending}
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        loading={sending}
                        disabled={!draftMessage.trim()}
                      >
                        <Send size={15} /> Send
                      </Button>
                    </div>
                    <div className="inst-msg-composer-footer">
                      <span>{draftMessage.length} / 5000 characters</span>
                      <span>Scoped to enrolled course learner</span>
                    </div>
                  </>
                )}
              </form>
            </>
          )}
        </section>
      </div>

      {newModalOpen && (
        <NewConversationModal
          onClose={() => setNewModalOpen(false)}
          onCreated={async (createdConv) => {
            setNewModalOpen(false);
            setStatusFilter('ACTIVE');
            await loadConversations();
            if (createdConv?.id) {
              await openConversation(createdConv.id, { autoMarkRead: false });
            }
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmStatusAction)}
        title={
          confirmStatusAction === 'archive' ? 'Archive Conversation' : 'Restore Conversation'
        }
        message={
          confirmStatusAction === 'archive'
            ? 'Archive this conversation? You will not be able to send new messages until it is restored.'
            : 'Restore this conversation back to Active?'
        }
        confirmLabel={confirmStatusAction === 'archive' ? 'Archive' : 'Restore'}
        variant={confirmStatusAction === 'archive' ? 'destructive' : 'primary'}
        loading={statusActionLoading}
        onConfirm={handleConfirmArchiveOrRestore}
        onCancel={() => !statusActionLoading && setConfirmStatusAction(null)}
      />
    </div>
  );
}
