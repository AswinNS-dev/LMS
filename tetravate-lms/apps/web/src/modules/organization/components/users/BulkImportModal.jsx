import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle, AlertCircle, Download, X } from 'lucide-react';
import { Modal } from '../common/Modal';

export const BulkImportModal = ({ isOpen, onClose, onImport }) => {
  const [selectedFileName, setSelectedFileName] = useState('');
  const [parsedUsers, setParsedUsers] = useState([]);
  const [errors, setErrors] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const downloadSampleTemplate = () => {
    const csvContent = 'name,email,role,department,phone\n' +
      'Nandini Rao,nandini.r@apextech.edu,Learner,Cloud Engineering,+1 (555) 111-2222\n' +
      'Karthik Iyer,karthik.i@apextech.edu,Instructor,Data Systems,+1 (555) 333-4444\n' +
      'Sneha Patil,sneha.p@apextech.edu,Learner,Security Ops,+1 (555) 555-6666\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'tetravate_users_sample_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileProcess = (file) => {
    if (!file) return;
    setSelectedFileName(file.name);
    setErrors([]);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const lines = text.split(/\r\n|\n/).filter(line => line.trim().length > 0);

      if (lines.length < 2) {
        setErrors(['CSV file is empty or missing data rows']);
        setParsedUsers([]);
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/^["']|["']$/g, ''));
      const requiredHeaders = ['name', 'email'];
      const missing = requiredHeaders.filter(h => !headers.includes(h));

      if (missing.length > 0) {
        setErrors([`Missing required headers: ${missing.join(', ')}. Found: ${headers.join(', ')}`]);
        setParsedUsers([]);
        return;
      }

      const nameIdx = headers.indexOf('name');
      const emailIdx = headers.indexOf('email');
      const roleIdx = headers.indexOf('role');
      const deptIdx = headers.indexOf('department') !== -1 ? headers.indexOf('department') : headers.indexOf('dept');
      const phoneIdx = headers.indexOf('phone');

      const validatedUsers = [];
      const rowErrors = [];

      for (let i = 1; i < lines.length; i++) {
        const row = lines[i].split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
        const name = row[nameIdx] || '';
        const email = row[emailIdx] || '';
        const role = (roleIdx !== -1 && row[roleIdx]) ? row[roleIdx] : 'Learner';
        const dept = (deptIdx !== -1 && row[deptIdx]) ? row[deptIdx] : 'Cloud Engineering';
        const phone = (phoneIdx !== -1 && row[phoneIdx]) ? row[phoneIdx] : '';

        if (!name || !email) {
          rowErrors.push(`Row ${i}: Missing name or email`);
          continue;
        }

        if (!/\S+@\S+\.\S+/.test(email)) {
          rowErrors.push(`Row ${i}: Invalid email "${email}"`);
          continue;
        }

        validatedUsers.push({ name, email, role, dept, phone });
      }

      setErrors(rowErrors);
      setParsedUsers(validatedUsers);
    };

    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleExecute = () => {
    if (parsedUsers.length === 0) return;
    onImport(parsedUsers);
    handleReset();
    onClose();
  };

  const handleReset = () => {
    setSelectedFileName('');
    setParsedUsers([]);
    setErrors([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        handleReset();
        onClose();
      }}
      title="Bulk CSV User Import"
      subtitle="Onboard multiple organization members via standardized CSV file upload."
      maxWidth="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              handleReset();
              onClose();
            }}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsedUsers.length === 0}
            onClick={handleExecute}
            className={`btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer ${parsedUsers.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {parsedUsers.length > 0
              ? `Confirm Import (${parsedUsers.length} Valid Records)`
              : 'Execute Batch Import'}
          </button>
        </>
      }
    >
      <div className="space-y-4 text-left">
        {/* Sample Template Download Bar */}
        <div
          className="flex items-center justify-between p-3 rounded-xl border text-[12px]"
          style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}
        >
          <div>
            <span className="font-semibold block" style={{ color: 'var(--color-text-primary)' }}>
              Standard CSV Template
            </span>
            <span style={{ color: 'var(--color-text-muted)' }}>
              Headers: <code>name, email, role, department, phone</code>
            </span>
          </div>
          <button
            type="button"
            onClick={downloadSampleTemplate}
            className="btn-secondary h-8 px-3 rounded-lg text-[11.5px] flex items-center gap-1.5 cursor-pointer"
            title="Download formatted sample template"
          >
            <Download style={{ width: '13px', height: '13px', color: 'var(--color-primary)' }} />
            <span>Sample Template</span>
          </button>
        </div>

        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileProcess(e.target.files[0]);
            }
          }}
        />

        {/* Upload / Dropzone Box */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all"
          style={{
            borderColor: isDragging
              ? 'var(--color-primary)'
              : selectedFileName
              ? 'var(--color-success)'
              : 'var(--color-border-strong)',
            backgroundColor: isDragging ? 'var(--color-primary-soft)' : 'var(--color-bg-subtle)',
          }}
        >
          {selectedFileName ? (
            <div className="space-y-1">
              <CheckCircle style={{ width: '32px', height: '32px', color: 'var(--color-success)', margin: '0 auto', display: 'block' }} />
              <p className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                {selectedFileName}
              </p>
              <p className="text-[11.5px]" style={{ color: 'var(--color-success)' }}>
                {parsedUsers.length} verified entries ready to import
              </p>
              <span className="text-[11px] underline text-blue-600 block mt-1">
                Click or drop another file to replace
              </span>
            </div>
          ) : (
            <div className="space-y-1">
              <UploadCloud style={{ width: '32px', height: '32px', color: 'var(--color-primary)', margin: '0 auto', display: 'block' }} />
              <p className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Drag and drop CSV batch file here, or click to browse
              </p>
              <p className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
                UTF-8 encoded .csv files up to 10MB supported
              </p>
            </div>
          )}
        </div>

        {/* Validation Errors If Any */}
        {errors.length > 0 && (
          <div
            className="p-3 rounded-xl border text-[11.5px] space-y-1"
            style={{ backgroundColor: 'var(--color-error-soft)', borderColor: 'var(--color-error-border)' }}
          >
            <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--color-error)' }}>
              <AlertCircle style={{ width: '14px', height: '14px' }} />
              <span>Validation Warnings ({errors.length}):</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5" style={{ color: 'var(--color-error)' }}>
              {errors.slice(0, 4).map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
              {errors.length > 4 && <li>...and {errors.length - 4} more skipped rows</li>}
            </ul>
          </div>
        )}

        {/* Preview Staged Records */}
        {parsedUsers.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                Batch Staging Preview ({parsedUsers.length} rows):
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="text-[11px] text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <X style={{ width: '12px', height: '12px' }} />
                <span>Clear</span>
              </button>
            </div>
            <div
              className="border rounded-xl divide-y max-h-48 overflow-y-auto custom-scroll"
              style={{ borderColor: 'var(--color-border)' }}
            >
              {parsedUsers.map((user, idx) => (
                <div
                  key={idx}
                  className="p-2.5 flex items-center justify-between text-[12px]"
                  style={{ backgroundColor: 'var(--color-bg-surface)' }}
                >
                  <div className="flex items-center gap-2 min-width-0">
                    <FileText style={{ width: '14px', height: '14px', color: 'var(--color-primary)', flexShrink: 0 }} />
                    <div className="min-w-0">
                      <span className="font-semibold block truncate" style={{ color: 'var(--color-text-primary)' }}>
                        {user.name}
                      </span>
                      <span className="text-[11px] block truncate" style={{ color: 'var(--color-text-muted)' }}>
                        {user.email}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className="text-[10.5px] px-2 py-0.5 rounded pill-primary font-medium">
                      {user.role}
                    </span>
                    <span className="text-[10.5px] px-2 py-0.5 rounded pill-badge font-medium">
                      {user.dept}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default BulkImportModal;
