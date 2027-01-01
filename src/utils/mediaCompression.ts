import { sanitizeMediaUrl, validateMediaFile } from './urlSecurity';

export const AVATAR_MAX_DATA_URL_LEN = 32000;
export const COVER_MAX_DATA_URL_LEN = 65000;
export const BRAND_LOGO_MAX_DATA_URL_LEN = 45000;
export const BRAND_ICON_MAX_DATA_URL_LEN = 28000;

export interface CompressedMediaResult {
  ok: true;
  dataUrl: string;
  mimeType: 'image/webp' | 'image/png' | 'image/jpeg';
  sizeKb: number;
  width: number;
  height: number;
}

export interface CompressedMediaError {
  ok: false;
  errorAr: string;
  errorEn: string;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('IMAGE_DECODE_FAILED'));
    };
    img.src = objectUrl;
  });
}

function renderToDataUrl(
  img: HTMLImageElement,
  maxWidth: number,
  maxHeight: number,
  mimeType: 'image/webp' | 'image/png' | 'image/jpeg',
  quality: number
): { dataUrl: string; width: number; height: number } {
  const ratio = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
  const width = Math.max(1, Math.round(img.naturalWidth * ratio));
  const height = Math.max(1, Math.round(img.naturalHeight * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: '', width: 0, height: 0 };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl =
    mimeType === 'image/png'
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL(mimeType, quality);

  return { dataUrl, width, height };
}

export function dataUrlToUploadFile(
  dataUrl: string,
  originalFileName: string,
  mimeType: 'image/webp' | 'image/png' | 'image/jpeg'
): File | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  try {
    const base64 = dataUrl.slice(commaIdx + 1);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const ext = mimeType === 'image/webp' ? 'webp' : mimeType === 'image/png' ? 'png' : 'jpg';
    const stem = originalFileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'image';
    return new File([bytes], `${stem}.${ext}`, { type: mimeType });
  } catch {
    return null;
  }
}

/**
 * Automatically resizes and converts every uploaded image immediately into
 * compact WebP format (with graceful fallback only if the browser lacks WebP encoding)
 * so avatars, covers, and brand assets stay ultra-lightweight.
 */
export async function compressImageForCloud(
  file: File,
  target: 'avatar' | 'cover' | 'brand_logo' | 'brand_icon'
): Promise<CompressedMediaResult | CompressedMediaError> {
  const check = validateMediaFile(file, 'image');
  if (!check.valid) {
    return {
      ok: false,
      errorAr: check.errorAr || 'ملف الصورة غير مدعوم.',
      errorEn: check.errorEn || 'Unsupported image file.',
    };
  }

  try {
    const img = await loadImageFromFile(file);
    const maxLen =
      target === 'cover'
        ? COVER_MAX_DATA_URL_LEN
        : target === 'brand_logo'
          ? BRAND_LOGO_MAX_DATA_URL_LEN
          : target === 'brand_icon'
            ? BRAND_ICON_MAX_DATA_URL_LEN
            : AVATAR_MAX_DATA_URL_LEN;

    let maxW =
      target === 'cover'
        ? 720
        : target === 'brand_logo'
          ? 360
          : target === 'brand_icon'
            ? 192
            : 240;
    let maxH =
      target === 'cover'
        ? 360
        : target === 'brand_logo'
          ? 140
          : target === 'brand_icon'
            ? 192
            : 240;

    // Immediately convert to WebP across all modern browsers (preserves transparency at tiny file size)
    const testWebp = renderToDataUrl(img, 16, 16, 'image/webp', 0.8);
    const isBrandAsset = target === 'brand_logo' || target === 'brand_icon';
    let activeMime: 'image/webp' | 'image/png' | 'image/jpeg' = testWebp.dataUrl.startsWith(
      'data:image/webp;base64,'
    )
      ? 'image/webp'
      : isBrandAsset
        ? 'image/png'
        : 'image/jpeg';

    const qualities = isBrandAsset
      ? [0.84, 0.74, 0.64, 0.52, 0.4]
      : [0.78, 0.68, 0.58, 0.48, 0.38];

    let bestDataUrl = '';
    let bestWidth = 0;
    let bestHeight = 0;

    for (let pass = 0; pass < 3; pass++) {
      for (const q of qualities) {
        const candidate = renderToDataUrl(img, maxW, maxH, activeMime, q);
        if (candidate.dataUrl && candidate.dataUrl.length <= maxLen) {
          bestDataUrl = candidate.dataUrl;
          bestWidth = candidate.width;
          bestHeight = candidate.height;
          break;
        }
      }
      if (bestDataUrl) break;
      maxW = Math.round(maxW * 0.75);
      maxH = Math.round(maxH * 0.75);
    }

    if (!bestDataUrl && activeMime === 'image/png') {
      activeMime = 'image/jpeg';
      for (const q of qualities) {
        const candidate = renderToDataUrl(img, maxW, maxH, activeMime, q);
        if (candidate.dataUrl && candidate.dataUrl.length <= maxLen) {
          bestDataUrl = candidate.dataUrl;
          bestWidth = candidate.width;
          bestHeight = candidate.height;
          break;
        }
      }
    }

    const safeUrl = sanitizeMediaUrl(bestDataUrl, 'image');
    if (!safeUrl || safeUrl.length > maxLen) {
      return {
        ok: false,
        errorAr: 'الصورة كبيرة جداً بعد التحويل إلى WebP. يرجى اختيار صورة أصغر.',
        errorEn: 'Image is still too large after WebP conversion. Try a smaller photo.',
      };
    }

    const approxBytes = Math.round((safeUrl.length * 3) / 4);
    return {
      ok: true,
      dataUrl: safeUrl,
      mimeType: activeMime,
      sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
      width: bestWidth,
      height: bestHeight,
    };
  } catch {
    return {
      ok: false,
      errorAr: 'تعذر قراءة الصورة المختارة. يرجى تجربة صورة بصيغة JPG أو PNG أو WebP.',
      errorEn: 'Could not decode selected image. Please try a JPG, PNG, or WebP file.',
    };
  }
}
