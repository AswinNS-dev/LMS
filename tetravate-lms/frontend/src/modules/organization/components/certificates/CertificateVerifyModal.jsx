import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, Search, Info } from 'lucide-react';
import { Modal } from '../common/Modal';

export const CertificateVerifyModal = ({
  isOpen,
  onClose,
  initialCertId = '',
  issuedCertificates = [],
  onVerifyLookup,
}) => {
  const [queryId, setQueryId] = useState(initialCertId);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setQueryId(initialCertId || '');
    if (initialCertId) {
      setResult(onVerifyLookup(initialCertId));
    } else {
      setResult(null);
    }
  }, [isOpen, initialCertId, onVerifyLookup]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setResult(onVerifyLookup(queryId));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Certificate Verification (Demo)"
      subtitle="Check simulated frontend certificate status by credential ID."
      maxWidth="max-w-lg"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="btn-secondary h-9 px-4 rounded-xl text-[12.5px]"
        >
          Close
        </button>
      }
    >
      <div className="space-y-4">
        <div className="cert-sim-banner">
          <Info className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
          <span>
            <strong>Demonstration Mode Only:</strong> Verification checks your active browser mock dataset and is not a cryptographic or public registry lookup.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="Enter Certificate ID (e.g., CRT-AT-1049)"
              className="input-field font-mono text-[13px]"
              style={{ paddingLeft: '36px' }}
            />
          </div>
          <button
            type="submit"
            disabled={!queryId.trim()}
            className="btn-primary h-10 px-4 rounded-xl text-[12.5px] flex items-center gap-1.5 disabled:opacity-45"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verify ID</span>
          </button>
        </form>

        {/* Quick Demo Test Chips */}
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
            Sample Demo IDs in Current State
          </div>
          <div className="flex flex-wrap gap-1.5">
            {issuedCertificates.slice(0, 4).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setQueryId(c.certificateId);
                  setResult(onVerifyLookup(c.certificateId));
                }}
                className="btn-secondary h-7 px-2.5 rounded-lg font-mono text-[11px]"
              >
                {c.certificateId} ({c.status})
              </button>
            ))}
          </div>
        </div>

        {/* Result Panel */}
        {result && result.state !== 'EMPTY' && (
          <div
            className="p-4 rounded-xl border"
            style={{
              backgroundColor:
                result.state === 'VALID'
                  ? 'var(--color-success-soft)'
                  : result.state === 'REVOKED'
                    ? 'var(--color-error-soft)'
                    : 'var(--color-warning-soft)',
              borderColor:
                result.state === 'VALID'
                  ? 'var(--color-success-border)'
                  : result.state === 'REVOKED'
                    ? 'var(--color-error-border)'
                    : 'var(--color-warning-border)',
            }}
          >
            {result.state === 'VALID' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-display font-bold text-[15px]" style={{ color: 'var(--color-success)' }}>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Valid Certificate (Frontend Mock Match)</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[12.5px] pt-1" style={{ color: 'var(--color-text-primary)' }}>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Certificate ID:</span> <strong className="font-mono">{result.record.certificateId}</strong></div>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Learner:</span> <strong>{result.record.learnerName}</strong></div>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Course:</span> <strong>{result.record.courseCode}: {result.record.courseTitle}</strong></div>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Issued On:</span> <strong className="font-mono">{result.record.issueDate}</strong></div>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Organization:</span> <strong>{result.record.organizationName}</strong></div>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Signatory:</span> <strong>{result.record.signatoryName}</strong></div>
                </div>
              </div>
            )}

            {result.state === 'REVOKED' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-display font-bold text-[15px]" style={{ color: 'var(--color-error)' }}>
                  <XCircle className="w-5 h-5" />
                  <span>Revoked Certificate</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[12.5px] pt-1" style={{ color: 'var(--color-text-primary)' }}>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Certificate ID:</span> <strong className="font-mono">{result.record.certificateId}</strong></div>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Holder:</span> <strong>{result.record.learnerName}</strong></div>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Revoked Date:</span> <strong className="font-mono">{result.record.revokedAt || 'Recorded'}</strong></div>
                  <div><span style={{ color: 'var(--color-text-muted)' }}>Reason:</span> <strong>{result.record.revokeReason || 'Revoked by administrator'}</strong></div>
                </div>
              </div>
            )}

            {result.state === 'NOT_FOUND' && (
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--color-warning)' }} />
                <div>
                  <div className="font-display font-bold text-[14.5px]" style={{ color: 'var(--color-text-primary)' }}>
                    Certificate Not Found
                  </div>
                  <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--color-text-body)' }}>
                    No demonstration certificate matching <span className="font-mono font-semibold">{result.searchedId}</span> exists in current React state.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
