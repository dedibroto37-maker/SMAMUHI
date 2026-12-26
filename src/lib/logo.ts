import { SCHOOL_ASSETS } from '../types/kesiswaan';

export const LOGO_MAX_LENGTH = 80000;
export const LOGO_MAX_FILE_BYTES = 5 * 1024 * 1024;
export const LOGO_URL_PATTERN =
  '^(|https://[^\\s]+|/src/assets/[^\\s]+|data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$';
export const LOGO_CACHE_KEY = 'smamuhi_cached_logo_url';

const LOGO_URL_REGEX = new RegExp(LOGO_URL_PATTERN);
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function validateLogoUrl(value: string): { valid: boolean; error?: string } {
  const trimmed = value.trim();
  if (trimmed === '') {
    return { valid: true };
  }
  if (trimmed.length > LOGO_MAX_LENGTH) {
    return {
      valid: false,
      error: 'Ukuran data logo terlalu besar. Gunakan gambar PNG/JPG/WebP lebih kecil atau tautan HTTPS.',
    };
  }
  if (!LOGO_URL_REGEX.test(trimmed)) {
    return {
      valid: false,
      error:
        'Format logo tidak valid. Gunakan unggahan PNG/JPG/WebP atau tautan gambar HTTPS tanpa spasi.',
    };
  }
  return { valid: true };
}

export function resolveSchoolLogo(logoUrl?: string | null): string {
  const trimmed = (logoUrl || '').trim();
  if (!trimmed) {
    return SCHOOL_ASSETS.emblem;
  }
  return validateLogoUrl(trimmed).valid ? trimmed : SCHOOL_ASSETS.emblem;
}

export function readCachedLogoUrl(): string {
  try {
    const raw = window.localStorage.getItem(LOGO_CACHE_KEY) || '';
    return validateLogoUrl(raw).valid ? raw.trim() : '';
  } catch {
    return '';
  }
}

export function writeCachedLogoUrl(logoUrl?: string): void {
  try {
    const trimmed = (logoUrl || '').trim();
    if (!trimmed) {
      window.localStorage.removeItem(LOGO_CACHE_KEY);
    } else if (validateLogoUrl(trimmed).valid) {
      window.localStorage.setItem(LOGO_CACHE_KEY, trimmed);
    }
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('File gambar tidak dapat dibaca. Pastikan file tidak rusak.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function renderResizedDataUrl(
  img: HTMLImageElement,
  maxDim: number,
  mime: 'image/webp' | 'image/jpeg',
  quality: number
): string {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }

  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL(mime, quality);
}

export async function resizeLogoFileToDataUrl(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Format file harus PNG, JPG, atau WebP.');
  }
  if (file.size > LOGO_MAX_FILE_BYTES) {
    throw new Error('Ukuran file maksimal 5 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const attempts: Array<{ maxDim: number; mime: 'image/webp' | 'image/jpeg'; quality: number }> = [
    { maxDim: 192, mime: 'image/webp', quality: 0.85 },
    { maxDim: 192, mime: 'image/webp', quality: 0.65 },
    { maxDim: 144, mime: 'image/webp', quality: 0.65 },
    { maxDim: 160, mime: 'image/jpeg', quality: 0.8 },
    { maxDim: 128, mime: 'image/jpeg', quality: 0.65 },
  ];

  for (const attempt of attempts) {
    const candidate = renderResizedDataUrl(img, attempt.maxDim, attempt.mime, attempt.quality);
    if (validateLogoUrl(candidate).valid) {
      return candidate;
    }
  }

  throw new Error('Logo tetap terlalu besar setelah dikompres. Gunakan gambar sederhana atau tautan HTTPS.');
}
