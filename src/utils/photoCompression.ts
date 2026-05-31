/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const MAX_PHOTO_SIZE_MB = 800 / 1024;
const MAX_THUMBNAIL_SIZE_MB = 120 / 1024;

function buildJpegFileName(fileName: string) {
  const withoutExtension = fileName.replace(/\.[^/.]+$/, '');
  return `${withoutExtension || 'foto-inspeksi'}.jpg`;
}

export async function compressInspectionPhoto(file: File) {
  const { default: imageCompression } = await import('browser-image-compression');
  const compressedFile = await imageCompression(file, {
    maxSizeMB: MAX_PHOTO_SIZE_MB,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/jpeg',
    initialQuality: 0.86
  });
  const thumbnailFile = await imageCompression(compressedFile, {
    maxSizeMB: MAX_THUMBNAIL_SIZE_MB,
    maxWidthOrHeight: 360,
    useWebWorker: true,
    fileType: 'image/jpeg',
    initialQuality: 0.72
  });

  return {
    fileBlob: compressedFile as Blob,
    thumbnailBlob: thumbnailFile as Blob,
    fileName: buildJpegFileName(file.name)
  };
}

export function createPhotoObjectUrl(blob: Blob) {
  return URL.createObjectURL(blob);
}

export function revokePhotoObjectUrl(url?: string) {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}
