import { compressImageForCloud, dataUrlToUploadFile } from './mediaCompression';
import { sanitizeMediaUrl, sanitizeSlug } from './urlSecurity';

export interface CloudinaryConfigInput {
  cloudName?: string;
  uploadPreset?: string;
  baseFolder?: string;
}

export interface MediaUploadOutcome {
  ok: boolean;
  url?: string;
  storage: 'cloudinary' | 'firestore_compressed';
  folder?: string;
  sizeKb?: number;
  errorAr?: string;
  errorEn?: string;
  errorTr?: string;
}

function sanitizeCloudinaryId(raw: string | undefined, maxLen = 80): string {
  return (raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
}

function sanitizeCloudinaryFolder(raw: string | undefined): string {
  const cleaned = (raw || 'linkin-pro')
    .trim()
    .replace(/[^a-zA-Z0-9_/-]/g, '')
    .replace(/\/+/g, '/')
    .replace(/^\/|\/$/g, '');
  return cleaned.slice(0, 100) || 'linkin-pro';
}

/**
 * First converts every uploaded image immediately into a compact WebP asset
 * at display-appropriate dimensions (avatars <= 240px, covers <= 720px),
 * then uploads the lightweight WebP file directly to Cloudinary (when configured)
 * or stores the compact WebP data URL cleanly in Firestore without any server storage.
 */
export async function uploadOrCompressProfileImage(
  file: File,
  opts: {
    target: 'avatar' | 'cover';
    slug?: string;
    scope?: 'tenants' | 'templates';
    cloudinary?: CloudinaryConfigInput;
  }
): Promise<MediaUploadOutcome> {
  const compressed = await compressImageForCloud(file, opts.target);
  if (!compressed.ok) {
    return {
      ok: false,
      storage: 'firestore_compressed',
      errorAr: compressed.errorAr,
      errorEn: compressed.errorEn,
      errorTr: 'Görsel WebP formatına dönüştürülemedi. Lütfen daha küçük bir görsel seçin.',
    };
  }

  const cloudName = sanitizeCloudinaryId(opts.cloudinary?.cloudName);
  const uploadPreset = sanitizeCloudinaryId(opts.cloudinary?.uploadPreset);
  const baseFolder = sanitizeCloudinaryFolder(opts.cloudinary?.baseFolder);
  const safeSlug = sanitizeSlug(opts.slug || 'shared', 'shared');
  const scopeFolder = opts.scope === 'templates' ? 'templates' : 'tenants';
  const targetFolder = `${baseFolder}/${scopeFolder}/${safeSlug}/${opts.target}`.slice(0, 160);

  if (cloudName && uploadPreset) {
    try {
      const webpFile = dataUrlToUploadFile(compressed.dataUrl, file.name, compressed.mimeType);
      if (webpFile) {
        const formData = new FormData();
        formData.append('file', webpFile);
        formData.append('upload_preset', uploadPreset);
        formData.append('folder', targetFolder);

        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
          {
            method: 'POST',
            body: formData,
          }
        );

        if (response.ok) {
          const json = (await response.json()) as { secure_url?: string; bytes?: number };
          const safeUrl = sanitizeMediaUrl(json.secure_url || '', 'image');
          if (safeUrl) {
            const kb = json.bytes
              ? Math.max(1, Math.round(json.bytes / 1024))
              : compressed.sizeKb;
            return {
              ok: true,
              url: safeUrl,
              storage: 'cloudinary',
              folder: targetFolder,
              sizeKb: kb,
            };
          }
        }
      }
    } catch {
      // Fall back to the already-compressed WebP data URL if Cloudinary upload fails
    }
  }

  return {
    ok: true,
    url: compressed.dataUrl,
    storage: 'firestore_compressed',
    sizeKb: compressed.sizeKb,
  };
}
