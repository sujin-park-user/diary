import { db, TABLES } from '../db/db';

const APP = 'auto-diary';
const VERSION = 1;

interface BackupFile {
  app: string;
  version: number;
  exportedAt: string;
  data: Record<string, unknown[]>;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(url: string): Promise<Blob> {
  return (await fetch(url)).blob();
}

export async function exportBackup(): Promise<Blob> {
  const data: Record<string, unknown[]> = {};
  for (const name of TABLES) data[name] = await db.table(name).toArray();
  data.photos = await Promise.all(
    (data.photos as { blob: Blob; thumb: Blob }[]).map(async (p) => ({
      ...p,
      blob: await blobToDataUrl(p.blob),
      thumb: await blobToDataUrl(p.thumb),
    })),
  );
  const file: BackupFile = { app: APP, version: VERSION, exportedAt: new Date().toISOString(), data };
  return new Blob([JSON.stringify(file)], { type: 'application/json' });
}

export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `diary-backup-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}.json`;
}

/** 잘못된 파일이면 예외를 던지고 기존 데이터는 그대로 둔다. */
export async function importBackup(text: string) {
  let file: BackupFile;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('백업 파일을 읽을 수 없어요.');
  }
  if (file?.app !== APP || typeof file.version !== 'number' || !file.data) {
    throw new Error('이 다이어리의 백업 파일이 아니에요.');
  }
  if (file.version > VERSION) throw new Error('더 새로운 버전에서 만든 백업이에요.');

  const photos = await Promise.all(
    ((file.data.photos ?? []) as { blob: string; thumb: string }[]).map(async (p) => ({
      ...p,
      blob: await dataUrlToBlob(p.blob),
      thumb: await dataUrlToBlob(p.thumb),
    })),
  );

  await db.transaction('rw', TABLES.map((n) => db.table(n)), async () => {
    for (const name of TABLES) {
      await db.table(name).clear();
      const rows = name === 'photos' ? photos : ((file.data[name] ?? []) as object[]);
      if (rows.length) await db.table(name).bulkAdd(rows);
    }
  });
}
