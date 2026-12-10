import { IMAGE_RULES } from '../config';

export type ImageProblem =
  | { code: 'type'; detected: string | null }
  | { code: 'size'; bytes: number }
  | { code: 'corrupt' };

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

/** A short, human label for the type of a rejected file, e.g. "GIF" or "PDF". */
function describeType(file: File): string | null {
  const ext = fileExtension(file.name);
  if (ext) return ext.toUpperCase();
  const subtype = file.type.split('/')[1];
  return subtype ? subtype.toUpperCase() : null;
}

/** Synchronous checks: type (MIME, falling back to extension) and size. */
export function checkImageBasics(file: File): ImageProblem | null {
  const ext = fileExtension(file.name);
  const typeOk = file.type
    ? IMAGE_RULES.mimeTypes.includes(file.type)
    : IMAGE_RULES.extensions.includes(ext);
  if (!typeOk) return { code: 'type', detected: describeType(file) };
  if (file.size > IMAGE_RULES.maxBytes) return { code: 'size', bytes: file.size };
  if (file.size === 0) return { code: 'corrupt' };
  return null;
}

/** Catches renamed or broken files: a ".png" that isn't actually an image. */
function decodes(file: File): Promise<boolean> {
  const url = URL.createObjectURL(file);
  return new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}

export async function validateImageFile(file: File): Promise<ImageProblem | null> {
  const basic = checkImageBasics(file);
  if (basic) return basic;
  return (await decodes(file)) ? null : { code: 'corrupt' };
}

/** Rounds up, so a 5.01 MB file reads "5.1 MB" rather than a confusing "5.0 MB". */
export function formatMegabytes(bytes: number): string {
  return (Math.ceil((bytes / (1024 * 1024)) * 10) / 10).toFixed(1);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${formatMegabytes(bytes)} MB`;
}

export function extensionFor(file: File): string {
  const ext = fileExtension(file.name);
  if (IMAGE_RULES.extensions.includes(ext)) return ext === 'jpeg' ? 'jpg' : ext;
  if (file.type === 'image/svg+xml') return 'svg';
  if (file.type === 'image/png') return 'png';
  return 'jpg';
}

export function mimeFor(file: File): string {
  if (IMAGE_RULES.mimeTypes.includes(file.type)) return file.type;
  const ext = extensionFor(file);
  return ext === 'svg' ? 'image/svg+xml' : ext === 'png' ? 'image/png' : 'image/jpeg';
}

export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
