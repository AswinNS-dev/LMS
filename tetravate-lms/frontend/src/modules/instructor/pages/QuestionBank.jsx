import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Database, Edit3, Plus, Search, X } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuestionEditorModal } from '../components/assessments/QuestionEditorModal';
import { QUESTION_TYPE_LABELS, paginateItems } from '../components/assessments/assessmentUtils';
import {
  Badge,
  Button,
  Card,
  FormAlert,
  IconButton,
  Input,
  Select,
  Tooltip,
} from '../components/shared/ui';

const PAGE_SIZE = 12;

export function QuestionBank() {
  const [questions, setQuestions] = useState([]);
  const [courses, setCourses] = useState([]);

  const [courseId, setCourseId] = useState('ALL');
  const [questionType, setQuestionType] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingQ, setEditingQ] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [courseId, questionType, debouncedSearch]);

  const loadBank = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getQuestionBank({
        courseId,
        questionType,
        search: debouncedSearch,
      });
      if (!res.success || !res.data) {
        setError(res.message || 'Unable to load question bank.');
        setLoading(false);
        return;
      }
      setQuestions(res.data.questions || []);
      setCourses(res.data.courses || []);
    } catch {
      setError('Unable to load question bank right now.');
    } finally {
      setLoading(false);
    }
  }, [courseId, questionType, debouncedSearch]);

  useEffect(() => {
    loadBank();
  }, [loadBank]);

  const handleSave = async (payload) => {
    const res = editingQ
      ? await instructorApi.updateBankQuestion(editingQ.id, payload)
      : await instructorApi.createBankQuestion(payload);
    if (res.success) {
      setBanner({
        variant: 'success',
        message: editingQ ? 'Bank question updated.' : 'Question added to Question Bank.',
      });
      await loadBank();
    }
    return res;
  };

  const hasFilters = Boolean(searchInput.trim() || courseId !== 'ALL' || questionType !== 'ALL');

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCourseId('ALL');
    setQuestionType('ALL');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(questions, page, PAGE_SIZE), [questions, page]);

  return (
    <div className="inst-page">
      <div>
        <Link to="/instructor/assessments" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quizzes
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Question Bank</h1>
          <p className="inst-asg-subheading">
            Maintain reusable objective and descriptive questions across your assigned courses.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button
            variant="primary"
            onClick={() => {
              setEditingQ(null);
              setModalOpen(true);
            }}
            disabled={courses.length === 0}
          >
            <Plus size={15} />
            New Bank Question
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

      <Card compact>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search question text or topic..."
              className="inst-search-input"
              aria-label="Search question bank"
            />
          </div>

          <Select value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Filter by course">
            <option value="ALL">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>

          <Select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value)}
            aria-label="Filter by question type"
          >
            <option value="ALL">All Types</option>
            <option value="MULTIPLE_CHOICE">Multiple Choice</option>
            <option value="MULTIPLE_SELECT">Multiple Select</option>
            <option value="TRUE_FALSE">True / False</option>
            <option value="DESCRIPTIVE">Descriptive</option>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <Card className="inst-skeleton" style={{ height: '220px' }} />
      ) : error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">{error}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadBank}>
              Retry
            </Button>
          </div>
        </Card>
      ) : questions.length === 0 ? (
        <Card className="inst-empty-state">
          <Database size={32} className="inst-empty-icon" />
          <h3>{hasFilters ? 'No matching bank questions' : 'No questions in bank'}</h3>
          <p className="inst-text-muted">
            {hasFilters
              ? 'Try clearing or adjusting your active filters.'
              : 'Create reusable questions here to attach across multiple course quizzes.'}
          </p>
          <div style={{ marginTop: '1rem' }}>
            {hasFilters ? (
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  setEditingQ(null);
                  setModalOpen(true);
                }}
                disabled={courses.length === 0}
              >
                <Plus size={15} />
                New Bank Question
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <>
          <div className="inst-quiz-q-list">
            {paginated.items.map((q) => (
              <Card key={q.id} className="inst-quiz-q-card">
                <div className="inst-quiz-q-top">
                  <div className="inst-quiz-q-badges">
                    <Badge variant="info">{q.courseTitle}</Badge>
                    <Badge variant="warning">
                      {QUESTION_TYPE_LABELS[q.questionType] || q.questionType}
                    </Badge>
                    <Badge variant="success">{q.marks} marks</Badge>
                    {q.topic && <Badge variant="neutral">#{q.topic}</Badge>}
                  </div>

                  <Tooltip content="Edit Bank Question" placement="bottom">
                    <IconButton
                      aria-label="Edit bank question"
                      onClick={() => {
                        setEditingQ(q);
                        setModalOpen(true);
                      }}
                    >
                      <Edit3 size={14} />
                    </IconButton>
                  </Tooltip>
                </div>

                <div className="inst-quiz-q-text">{q.questionText}</div>

                {(q.questionType === 'MULTIPLE_CHOICE' || q.questionType === 'MULTIPLE_SELECT') &&
                  Array.isArray(q.options) &&
                  q.options.length > 0 && (
                    <div className="inst-quiz-opt-preview">
                      {q.options.map((opt) => {
                        const isCorrect =
                          Array.isArray(q.correctAnswers) && q.correctAnswers.includes(opt.id);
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
              </Card>
            ))}
          </div>

          {paginated.totalPages > 1 && (
            <div className="inst-table-pagination">
              <span>
                Showing page {paginated.safePage} of {paginated.totalPages} ({questions.length} question
                {questions.length !== 1 ? 's' : ''})
              </span>
              <div className="inst-pagination-controls">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={paginated.safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={paginated.safePage >= paginated.totalPages}
                  onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <QuestionEditorModal
          courses={courses}
          showCourseSelect
          initialData={editingQ}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
