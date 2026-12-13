import { useEffect, useState } from 'react';
import { addPhotos, deletePhoto } from '../../db/repo';
import { makePhoto } from '../../domain/photo';
import type { DateKey, Photo } from '../../domain/types';
import { useObjectUrl } from '../../hooks/useObjectUrl';
import { useToast } from '../../hooks/useToast';
import { Icon } from '../Icon';

export function PhotoStrip({ date, photos }: { date: DateKey; photos: Photo[] }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    let ok = 0;
    for (const f of Array.from(files)) {
      try {
        // 한 장씩 처리해 큰 사진 여러 장도 메모리가 넘치지 않게
        await addPhotos([await makePhoto(f, date)]);
        ok++;
      } catch {
        toast(`'${f.name}'은(는) 넣지 못했어요.`);
      }
    }
    setBusy(false);
    if (ok) toast(`사진 ${ok}장을 넣었어요`);
  };

  return (
    <>
      <div className="photo-strip" aria-label="오늘의 사진">
        {photos.map((p, i) => <Thumb key={p.id} photo={p} onClick={() => setOpen(i)} />)}
        <label className="photo-add" title="사진 추가" aria-busy={busy}>
          {busy ? <span className="small">넣는 중</span> : <Icon name="camera" size={22} />}
          <input type="file" accept="image/*" multiple disabled={busy}
            onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} aria-label="사진 추가" />
        </label>
        {photos.length === 0 && !busy && <span className="muted small">사진을 넣으면 달력에도 보여요</span>}
      </div>
      {open != null && photos[open] && (
        <Lightbox
          photos={photos}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
          onDelete={async (p) => {
            if (!confirm('이 사진을 지울까요?')) return;
            await deletePhoto(p.id);
            setOpen(photos.length <= 1 ? null : Math.max(0, Math.min(open, photos.length - 2)));
          }}
        />
      )}
    </>
  );
}

function Thumb({ photo, onClick }: { photo: Photo; onClick: () => void }) {
  const url = useObjectUrl(photo.thumb);
  return (
    <button className="photo-thumb" onClick={onClick} aria-label="사진 크게 보기">
      {url && <img src={url} alt="" draggable={false} />}
    </button>
  );
}

function Lightbox({ photos, index, onIndex, onClose, onDelete }: {
  photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void; onDelete: (p: Photo) => void;
}) {
  const photo = photos[index];
  const url = useObjectUrl(photo.blob);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
      if (e.key === 'ArrowRight' && index < photos.length - 1) onIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, photos.length, onClose, onIndex]);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="사진 보기" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {url && <img src={url} alt="" />}
      <div className="row">
        <button className="btn" disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="이전 사진"><Icon name="left" size={18} /></button>
        <span className="small">{index + 1} / {photos.length}</span>
        <button className="btn" disabled={index === photos.length - 1} onClick={() => onIndex(index + 1)} aria-label="다음 사진"><Icon name="right" size={18} /></button>
        <button className="btn btn-danger" onClick={() => onDelete(photo)}><Icon name="trash" size={16} />삭제</button>
        <button className="btn" onClick={onClose}>닫기</button>
      </div>
    </div>
  );
}
