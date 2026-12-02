import { randomUUID } from 'crypto';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { learnerConvenienceModel } from '../models/learnerConvenienceModel.js';
import { learnerModel } from '../models/learnerModel.js';
import { assertUuid, cleanText, httpError, num, optionalUuid } from './learnerExperienceHelpers.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const STORAGE_ROOT = path.resolve(MODULE_DIR, '..', 'data', 'learner-documents');
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_DOCUMENTS = 200;

// Only document-style files are accepted. Executables and unknown binaries are
// rejected instead of being stored and served back to the browser.
const ALLOWED_TYPES = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'text/plain': '.txt',
  'text/markdown': '.md',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
};

function parseTags(value) {
  const raw = Array.isArray(value) ? value : String(value || '').split(',');
  const tags = [];
  const seen = new Set();
  for (const entry of raw) {
    const tag = String(entry || '').trim().slice(0, 24);
    if (!tag) continue;
    if (seen.has(tag.toLowerCase())) continue;
    seen.add(tag.toLowerCase());
    tags.push(tag);
    if (tags.length >= 8) break;
  }
  return tags;
}

function safeFileName(name) {
  const cleaned = String(name || '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || 'document';
}

function decodeBase64(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) {
    throw httpError(400, 'VALIDATION_ERROR', 'Choose a file to upload.');
  }
  const comma = dataUrl.indexOf(',');
  const payload = dataUrl.startsWith('data:') ? dataUrl.slice(comma + 1) : dataUrl;
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(payload)) {
    throw httpError(400, 'VALIDATION_ERROR', 'The uploaded file could not be read.');
  }
  const buffer = Buffer.from(payload, 'base64');
  if (buffer.length === 0) {
    throw httpError(400, 'VALIDATION_ERROR', 'The uploaded file is empty.');
  }
  if (buffer.length > MAX_BYTES) {
    throw httpError(413, 'FILE_TOO_LARGE', 'Documents must be 5 MB or smaller.');
  }
  return buffer;
}

export const learnerDocumentService = {
  async list({ userId, organizationId, search }) {
    const rows = await learnerConvenienceModel.listDocuments(
      userId,
      organizationId,
      cleanText(search, 120, 'Search')
    );
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      tags: (() => {
        try {
          const parsed = JSON.parse(row.tags || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      })(),
      fileName: row.fileName,
      mimeType: row.mimeType,
      fileSize: num(row.fileSize),
      courseId: row.courseId,
      courseTitle: row.courseTitle,
      createdAt: row.createdAt,
      downloadUrl: '/api/learner/experience/documents/' + row.id + '/download',
    }));
  },

  async upload({ userId, organizationId, input }) {
    const existing = await learnerConvenienceModel.listDocuments(userId, organizationId);
    if (existing.length >= MAX_DOCUMENTS) {
      throw httpError(409, 'DOCUMENT_LIMIT', 'Your library already holds ' + MAX_DOCUMENTS + ' documents.');
    }
    const mimeType = String(input.mimeType || '').toLowerCase();
    if (!ALLOWED_TYPES[mimeType]) {
      throw httpError(400, 'UNSUPPORTED_FILE', 'Upload a PDF, image, text, Word, PowerPoint or Excel file.');
    }
    const buffer = decodeBase64(input.data);
    const originalName = safeFileName(input.fileName);
    const courseId = optionalUuid(input.courseId, 'Course');
    if (courseId) {
      const enrollment = await learnerModel.findEnrollment(userId, courseId, organizationId);
      if (!enrollment) {
        throw httpError(404, 'COURSE_NOT_FOUND', 'That course is not part of your enrollment.');
      }
    }

    const documentId = randomUUID();
    // The organization folder keeps tenants apart on disk even though access is
    // always re-checked against the database before a file is served.
    assertUuid(organizationId, 'Workspace');
    const folder = path.join(STORAGE_ROOT, organizationId);
    const storageKey = path.join(organizationId, documentId + ALLOWED_TYPES[mimeType]);
    const target = path.join(STORAGE_ROOT, storageKey);
    if (!target.startsWith(STORAGE_ROOT + path.sep)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Invalid storage location.');
    }
    await mkdir(folder, { recursive: true });
    await writeFile(target, buffer);

    const title =
      cleanText(input.title, 160, 'Title') || originalName.replace(/\.[^.]+$/, '') || 'Document';
    const saved = await learnerConvenienceModel.insertDocument({
      id: documentId,
      organizationId,
      learnerId: userId,
      courseId,
      title,
      description: cleanText(input.description, 500, 'Description'),
      category: cleanText(input.category, 60, 'Category') || 'General',
      tags: parseTags(input.tags),
      fileName: originalName,
      storageKey,
      mimeType,
      fileSize: buffer.length,
    });
    return { id: saved.id, createdAt: saved.createdAt, title, fileName: originalName, fileSize: buffer.length };
  },

  async read({ userId, organizationId, documentId }) {
    assertUuid(documentId, 'Document');
    const document = await learnerConvenienceModel.findDocument(documentId, userId, organizationId);
    if (!document) throw httpError(404, 'NOT_FOUND', 'Document not found.');
    const target = path.join(STORAGE_ROOT, document.storageKey);
    if (!target.startsWith(STORAGE_ROOT + path.sep)) {
      throw httpError(400, 'VALIDATION_ERROR', 'Invalid storage location.');
    }
    let buffer;
    try {
      buffer = await readFile(target);
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw httpError(410, 'FILE_MISSING', 'The stored file is no longer available.');
      }
      throw error;
    }
    return { document, buffer };
  },

  async remove({ userId, organizationId, documentId }) {
    assertUuid(documentId, 'Document');
    const removed = await learnerConvenienceModel.deleteDocument(documentId, userId, organizationId);
    if (!removed) throw httpError(404, 'NOT_FOUND', 'Document not found.');
    const target = path.join(STORAGE_ROOT, removed.storageKey);
    if (target.startsWith(STORAGE_ROOT + path.sep)) {
      try {
        await unlink(target);
      } catch (error) {
        if (error.code !== 'ENOENT') {
          console.error('[learner] document file not removed:', error.message);
        }
      }
    }
    return { deleted: true };
  },
};

export { ALLOWED_TYPES, MAX_BYTES };
