import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { ImageUp, RefreshCw, Trash2 } from 'lucide-react';
import { IMAGE_RULES } from '../config';
import { formatFileSize, formatMegabytes, validateImageFile, type ImageProblem } from '../lib/files';
import { useObjectUrl } from '../lib/hooks';
import type { Strings } from '../strings';
import { useOnboarding } from '../state/OnboardingContext';
import { Button } from './Button';
import { FieldError } from './Field';

/** An image field's value: a saved URL, or a newly picked file that uploads on Next. */
export interface ImageValue {
  url: string | null;
  file: File | null;
}

export function imageProblemMessage(t: Strings, problem: ImageProblem): string {
  switch (problem.code) {
    case 'type':
      return t.upload.errors.type(problem.detected);
    case 'size':
      return t.upload.errors.size(formatMegabytes(problem.bytes));
    case 'corrupt':
      return t.upload.errors.corrupt;
  }
}

const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes('Files');

interface ImageUploadProps {
  id: string;
  label: string;
  hint?: string;
  optional?: boolean;
  value: ImageValue;
  onChange: (value: ImageValue) => void;
  error: string | null;
  onError: (message: string | null) => void;
  variant?: 'logo' | 'avatar';
  /** Extra actions, e.g. "Use my logo". */
  extra?: ReactNode;
}

export function ImageUpload({ id, label, hint, optional, value, onChange, error, onError, variant = 'logo', extra }: ImageUploadProps) {
  const { t } = useOnboarding();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const objectUrl = useObjectUrl(value.file);
  const src = value.file ? objectUrl : value.url;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = `${id}-error`;

  async function accept(file: File | undefined) {
    if (!file) return;
    const problem = await validateImageFile(file);
    if (problem) {
      // Rejected: keep whatever was there before and explain why.
      onError(imageProblemMessage(t, problem));
      return;
    }
    onError(null);
    onChange({ url: null, file });
  }

  const dropHandlers = {
    onDragEnter(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current += 1;
      setDragging(true);
    },
    onDragOver(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    },
    // Counting enter/leave stops the highlight flickering as the pointer crosses children.
    onDragLeave() {
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragging(false);
    },
    onDrop(event: DragEvent) {
      event.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      void accept(event.dataTransfer.files[0]);
    },
  };

  return (
    <div className="ob-field ob-upload" data-variant={variant} data-dragging={dragging || undefined} data-invalid={error ? '' : undefined}>
      <div className="ob-field__head">
        <label htmlFor={id} className="ob-label">
          {label}
          {optional && <span className="ob-tag">{t.common.optional}</span>}
        </label>
      </div>
      {hint && (
        <p id={hintId} className="ob-hint">
          {hint}
        </p>
      )}

      {/* Visually hidden but focusable: keyboard users open the picker with Enter/Space. */}
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={IMAGE_RULES.accept}
        className="ob-sr ob-upload__input"
        tabIndex={src ? -1 : 0}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, error ? errorId : undefined].filter(Boolean).join(' ') || undefined}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ''; // so picking the same file again still fires
          void accept(file);
        }}
      />

      <div {...dropHandlers}>
        {src ? (
          <div className="ob-upload__preview">
            <div className="ob-upload__thumb">
              <img src={src} alt={t.upload.previewAlt} data-loaded={loadedSrc === src || undefined} onLoad={() => setLoadedSrc(src)} />
            </div>
            <div className="ob-upload__meta">
              <span className="ob-upload__name">{value.file ? value.file.name : t.upload.currentFile}</span>
              {value.file && <span className="ob-upload__size">{formatFileSize(value.file.size)}</span>}
              <div className="ob-upload__actions">
                <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()} icon={<RefreshCw aria-hidden="true" />}>
                  {t.upload.replace}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onError(null);
                    onChange({ url: null, file: null });
                  }}
                  icon={<Trash2 aria-hidden="true" />}
                >
                  {t.upload.remove}
                </Button>
                {extra}
              </div>
            </div>
          </div>
        ) : (
          <label htmlFor={id} className="ob-drop">
            <span className="ob-drop__icon" aria-hidden="true">
              <ImageUp />
            </span>
            <span>
              {dragging ? (
                t.upload.dropActive
              ) : (
                <>
                  {t.upload.dropPrompt} <span className="ob-drop__browse">{t.upload.browse}</span>
                </>
              )}
            </span>
          </label>
        )}
      </div>
      {extra && !src && <div className="ob-upload__extra">{extra}</div>}
      <FieldError id={errorId} message={error} />
    </div>
  );
}
