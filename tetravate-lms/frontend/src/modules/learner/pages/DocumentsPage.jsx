import React, { useMemo, useRef, useState } from 'react';
import { Download, File, FileText, Image as ImageIcon, Search, Trash2, Upload } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { FormModal } from '../components/FormModal';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap, downloadDocumentFile } from '../services/learnerApi';
import { formatDate, pluralize } from '../utils/format';

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.docx,.pptx,.xlsx';
const MAX_BYTES = 5 * 1024 * 1024;

function formatSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function fileIcon(mimeType) {
  if (String(mimeType).startsWith('image/')) return ImageIcon;
  if (String(mimeType).includes('text') || String(mimeType).includes('word')) return FileText;
  return File;
}

export function DocumentsPage() {
  const [search, setSearch] = useState('');
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getDocuments(search || undefined).then(unwrap),
    [search]
  );
  const courses = useLearnerResource(() => learnerApi.getCourses().then(unwrap), []);
  const fileInput = useRef(null);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', category: 'General', tags: '', courseId: '' });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const [pageError, setPageError] = useState(null);
  const [downloading, setDownloading] = useState(null);

  const documents = data || [];
  const categories = useMemo(() => {
    const set = new Set(['General']);
    documents.forEach((document) => { if (document.category) set.add(document.category); });
    return [...set];
  }, [documents]);

  const pickFile = (selected) => {
    if (!selected) return;
    if (selected.size > MAX_BYTES) {
      setFormError('Documents must be 5 MB or smaller.');
      return;
    }
    setFormError(null);
    setFile(selected);
    setForm((previous) => ({ ...previous, title: previous.title || selected.name.replace(/\.[^.]+$/, '') }));
  };

  const upload = async () => {
    if (!file) {
      setFormError('Choose a file to upload.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('The file could not be read.'));
        reader.readAsDataURL(file);
      });
      unwrap(
        await learnerApi.uploadDocument({
          ...form,
          courseId: form.courseId || null,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          data: dataUrl,
          fileSize: file.size,
        })
      );
      setOpen(false);
      setFile(null);
      setForm({ title: '', description: '', category: 'General', tags: '', courseId: '' });
      if (fileInput.current) fileInput.current.value = '';
      refetch();
    } catch (uploadError) {
      setFormError(uploadError.message);
    } finally {
      setBusy(false);
    }
  };

  const download = async (document) => {
    setDownloading(document.id);
    setPageError(null);
    try {
      await downloadDocumentFile(document.id, document.fileName);
    } catch (downloadError) {
      setPageError(downloadError.message);
    } finally {
      setDownloading(null);
    }
  };

  const remove = async (document) => {
    setBusy(true);
    try {
      unwrap(await learnerApi.deleteDocument(document.id));
      refetch();
    } catch (removeError) {
      setPageError(removeError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Document library"
        title="Your files, in one place"
        description="Upload notes, slides and worksheets. Files stay private to your account and your organization."
        actions={<button type="button" className="lr-btn lr-btn--primary" onClick={() => { setFormError(null); setOpen(true); }}><Upload size={16} /> Upload document</button>}
      />

      {pageError ? <div className="lr-alert lr-alert--danger" role="alert">{pageError}</div> : null}

      <div className="lr-toolbar lr-toolbar--wrap">
        <div className="lr-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" className="lr-search__input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search documents" aria-label="Search documents" />
        </div>
        <span className="lr-count-pill">{pluralize(documents.length, 'document')}</span>
        <span className="lr-muted lr-text-sm">PDF, images, text, Word, PowerPoint and Excel · max 5 MB</span>
      </div>

      {loading ? (
        <LoadingState label="Loading document library" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : documents.length ? (
        <div className="lr-document-grid">
          {documents.map((document) => {
            const Icon = fileIcon(document.mimeType);
            return (
              <article className="lr-document-card" key={document.id}>
                <span className="lr-document-card__icon" aria-hidden="true"><Icon size={20} /></span>
                <div className="lr-document-card__body">
                  <h2 className="lr-document-card__title">{document.title}</h2>
                  <p className="lr-muted lr-text-sm">{document.fileName} · {formatSize(document.fileSize)}</p>
                  {document.description ? <p className="lr-document-card__description">{document.description}</p> : null}
                  <div className="lr-chip-row">
                    <span className="lr-chip">{document.category || 'General'}</span>
                    {(document.tags || []).map((tag) => <span className="lr-chip" key={tag}>{tag}</span>)}
                  </div>
                  <p className="lr-muted lr-text-sm">
                    {document.courseTitle ? document.courseTitle + ' · ' : ''}Uploaded {formatDate(document.createdAt)}
                  </p>
                </div>
                <div className="lr-document-card__actions">
                  <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={() => download(document)} disabled={downloading === document.id}>
                    <Download size={14} /> {downloading === document.id ? 'Preparing…' : 'Download'}
                  </button>
                  <button type="button" className="lr-icon-btn lr-icon-btn--ghost" aria-label={'Delete ' + document.title} onClick={() => remove(document)} disabled={busy}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <SectionCard>
          <EmptyState
            icon={FileText}
            title={search ? 'No documents match that search' : 'Your library is empty'}
            description={search ? 'Try a different word.' : 'Upload your first file to keep course material close at hand.'}
            action={<button type="button" className="lr-btn lr-btn--primary" onClick={() => setOpen(true)}>Upload a document</button>}
          />
        </SectionCard>
      )}

      <FormModal
        open={open}
        title="Upload a document"
        submitLabel="Upload"
        busy={busy}
        error={formError}
        onCancel={() => setOpen(false)}
        onSubmit={upload}
      >
        <div className="lr-field">
          <label className="lr-label" htmlFor="document-file">File</label>
          <input
            id="document-file"
            ref={fileInput}
            type="file"
            className="lr-input"
            accept={ACCEPT}
            onChange={(event) => pickFile(event.target.files?.[0])}
          />
          <p className="lr-field__hint">{file ? file.name + ' · ' + formatSize(file.size) : 'Accepted: PDF, PNG, JPG, WEBP, TXT, MD, DOCX, PPTX, XLSX · max 5 MB'}</p>
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="document-title">Title</label>
          <input id="document-title" className="lr-input" maxLength={160} value={form.title} onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))} />
        </div>
        <div className="lr-field-row">
          <div className="lr-field">
            <label className="lr-label" htmlFor="document-category">Category</label>
            <input id="document-category" className="lr-input" list="document-categories" maxLength={60} value={form.category} onChange={(event) => setForm((previous) => ({ ...previous, category: event.target.value }))} />
            <datalist id="document-categories">
              {categories.map((category) => <option key={category} value={category} />)}
            </datalist>
          </div>
          <div className="lr-field">
            <label className="lr-label" htmlFor="document-course">Course (optional)</label>
            <select id="document-course" className="lr-select" value={form.courseId} onChange={(event) => setForm((previous) => ({ ...previous, courseId: event.target.value }))}>
              <option value="">No course</option>
              {(courses.data?.courses || []).map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select>
          </div>
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="document-tags">Tags</label>
          <input id="document-tags" className="lr-input" maxLength={120} value={form.tags} onChange={(event) => setForm((previous) => ({ ...previous, tags: event.target.value }))} placeholder="revision, week 3" />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="document-description">Description (optional)</label>
          <textarea id="document-description" className="lr-textarea" rows={3} maxLength={500} value={form.description} onChange={(event) => setForm((previous) => ({ ...previous, description: event.target.value }))} />
        </div>
      </FormModal>
    </div>
  );
}
