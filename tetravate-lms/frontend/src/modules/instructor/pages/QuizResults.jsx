import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BarChart3, Users } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuizStatusBadge } from '../components/assessments/QuizStatusBadge';
import { QUESTION_TYPE_LABELS, formatDateTime } from '../components/assessments/assessmentUtils';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  FormAlert,
  Table,
  TableActions,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/shared/ui';

export function QuizResults() {
  const { quizId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getQuizResults(quizId);
      if (!res.success || !res.data) {
        setError(res.message || 'Unable to load quiz results.');
        setLoading(false);
        return;
      }
      setData(res.data);
    } catch {
      setError('Unable to load quiz results right now.');
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  if (loading) {
    return (
      <div className="inst-page">
        <Card className="inst-skeleton" style={{ height: '300px' }} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="inst-page">
        <Link to={`/instructor/assessments/${quizId}`} className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quiz
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: '1rem' }}>
          <FormAlert variant="error">{error || 'Unable to load quiz results.'}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadResults}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const { quiz, statistics, attempts = [], questionAnalysis = [] } = data;

  return (
    <div className="inst-page">
      <div>
        <Link to={`/instructor/assessments/${quizId}`} className="inst-back-link">
          <ArrowLeft size={16} /> Back to Quiz Overview
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">{quiz.title} — Results & Analytics</h1>
          <p className="inst-asg-subheading">
            {quiz.courseTitle} · Max Marks: <strong>{quiz.totalMarks}</strong> · Passing:{' '}
            <strong>{quiz.passingPercentage}%</strong>
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to={`/instructor/assessments/${quizId}/attempts`} variant="secondary">
            <Users size={15} />
            View Attempts ({statistics.totalAttempts})
          </Button>
        </div>
      </div>

      <div className="inst-quiz-kpi-grid">
        <Card compact>
          <span className="inst-asg-kpi-label">Total Attempts</span>
          <div className="inst-asg-kpi-value">{statistics.totalAttempts}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Graded Attempts</span>
          <div className="inst-asg-kpi-value">{statistics.gradedAttempts}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Pending Grading</span>
          <div
            className="inst-asg-kpi-value"
            style={{ color: statistics.pendingEvaluations > 0 ? 'var(--color-warning)' : undefined }}
          >
            {statistics.pendingEvaluations ?? 0}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Published Results</span>
          <div className="inst-asg-kpi-value">{statistics.publishedCount ?? 0}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Average Score</span>
          <div className="inst-asg-kpi-value">
            {statistics.averageScore !== null ? `${statistics.averageScore} / ${quiz.totalMarks}` : '—'}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Highest / Lowest</span>
          <div className="inst-asg-kpi-value">
            {statistics.highestScore !== null
              ? `${statistics.highestScore} / ${statistics.lowestScore}`
              : '—'}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Pass Rate</span>
          <div className="inst-asg-kpi-value" style={{ color: 'var(--color-success)' }}>
            {statistics.passRate !== null ? `${statistics.passRate}%` : '—'}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="inst-asg-history-title">
            <BarChart3 size={17} /> Question-Level Performance
          </CardTitle>
          <CardDescription>
            Objective questions show accuracy percentages; descriptive questions report average awarded marks and pending manual evaluations.
          </CardDescription>
        </CardHeader>

        {questionAnalysis.length === 0 ? (
          <p className="inst-text-muted">No questions have been added to this quiz yet.</p>
        ) : (
          <div className="inst-quiz-q-list">
            {questionAnalysis.map((q, idx) => {
              const isDescriptive = q.questionType === 'DESCRIPTIVE';
              return (
                <div key={q.questionId} className="inst-quiz-analysis-item">
                  <div className="inst-quiz-q-top">
                    <div className="inst-quiz-q-badges">
                      <Badge variant="neutral">Q{idx + 1}</Badge>
                      <Badge variant="info">
                        {QUESTION_TYPE_LABELS[q.questionType] || q.questionType}
                      </Badge>
                      <Badge variant="success">{q.marks} marks</Badge>
                    </div>
                    <span className="inst-asg-cell-sub">
                      {q.responseCount} response{q.responseCount !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="inst-quiz-q-text">{q.questionText}</div>

                  <div className="inst-quiz-analysis-stats">
                    <span>
                      Avg Marks:{' '}
                      <strong>{q.averageMarks !== null ? `${q.averageMarks} / ${q.marks}` : 'No responses yet'}</strong>
                    </span>
                    {isDescriptive ? (
                      <span>
                        Manual Grading:{' '}
                        <strong>
                          {q.pendingCount > 0
                            ? `${q.pendingCount} pending review`
                            : q.responseCount > 0
                            ? 'All graded'
                            : 'No responses yet'}
                        </strong>
                      </span>
                    ) : (
                      <>
                        <span>
                          Correct:{' '}
                          <strong>
                            {q.correctPercentage !== null ? `${q.correctPercentage}% (${q.correctCount})` : 'No responses yet'}
                          </strong>
                        </span>
                        <span>
                          Incorrect:{' '}
                          <strong>
                            {q.incorrectPercentage !== null ? `${q.incorrectPercentage}% (${q.incorrectCount})` : 'No responses yet'}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {attempts.length > 0 && (
        <Card className="inst-asg-table-card">
          <div style={{ padding: '1rem 1.15rem 0.5rem' }}>
            <h3 className="inst-card-title">Recent Attempts Summary</h3>
          </div>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Learner</TableHeaderCell>
                  <TableHeaderCell>Attempt</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Score</TableHeaderCell>
                  <TableHeaderCell>Submitted</TableHeaderCell>
                  <TableHeaderCell align="right">Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {attempts.slice(0, 10).map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <div className="inst-asg-cell-primary">
                        {a.learnerFirstName} {a.learnerLastName}
                      </div>
                      <div className="inst-asg-cell-sub">{a.learnerEmail}</div>
                    </TableCell>
                    <TableCell>#{a.attemptNumber}</TableCell>
                    <TableCell>
                      <QuizStatusBadge status={a.status} type="attempt" />
                    </TableCell>
                    <TableCell>
                      {a.status === 'PENDING_EVALUATION'
                        ? `Auto: ${a.autoMarks} (Manual pending)`
                        : `${a.finalMarks} / ${quiz.totalMarks}`}
                    </TableCell>
                    <TableCell className="inst-asg-cell-sub">
                      {formatDateTime(a.submittedAt || a.startedAt)}
                    </TableCell>
                    <TableCell align="right">
                      <TableActions>
                        <Button as={Link} to={`/instructor/attempts/${a.id}`} variant="secondary" size="sm">
                          Inspect
                        </Button>
                      </TableActions>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </div>
  );
}
