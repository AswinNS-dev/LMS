import { getBackgroundConfig, getTypographyConfig } from '../data/certificateMockData';

/**
 * Wraps plain JPEG binary bytes inside a clean, valid single-page A4 Landscape PDF-1.4 document.
 * Requires zero external libraries and opens in Chrome, Edge, Preview, and Acrobat.
 */
function buildPdfFromJpeg(jpegBytes, imgWidthPx, imgHeightPx) {
  const pageW = 842; // A4 landscape points (11.69 in * 72)
  const pageH = 595; // A4 landscape points (8.27 in * 72)

  const enc = (str) => new TextEncoder().encode(str);
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im1 Do\nQ\n`;
  const contentBytes = enc(contentStream);

  const chunks = [];
  const offsets = [0];
  let cursor = 0;

  const pushBytes = (bytes) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushStr = (s) => pushBytes(enc(s));

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1: Catalog
  offsets.push(cursor);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(cursor);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets.push(cursor);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (DCTDecode)
  offsets.push(cursor);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidthPx} /Height ${imgHeightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream
  offsets.push(cursor);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  // Cross-reference table
  const xrefPos = cursor;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  );

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return new Blob([out], { type: 'application/pdf' });
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function renderCertificateToCanvas(cert) {
  const W = 1754;
  const H = 1240;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const bg = getBackgroundConfig(cert.backgroundId);
  const typo = getTypographyConfig(cert.typography);

  // Fill background
  ctx.fillStyle = bg.bg;
  ctx.fillRect(0, 0, W, H);

  // Frame styling matching layout
  if (cert.layout === 'Modern Left-Border') {
    ctx.fillStyle = bg.frameOuter;
    ctx.fillRect(0, 0, 56, H);
    ctx.fillStyle = bg.frameInner;
    ctx.fillRect(56, 0, 10, H);
    ctx.strokeStyle = bg.frameOuter;
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 36, W - 84, H - 72);
  } else {
    ctx.strokeStyle = bg.frameOuter;
    ctx.lineWidth = 10;
    ctx.strokeRect(42, 42, W - 84, H - 84);
    ctx.strokeStyle = bg.frameInner;
    ctx.lineWidth = 3;
    ctx.strokeRect(64, 64, W - 128, H - 128);
  }

  const isSplit = cert.layout === 'Executive Split';
  const centerX = isSplit ? 160 : W / 2;
  ctx.textAlign = isSplit ? 'left' : 'center';

  // Organization Header + Emblem
  ctx.fillStyle = bg.frameOuter;
  ctx.font = `700 26px ${typo.displayFont}`;
  ctx.fillText((cert.organizationName || 'Apex Tech Academy').toUpperCase(), centerX, 175);

  ctx.fillStyle = bg.mutedColor;
  ctx.font = '600 18px Inter, Arial, sans-serif';
  ctx.fillText('TETRAVATE LMS • VERIFIED LEARNING CREDENTIAL (DEMO)', centerX, 212);

  // Divider line
  ctx.strokeStyle = bg.frameInner;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (isSplit) {
    ctx.moveTo(160, 245);
    ctx.lineTo(540, 245);
  } else {
    ctx.moveTo(W / 2 - 220, 245);
    ctx.lineTo(W / 2 + 220, 245);
  }
  ctx.stroke();

  // Certificate Title
  ctx.fillStyle = bg.headingColor;
  ctx.font = `700 58px ${typo.displayFont}`;
  ctx.fillText(cert.certificateTitle || 'Certificate of Completion', centerX, 335);

  ctx.fillStyle = bg.mutedColor;
  ctx.font = '500 24px Inter, Arial, sans-serif';
  ctx.fillText('This credential is proudly presented to', centerX, 415);

  // Learner Name
  ctx.fillStyle = bg.frameOuter;
  ctx.font = `700 66px ${typo.displayFont}`;
  ctx.fillText(cert.learnerName || 'Learner Name', centerX, 515);

  // Recognition text
  ctx.fillStyle = bg.bodyColor;
  ctx.font = '400 25px Inter, Arial, sans-serif';
  const recognitionText = `for successfully fulfilling all academic requirements, laboratory milestones, and assessments in`;
  const recLines = wrapTextLines(ctx, recognitionText, W - 360);
  recLines.forEach((ln, idx) => {
    ctx.fillText(ln, centerX, 595 + idx * 36);
  });

  // Course Title
  ctx.fillStyle = bg.headingColor;
  ctx.font = `700 38px ${typo.displayFont}`;
  const courseText = cert.courseCode
    ? `${cert.courseCode}: ${cert.courseTitle}`
    : cert.courseTitle || 'Course Program';
  ctx.fillText(courseText, centerX, 695);

  // Metadata strip
  ctx.fillStyle = bg.mutedColor;
  ctx.font = '500 21px Inter, Arial, sans-serif';
  const metaText = [
    cert.batchName ? `Cohort: ${cert.batchName}` : null,
    cert.completionDate ? `Completed: ${cert.completionDate}` : null,
    cert.finalScore !== undefined && cert.finalScore !== null ? `Score: ${cert.finalScore}%` : null,
  ]
    .filter(Boolean)
    .join('   •   ');
  ctx.fillText(metaText, centerX, 755);

  // Bottom Signature & Certificate ID bar
  const footerY = 985;
  ctx.strokeStyle = bg.frameInner;
  ctx.lineWidth = 2;

  // Left: Authorized Signatory
  ctx.textAlign = 'left';
  ctx.beginPath();
  ctx.moveTo(160, footerY);
  ctx.lineTo(540, footerY);
  ctx.stroke();

  ctx.fillStyle = bg.headingColor;
  ctx.font = `700 24px ${typo.displayFont}`;
  ctx.fillText(cert.signatoryName || 'Dr. Vikram Sethi', 160, footerY + 42);
  ctx.fillStyle = bg.mutedColor;
  ctx.font = '500 18px Inter, Arial, sans-serif';
  ctx.fillText(cert.signatoryDesignation || 'Dean of Curriculum', 160, footerY + 72);

  // Center Seal Badge
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, footerY - 12, 66, 0, Math.PI * 2);
  ctx.fillStyle = bg.badgeBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = bg.frameInner;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = bg.badgeText;
  ctx.font = '700 18px Inter, Arial, sans-serif';
  ctx.fillText('TETRAVATE', W / 2, footerY - 18);
  ctx.font = '700 16px Inter, Arial, sans-serif';
  ctx.fillText(cert.status === 'Revoked' ? 'REVOKED' : 'CERTIFIED', W / 2, footerY + 8);
  ctx.restore();

  // Right: Issue Date & Certificate ID
  ctx.textAlign = 'right';
  ctx.beginPath();
  ctx.moveTo(W - 540, footerY);
  ctx.lineTo(W - 160, footerY);
  ctx.stroke();

  ctx.fillStyle = bg.headingColor;
  ctx.font = '700 22px monospace';
  ctx.fillText(cert.certificateId || 'CRT-AT-DEMO', W - 160, footerY + 42);
  ctx.fillStyle = bg.mutedColor;
  ctx.font = '500 18px Inter, Arial, sans-serif';
  ctx.fillText(`Issued: ${cert.issueDate || cert.completionDate || '2026-12-01'}`, W - 160, footerY + 72);

  // Revoked diagonal watermark if revoked
  if (cert.status === 'Revoked') {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.35);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
    ctx.font = '800 124px Inter, Arial, sans-serif';
    ctx.fillText('REVOKED', 0, 20);
    ctx.restore();
  }

  return canvas;
}

export function downloadCertificatePdf(cert) {
  const canvas = renderCertificateToCanvas(cert);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = dataUrl.split(',')[1];
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  const pdfBlob = buildPdfFromJpeg(bytes, canvas.width, canvas.height);
  const blobUrl = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  const safeId = String(cert.certificateId || 'certificate').replace(/[^A-Za-z0-9_-]/g, '_');
  a.href = blobUrl;
  a.download = `${safeId}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}

export function printCertificateDocument(cert) {
  const canvas = renderCertificateToCanvas(cert);
  const imgUrl = canvas.toDataURL('image/png');
  const win = window.open('', '_blank', 'width=1050,height=760');
  if (!win) {
    // Fallback to PDF download if popup blocked
    downloadCertificatePdf(cert);
    return false;
  }
  win.document.open();
  win.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>Certificate ${cert.certificateId || ''}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #f8fafc; font-family: Inter, sans-serif; }
    img { max-width: 100%; max-height: 96vh; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16); border-radius: 6px; }
    @media print { body { background: #ffffff; } img { box-shadow: none; width: 100%; height: auto; } }
  </style>
</head>
<body>
  <img src="${imgUrl}" alt="Certificate ${cert.certificateId || ''}" onload="window.focus(); setTimeout(() => window.print(), 180);" />
</body>
</html>`);
  win.document.close();
  return true;
}
