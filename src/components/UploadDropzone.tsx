import React, { useRef, useState } from 'react';
import { AlertTriangle, Eye, EyeOff, FileText, Lock, UploadCloud, X } from 'lucide-react';
import { validatePdfFile } from '../utils/formatters';

interface UploadDropzoneProps {
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  disabled?: boolean;
  validationError: string | null;
  onValidationError: (error: string | null) => void;
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  selectedFile,
  onFileSelect,
  password,
  onPasswordChange,
  disabled = false,
  validationError,
  onValidationError,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleFile = (file: File | undefined | null) => {
    if (!file) return;
    const check = validatePdfFile(file);
    if (!check.valid) {
      onFileSelect(null);
      onValidationError(check.error || 'Invalid file.');
      return;
    }
    onValidationError(null);
    onFileSelect(file);
  };

  return (
    <div className="rounded-lg bg-[#171f33] border border-[#1e293b] p-5 space-y-5">
      {/* Drag & drop area */}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (disabled) return;
          handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-lg border border-dashed p-8 text-center transition-colors cursor-pointer ${
          disabled
            ? 'opacity-60 cursor-not-allowed border-[#334155] bg-[#131b2e]'
            : isDragging
            ? 'border-[#4fdbc8] bg-[#14b8a6]/10'
            : 'border-[#334155] bg-[#131b2e] hover:border-[#14b8a6] hover:bg-[#1a243b]'
        }`}
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-[#14b8a6]/15 text-[#4fdbc8]">
          <UploadCloud className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-[#f8fafc]">
          Drop your Credit Card Statement PDF
        </h3>
        <p className="mt-1 text-xs text-[#94a3b8] max-w-md mx-auto leading-relaxed">
          Supports digital PDF statements from Indian issuers (HDFC, ICICI, SBI, Axis, Kotak, Amex). Maximum file size 15 MB.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded bg-[#222a3d] border border-[#334155] px-3.5 py-2 text-xs font-medium text-[#4fdbc8]">
          <span>Select PDF File</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          disabled={disabled}
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>

      {/* Selected file preview */}
      {selectedFile && (
        <div className="rounded-lg bg-[#131b2e] border border-[#14b8a6]/40 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[#222a3d] text-[#4fdbc8]">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#f8fafc] truncate">{selectedFile.name}</p>
              <p className="font-numeric text-xs text-[#94a3b8]">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · application/pdf · Ready for upload
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onFileSelect(null)}
            aria-label="Remove selected file"
            className="flex h-8 w-8 items-center justify-center rounded text-[#94a3b8] hover:text-[#ffb4ab] hover:bg-[#222a3d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Validation error */}
      {validationError && (
        <div
          role="alert"
          className="rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/50 px-4 py-3 flex items-start gap-2.5 text-xs text-[#ffb4ab]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#ef4444]" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Optional PDF password */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="statement-pdf-password" className="font-medium text-[#bbcac6]">
            Statement PDF Password (Optional)
          </label>
          <span className="font-numeric text-[11px] text-[#64748b]">DOB / Name+DOB / PAN</span>
        </div>
        <div className="relative flex items-center">
          <Lock className="h-4 w-4 text-[#64748b] absolute left-3 pointer-events-none" />
          <input
            id="statement-pdf-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            disabled={disabled}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Leave empty if PDF is unlocked"
            className="w-full rounded bg-[#060e20] border border-[#334155] pl-9 pr-10 py-2.5 font-numeric text-xs text-[#f8fafc] placeholder:text-[#64748b] focus:outline-none focus:border-[#14b8a6]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2.5 flex h-8 w-8 items-center justify-center text-[#94a3b8] hover:text-[#f8fafc]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <p className="text-[11px] text-[#64748b]">
          Sent only to your local FastAPI instance for ephemeral in-memory PDF processing. Never logged or stored.
        </p>
      </div>
    </div>
  );
};
