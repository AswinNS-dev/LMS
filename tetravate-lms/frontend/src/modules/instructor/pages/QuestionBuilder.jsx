import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Database,
  Edit3,
  ListPlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuestionEditorModal } from '../components/assessments/QuestionEditorModal';
import { QUESTION_TYPE_LABELS } from '../components/assessments/assessmentUtils';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  FormAlert,
  IconButton,
  Modal,
  Tooltip,
} from '../components/shared/ui';

export function QuestionBuilder() {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQ, setEditingQ] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [bankOpen, setBankOpen] = useState(false);
  const [bankQuestions, setBankQuestions] = useState([]);
  const [selectedBankIds, setSelectedBankIds] = useState([]);
  const [attaching, setAttaching] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getQuizQuestions(quizId);
      if (!res.success || !res.data) {
        setError(res.message || 'Failed to load quiz questions.');
        setLoading(false);
        return;
      }
      setQuiz(res.data.quiz);
      setQuestions(res.data.questions || []);
    } catch {
      setError('Unable to load quiz questions right now.');
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveQuestion = async (payload) => {
    const res = editingQ
      ? await instructorApi.updateQuizQuestion(editingQ.id, payload)
      : await instructorApi.addQuizQuestion(quizId, payload);
    if (res.success) {
      setBanner({
        variant: 'success',
        message: editingQ ? 'Question updated cleanly.' : 'Question added and total marks updated.',
      });
      await loadData();
    }
    return res;
  };

  const executeDeleteQuestion = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      const res = await instructorApi.deleteQuizQuestion(deleteTarget.id);
      if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Cannot delete question.' });
      } else {
        setBanner({ variant: 'success', message: 'Question removed and quiz marks recalculated.' });
        await loadData();
      }
    } catch {
      setBanner({ variant: 'error', message: 'Failed to delete question.' });
    } finally {
      setActionLoading(false);
      setDeleteTarget(null);
    }
  };

  const handleReorder = async (qId, dir) => {
    setBanner(null);
    setActionLoading(true);
    try {
      const res = await instructorApi.reorderQuizQuestion(qId, dir);
      if (res.success && res.data?.questions) {
        setQuestions(res.data.questions);
      } else if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Failed to reorder question.' });
      }
    } catch {
      setBanner({ variant: 'error', message: 'Failed to reorder question.' });
    } finally {
      setActionLoading(false);
    }
  };

  const openBankPicker = async () => {
    if (!quiz) return;
    setBanner(null);
    const res = await instructorApi.getQuestionBank({ courseId: quiz.courseId });
    if (res.success && res.data?.questions) {
      setBankQuestions(res.data.questions);
      setSelectedBankIds([]);
      setBankOpen(true);
    } else {
      setBanner({ variant: 'error', message: res.message || 'Unable to load question bank.' });
    }
  };

  const handleAttachBank = async () => {
    setAttaching(true);
    try {
      const res = await instructorApi.attachQuestionsFromBank(quizId, selectedBankIds);
      if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Failed to attach questions.' });
        return;
      }
      setBankOpen(false);
      setBanner({
        variant: 'success',
        message: `Attached ${selectedBankIds.length} question(s) from the bank.`,
      });
      await loadData();
    } finally {
      setAttaching(false);
    }
  };

  if (loading) {
    return (
      <div className="inst-page">
        <Card className="inst-skeleton" style={{ height: '240px' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="inst-page">
        <Link to={`/instructor/assessments/${quizId}`} className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quiz
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: '1rem' }}>
          <FormAlert variant="error">{error}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadData}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="inst-page">
      <div>
        <Link to={`/instructor/assessments/${quizId}`} className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quiz Overview
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">
            {quiz ? `${quiz.title} — Question Builder` : 'Question Builder'}
          </h1>
          {quiz && (
            <p className="inst-asg-subheading">
              {questions.length} question{questions.length !== 1 ? 's' : ''} · Calculated Total Marks:{' '}
              <strong>{quiz.totalMarks}</strong>
            </p>
          )}
        </div>

        <div className="inst-page-header-actions">
          <Button variant="secondary" onClick={openBankPicker} disabled={actionLoading}>
            <Database size={15} />
            Add from Question Bank
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setEditingQ(null);
              setEditorOpen(true);
            }}
            disabled={actionLoading}
          >
            <Plus size={15} />
            Add Question
          </Button>
        </div>
      </div>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>{banner.message}</FormAlert>
          <IconButton aria-label="Dismiss alert" onClick={() => setBanner(null)}>
            <X size={14} />
          </IconButton>
        </div>
      )}

      {questions.length === 0 ? (
        <Card className="inst-empty-state">
          <ListPlus size={32} className="inst-empty-icon" />
          <h3>No questions added yet</h3>
          <p className="inst-text-muted">
            Author questions directly or import snapshots from your course Question Bank.
          </p>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={openBankPicker}>
              <Database size={15} />
              Import from Bank
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setEditingQ(null);
                setEditorOpen(true);
              }}
            >
              <Plus size={15} />
              Add Question
            </Button>
          </div>
        </Card>
      ) : (
        <div className="inst-quiz-q-list">
          {questions.map((q, idx) => (
            <Card key={q.id} className="inst-quiz-q-card">
              <div className="inst-quiz-q-top">
                <div className="inst-quiz-q-badges">
                  <Badge variant="neutral">Q{idx + 1}</Badge>
                  <Badge variant="info">{QUESTION_TYPE_LABELS[q.questionType] || q.questionType}</Badge>
                  <Badge variant="success">{q.marks} marks</Badge>
                </div>

                <div className="inst-asg-card-actions">
                  <Tooltip content="Move Up" placement="bottom">
                    <IconButton
                      aria-label={`Move question ${idx + 1} up`}
                      onClick={() => handleReorder(q.id, 'up')}
                      disabled={idx === 0 || actionLoading}
                    >
                      <ArrowUp size={14} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip content="Move Down" placement="bottom">
                    <IconButton
                      aria-label={`Move question ${idx + 1} down`}
                      onClick={() => handleReorder(q.id, 'down')}
                      disabled={idx === questions.length - 1 || actionLoading}
                    >
                      <ArrowDown size={14} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip content="Edit Question" placement="bottom">
                    <IconButton
                      aria-label={`Edit question ${idx + 1}`}
                      onClick={() => {
                        setEditingQ(q);
                        setEditorOpen(true);
                      }}
                      disabled={actionLoading}
                    >
                      <Edit3 size={14} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip content="Delete Question" placement="bottom">
                    <IconButton
                      aria-label={`Delete question ${idx + 1}`}
                      className="danger"
                      onClick={() => setDeleteTarget(q)}
                      disabled={actionLoading}
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </Tooltip>
                </div>
              </div>

              <div className="inst-quiz-q-text">{q.questionText}</div>

              {(q.questionType === 'MULTIPLE_CHOICE' || q.questionType === 'MULTIPLE_SELECT') &&
                Array.isArray(q.options) &&
                q.options.length > 0 && (
                  <div className="inst-quiz-opt-preview">
                    {q.options.map((opt) => {
                      const isCorrect = Array.isArray(q.correctAnswers) && q.correctAnswers.includes(opt.id);
                      return (
                        <div
                          key={opt.id}
                          className={`inst-quiz-opt-pill ${isCorrect ? 'is-correct' : ''}`}
                        >
                          {isCorrect && <CheckCircle2 size={13} />}
                          <span>{opt.text}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

              {q.questionType === 'TRUE_FALSE' && (
                <div className="inst-quiz-opt-preview">
                  <div className="inst-quiz-opt-pill is-correct">
                    <CheckCircle2 size={13} />
                    <span>Correct Answer: {q.correctAnswers?.[0] || 'TRUE'}</span>
                  </div>
                </div>
              )}

              {q.questionType === 'DESCRIPTIVE' && q.expectedAnswer && (
                <div className="inst-asg-cell-sub">
                  <strong>Rubric Hint:</strong> {q.expectedAnswer}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {editorOpen && (
        <QuestionEditorModal
          initialData={editingQ}
          onClose={() => setEditorOpen(false)}
          onSave={handleSaveQuestion}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          open
          title="Delete Question"
          message="Remove this question from the quiz?"
          details="Total quiz marks will be recalculated automatically. Questions with recorded learner responses cannot be deleted."
          confirmLabel="Delete Question"
          variant="destructive"
          loading={actionLoading}
          onConfirm={executeDeleteQuestion}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {bankOpen && (
        <Modal
          open
          title="Import Questions from Course Bank"
          size="md"
          onClose={attaching ? undefined : () => setBankOpen(false)}
          closeOnBackdrop={!attaching}
          footer={
            <>
              <Button variant="secondary" onClick={() => setBankOpen(false)} disabled={attaching}>
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={selectedBankIds.length === 0 || attaching}
                loading={attaching}
                onClick={handleAttachBank}
              >
                Attach Selected ({selectedBankIds.length})
              </Button>
            </>
          }
        >
          {bankQuestions.length === 0 ? (
            <p className="inst-text-muted">
              No bank questions exist for this course yet. Create reusable questions in Question Bank first.
            </p>
          ) : (
            <div className="inst-quiz-bank-picker">
              {bankQuestions.map((bq) => {
                const checked = selectedBankIds.includes(bq.id);
                return (
                  <label key={bq.id} className={`inst-quiz-bank-option ${checked ? 'is-selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={attaching}
                      onChange={() =>
                        setSelectedBankIds((prev) =>
                          prev.includes(bq.id) ? prev.filter((id) => id !== bq.id) : [...prev, bq.id]
                        )
                      }
                    />
                    <div style={{ minWidth: 0 }}>
                      <div className="inst-asg-cell-primary">{bq.questionText}</div>
                      <div className="inst-asg-cell-sub">
                        {QUESTION_TYPE_LABELS[bq.questionType] || bq.questionType} · {bq.marks} marks
                        {bq.topic ? ` · #${bq.topic}` : ''}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
