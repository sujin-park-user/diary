import { newId } from './time';
import type { DateKey, Photo } from './types';

export const PHOTO_MAX = 1600;
export const THUMB_MAX = 240;
const QUALITY = 0.85;

async function resize(bitmap: ImageBitmap, maxSide: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('사진을 변환하지 못했어요.'))), 'image/jpeg', QUALITY),
  );
}

/** 파일 하나 → 본 사진(1600px) + 썸네일(240px) */
export async function makePhoto(file: File, date: DateKey): Promise<Photo> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  try {
    const blob = await resize(bitmap, PHOTO_MAX);
    const thumb = await resize(bitmap, THUMB_MAX);
    return { id: newId(), date, blob, thumb, createdAt: Date.now() };
  } finally {
    bitmap.close();
  }
}
