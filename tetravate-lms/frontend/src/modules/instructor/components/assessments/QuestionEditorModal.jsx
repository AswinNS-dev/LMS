import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Button,
  FormAlert,
  FormField,
  IconButton,
  Input,
  Modal,
  Select,
  Textarea,
} from '../shared/ui';

const DEFAULT_OPTIONS = [
  { id: 'opt-1', text: '' },
  { id: 'opt-2', text: '' },
];

export function QuestionEditorModal({
  courses = [],
  showCourseSelect = false,
  initialData = null,
  onClose,
  onSave,
}) {
  const isEdit = Boolean(initialData?.id);
  const initialType = initialData?.questionType || 'MULTIPLE_CHOICE';

  const [courseId, setCourseId] = useState(initialData?.courseId || courses[0]?.id || '');
  const [topic, setTopic] = useState(initialData?.topic || '');
  const [questionType, setQuestionType] = useState(initialType);
  const [questionText, setQuestionText] = useState(initialData?.questionText || '');
  const [marks, setMarks] = useState(initialData?.marks ?? 5);
  const [options, setOptions] = useState(
    initialData?.options?.length ? initialData.options : DEFAULT_OPTIONS
  );
  const [correctAnswers, setCorrectAnswers] = useState(
    initialData?.correctAnswers?.length
      ? initialData.correctAnswers
      : initialType === 'TRUE_FALSE'
      ? ['TRUE']
      : initialType === 'DESCRIPTIVE'
      ? []
      : ['opt-1']
  );
  const [expectedAnswer, setExpectedAnswer] = useState(initialData?.expectedAnswer || '');
  const [explanation, setExplanation] = useState(initialData?.explanation || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleTypeChange = (nextType) => {
    setError('');
    setQuestionType(nextType);

    if (nextType === 'TRUE_FALSE') {
      setCorrectAnswers(['TRUE']);
      return;
    }

    if (nextType === 'DESCRIPTIVE') {
      setCorrectAnswers([]);
      return;
    }

    const activeOptions = options.length >= 2 ? options : DEFAULT_OPTIONS;
    if (options.length < 2) {
      setOptions(activeOptions);
    }
    const validIds = new Set(activeOptions.map((o) => o.id));

    if (nextType === 'MULTIPLE_CHOICE') {
      const kept = correctAnswers.find((id) => validIds.has(id));
      setCorrectAnswers([kept || activeOptions[0].id]);
    } else if (nextType === 'MULTIPLE_SELECT') {
      const kept = correctAnswers.filter((id) => validIds.has(id));
      setCorrectAnswers(kept.length > 0 ? kept : [activeOptions[0].id]);
    }
  };

  const toggleCorrect = (optId) => {
    if (questionType === 'MULTIPLE_CHOICE') {
      setCorrectAnswers([optId]);
    } else {
      setCorrectAnswers((prev) =>
        prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
      );
    }
  };

  const addOption = () => {
    setOptions((prev) => [...prev, { id: `opt-${Date.now()}-${prev.length + 1}`, text: '' }]);
  };

  const removeOption = (optId) => {
    setOptions((prev) => prev.filter((o) => o.id !== optId));
    setCorrectAnswers((prev) => prev.filter((id) => id !== optId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (showCourseSelect && !isEdit && !courseId) {
      setError('Please select a course for this bank question.');
      return;
    }

    const trimmedQuestion = questionText.trim();
    if (!trimmedQuestion) {
      setError('Question text cannot be blank.');
      return;
    }

    const numericMarks = Number(marks);
    if (!Number.isFinite(numericMarks) || numericMarks <= 0) {
      setError('Question marks must be a positive number.');
      return;
    }

    let cleanedOptions = [];
    let cleanedCorrect = [];

    if (questionType === 'MULTIPLE_CHOICE' || questionType === 'MULTIPLE_SELECT') {
      if (options.length < 2) {
        setError('Objective questions require at least 2 options.');
        return;
      }
      cleanedOptions = options.map((o) => ({ ...o, text: String(o.text || '').trim() }));
      if (cleanedOptions.some((o) => !o.text)) {
        setError('Every answer option must contain non-empty text.');
        return;
      }
      const validIds = new Set(cleanedOptions.map((o) => o.id));
      cleanedCorrect = correctAnswers.filter((id) => validIds.has(id));
      if (questionType === 'MULTIPLE_CHOICE' && cleanedCorrect.length !== 1) {
        setError('Select exactly 1 correct option.');
        return;
      }
      if (questionType === 'MULTIPLE_SELECT' && cleanedCorrect.length === 0) {
        setError('Select at least 1 correct option.');
        return;
      }
    } else if (questionType === 'TRUE_FALSE') {
      cleanedCorrect = correctAnswers[0] === 'FALSE' ? ['FALSE'] : ['TRUE'];
    }

    setSubmitting(true);
    try {
      const res = await onSave({
        ...(showCourseSelect && !isEdit ? { courseId } : {}),
        topic: topic.trim(),
        questionType,
        questionText: trimmedQuestion,
        marks: numericMarks,
        options: cleanedOptions,
        correctAnswers: cleanedCorrect,
        expectedAnswer: questionType === 'DESCRIPTIVE' ? expectedAnswer.trim() : '',
        explanation: explanation.trim(),
      });

      if (!res?.success) {
        setError(res?.message || 'Failed to save question.');
        return;
      }
      onClose();
    } catch {
      setError('Unexpected error while saving question.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit Question' : 'Add Question'}
      onClose={submitting ? undefined : onClose}
      closeOnBackdrop={!submitting}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="inst-question-form" variant="primary" loading={submitting}>
            {submitting ? 'Saving...' : 'Save Question'}
          </Button>
        </>
      }
    >
      {error && (
        <div style={{ marginBottom: '1rem' }}>
          <FormAlert variant="error">{error}</FormAlert>
        </div>
      )}

      <form id="inst-question-form" onSubmit={handleSubmit} className="inst-asg-form">
        {showCourseSelect && !isEdit && (
          <FormField label="Course" required>
            <Select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              disabled={submitting}
              required
            >
              <option value="">-- Select course --</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </FormField>
        )}

        <div className="inst-modal-grid-3">
          <FormField label="Question Type" required>
            <Select
              value={questionType}
              onChange={(e) => handleTypeChange(e.target.value)}
              disabled={submitting}
            >
              <option value="MULTIPLE_CHOICE">Multiple Choice</option>
              <option value="MULTIPLE_SELECT">Multiple Select</option>
              <option value="TRUE_FALSE">True / False</option>
              <option value="DESCRIPTIVE">Descriptive (Manual Grading)</option>
            </Select>
          </FormField>
          <FormField label="Marks" required>
            <Input
              type="number"
              min="0.5"
              step="0.5"
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
              disabled={submitting}
              required
            />
          </FormField>
          {showCourseSelect && (
            <FormField label="Topic">
              <Input
                type="text"
                placeholder="e.g. SQL Joins"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={submitting}
              />
            </FormField>
          )}
        </div>

        <FormField label="Question Text" required>
          <Textarea
            rows={3}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            disabled={submitting}
            required
          />
        </FormField>

        {(questionType === 'MULTIPLE_CHOICE' || questionType === 'MULTIPLE_SELECT') && (
          <div className="inst-field">
            <span className="inst-label">
              Answer Options (select {questionType === 'MULTIPLE_CHOICE' ? '1 correct' : '1+ correct'})
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {options.map((opt, idx) => (
                <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type={questionType === 'MULTIPLE_CHOICE' ? 'radio' : 'checkbox'}
                    name="correctOpt"
                    checked={correctAnswers.includes(opt.id)}
                    onChange={() => toggleCorrect(opt.id)}
                    disabled={submitting}
                    aria-label={`Mark option ${idx + 1} correct`}
                  />
                  <Input
                    type="text"
                    placeholder={`Option ${idx + 1}`}
                    value={opt.text}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((o) => (o.id === opt.id ? { ...o, text: e.target.value } : o))
                      )
                    }
                    disabled={submitting}
                    required
                  />
                  {options.length > 2 && (
                    <IconButton
                      className="danger"
                      onClick={() => removeOption(opt.id)}
                      disabled={submitting}
                      aria-label={`Remove option ${idx + 1}`}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  )}
                </div>
              ))}
              <div>
                <Button variant="secondary" size="sm" onClick={addOption} disabled={submitting}>
                  <Plus size={13} /> Add Option
                </Button>
              </div>
            </div>
          </div>
        )}

        {questionType === 'TRUE_FALSE' && (
          <FormField label="Correct Answer" required>
            <Select
              value={correctAnswers[0] || 'TRUE'}
              onChange={(e) => setCorrectAnswers([e.target.value])}
              disabled={submitting}
            >
              <option value="TRUE">True</option>
              <option value="FALSE">False</option>
            </Select>
          </FormField>
        )}

        {questionType === 'DESCRIPTIVE' && (
          <FormField label="Expected Answer / Evaluation Guidance">
            <Textarea
              rows={2}
              value={expectedAnswer}
              onChange={(e) => setExpectedAnswer(e.target.value)}
              disabled={submitting}
            />
          </FormField>
        )}

        <FormField label="Explanation" hint="Optional">
          <Textarea
            rows={2}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            disabled={submitting}
          />
        </FormField>
      </form>
    </Modal>
  );
}
