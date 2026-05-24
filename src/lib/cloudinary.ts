import imageCompression from "browser-image-compression";

/**
 * Cloudinary URL transforms — insert transform params into a Cloudinary URL.
 * Original file is never modified; transforms happen on Cloudinary's edge servers.
 */

/** Get a thumbnail URL for grid display */
export function thumbnailUrl(url: string, width = 600): string {
  return insertTransform(url, `w_${width},c_limit,q_auto,f_auto`);
}

/** Get an optimized URL for full-screen viewing */
export function optimizedUrl(url: string): string {
  return insertTransform(url, "q_auto,f_auto");
}

/** Insert Cloudinary transform params into a URL */
function insertTransform(url: string, transform: string): string {
  if (!url || !url.includes("res.cloudinary.com")) return url;
  // URL format: .../upload/v123/folder/file.png
  // Insert transforms: .../upload/TRANSFORMS/v123/folder/file.png
  return url.replace("/upload/", `/upload/${transform}/`);
}

/**
 * Compress an image file in the browser before uploading.
 * Uses best-practice settings that keep visual quality high.
 *
 * - Max dimension: 4096px (preserves poster-quality detail)
 * - Target size: 4MB (good balance for web)
 * - Quality: ~85% (visually indistinguishable from original)
 * - Preserves EXIF orientation
 */
export async function compressImage(
  file: File
): Promise<{ compressed: File; savedBytes: number; skipped: boolean }> {
  // Only compress images (not video, not raw files)
  if (!file.type.startsWith("image/")) {
    return { compressed: file, savedBytes: 0, skipped: true };
  }

  // Don't compress SVGs or very small files (under 500KB)
  if (file.type === "image/svg+xml" || file.size < 500 * 1024) {
    return { compressed: file, savedBytes: 0, skipped: true };
  }

  // Don't compress GIFs (would lose animation)
  if (file.type === "image/gif") {
    return { compressed: file, savedBytes: 0, skipped: true };
  }

  const compressed = await imageCompression(file, {
    maxSizeMB: 4,
    maxWidthOrHeight: 4096,
    useWebWorker: true,
    preserveExif: true,
    initialQuality: 0.85,
    fileType: file.type as "image/jpeg" | "image/png" | "image/webp",
  });

  const savedBytes = file.size - compressed.size;

  // If compression didn't help much (< 10% savings), use original
  if (savedBytes < file.size * 0.1) {
    return { compressed: file, savedBytes: 0, skipped: true };
  }

  // Preserve original filename
  const result = new File([compressed], file.name, { type: compressed.type });
  return { compressed: result, savedBytes, skipped: false };
}
