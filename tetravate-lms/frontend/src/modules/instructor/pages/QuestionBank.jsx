import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Search, Edit2, Database } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { QuestionEditorModal } from '../components/assessments/QuestionEditorModal';

const controlStyle = {
  padding: '0.55rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function QuestionBank() {
  const [questions, setQuestions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('ALL');
  const [questionType, setQuestionType] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQ, setEditingQ] = useState(null);

  const loadBank = useCallback(async () => {
    setLoading(true);
    const res = await instructorApi.getQuestionBank({ courseId, questionType, search });
    if (res.success && res.data) {
      setQuestions(res.data.questions || []);
      setCourses(res.data.courses || []);
    }
    setLoading(false);
  }, [courseId, questionType, search]);

  useEffect(() => {
    loadBank();
  }, [loadBank]);

  const handleSave = async (payload) => {
    const res = editingQ
      ? await instructorApi.updateBankQuestion(editingQ.id, payload)
      : await instructorApi.createBankQuestion(payload);
    if (res.success) loadBank();
    return res;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/instructor/assessments" className="inst-btn-secondary"><ArrowLeft size={14} /> Back to Quizzes</Link>
        <button type="button" className="inst-btn-primary" onClick={() => { setEditingQ(null); setModalOpen(true); }}>
          <Plus size={14} /> New Bank Question
        </button>
      </div>

      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search question text or topic..." style={{ ...controlStyle, width: '100%', paddingLeft: '2.25rem' }} />
        </div>
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={controlStyle}>
          <option value="ALL">All Courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <select value={questionType} onChange={(e) => setQuestionType(e.target.value)} style={controlStyle}>
          <option value="ALL">All Types</option>
          <option value="MULTIPLE_CHOICE">Multiple Choice</option>
          <option value="MULTIPLE_SELECT">Multiple Select</option>
          <option value="TRUE_FALSE">True / False</option>
          <option value="DESCRIPTIVE">Descriptive</option>
        </select>
      </div>

      {loading ? (
        <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />
      ) : questions.length === 0 ? (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <Database size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700 }}>No questions in bank</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Create reusable questions here to attach across quizzes.</p>
        </div>
      ) : (
        questions.map((q) => (
          <div key={q.id} className="inst-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                <span className="inst-badge inst-badge-info">{q.courseTitle}</span>
                <span className="inst-badge inst-badge-warning">{q.questionType}</span>
                <span className="inst-badge inst-badge-success">{q.marks} marks</span>
                {q.topic && <span className="inst-mono-id">#{q.topic}</span>}
              </div>
              <div style={{ fontWeight: 600 }}>{q.questionText}</div>
            </div>
            <button type="button" className="inst-icon-btn" onClick={() => { setEditingQ(q); setModalOpen(true); }}><Edit2 size={14} /></button>
          </div>
        ))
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
