import React, { useEffect, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { Button, FormAlert, FormField, Input, Modal, Select, Textarea } from '../shared/ui';
import { instructorApi } from '../../services/instructorApi';

export function NewConversationModal({ onClose, onCreated }) {
  const [recipients, setRecipients] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loadingRecipients, setLoadingRecipients] = useState(true);

  const [courseId, setCourseId] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [subject, setSubject] = useState('');
  const [initialMessage, setInitialMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingRecipients(true);
      setError('');
      try {
        const res = await instructorApi.getMessageRecipients();
        if (!active) return;
        const recs = res?.data?.recipients || [];
        const crs = res?.data?.courses || [];
        setRecipients(recs);
        setCourses(crs);
        if (crs.length > 0) {
          const firstCourseId = recs[0]?.courseId || crs[0].id;
          setCourseId(firstCourseId);
          const firstLearner = recs.find((r) => r.courseId === firstCourseId);
          if (firstLearner) setRecipientId(firstLearner.learnerId);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load enrolled learners.');
      } finally {
        if (active) setLoadingRecipients(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredLearners = useMemo(
    () => recipients.filter((r) => !courseId || r.courseId === courseId),
    [recipients, courseId]
  );

  const handleCourseChange = (nextCourseId) => {
    setCourseId(nextCourseId);
    const matching = recipients.filter((r) => r.courseId === nextCourseId);
    setRecipientId(matching[0]?.learnerId || '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!courseId) {
      setError('Please select a course.');
      return;
    }
    if (!recipientId) {
      setError('Please select an enrolled learner.');
      return;
    }
    const trimmedMsg = initialMessage.trim();
    if (!trimmedMsg) {
      setError('Message cannot be empty or whitespace only.');
      return;
    }
    if (trimmedMsg.length > 5000) {
      setError('Message must be 5000 characters or fewer.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await instructorApi.initiateConversation({
        courseId,
        recipientId,
        subject: subject.trim() || undefined,
        initialMessage: trimmedMsg,
      });
      await onCreated(res?.data?.conversation);
    } catch (err) {
      setError(err.message || 'Failed to start conversation.');
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !submitting && onClose()}
      title="New Message"
      description="Start a direct conversation with a learner actively enrolled in one of your courses."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="new-conversation-form"
            loading={submitting}
            disabled={loadingRecipients || filteredLearners.length === 0}
          >
            <Send size={15} /> Send Message
          </Button>
        </>
      }
    >
      <form id="new-conversation-form" onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        {error && (
          <FormAlert variant="error">
            <span>{error}</span>
          </FormAlert>
        )}

        <FormField label="Course" required>
          <Select
            value={courseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            disabled={loadingRecipients || submitting}
          >
            <option value="">Select a course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          label="Learner"
          required
          hint={
            !loadingRecipients && filteredLearners.length === 0
              ? 'No actively enrolled learners found for the selected course.'
              : undefined
          }
        >
          <Select
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            disabled={loadingRecipients || submitting || filteredLearners.length === 0}
          >
            <option value="">Select a learner</option>
            {filteredLearners.map((r) => (
              <option key={`${r.courseId}-${r.learnerId}`} value={r.learnerId}>
                {r.learnerName} ({r.learnerEmail})
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Subject" hint="Optional topic for this conversation">
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Assignment 2 feedback or office hours"
            maxLength={255}
            disabled={submitting}
          />
        </FormField>

        <FormField label="Message" required>
          <Textarea
            rows={4}
            value={initialMessage}
            onChange={(e) => setInitialMessage(e.target.value)}
            placeholder="Write your message to the learner..."
            maxLength={5000}
            disabled={submitting}
          />
        </FormField>
      </form>
    </Modal>
  );
}
