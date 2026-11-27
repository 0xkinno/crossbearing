import { useEffect, useRef, useState } from "react";
import { FULL, type Crop } from "../ai/jpeg.ts";

/** Camera or file, then a crop frame around the date line. */
export function Capture({ onUse, busy, label = "Photograph the label" }: { onUse: (photo: Blob, crop: Crop) => void; busy: boolean; label?: string }) {
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [crop, setCrop] = useState<Crop>(FULL);
  const frame = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  const point = (e: React.PointerEvent) => {
    const r = frame.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  return (
    <div className="capture">
      <label className="drop">
        <span>{photo ? "Take another" : label}</span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setCrop(FULL);
            setPhoto({ blob: f, url: URL.createObjectURL(f) });
            e.target.value = "";
          }}
        />
      </label>
      {photo && (
        <>
          <div
            className="cropper"
            ref={frame}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              from.current = point(e);
            }}
            onPointerMove={(e) => {
              if (!from.current) return;
              const p = point(e);
              const c = { x: Math.min(p.x, from.current.x), y: Math.min(p.y, from.current.y), w: Math.abs(p.x - from.current.x), h: Math.abs(p.y - from.current.y) };
              if (c.w > 0.08 && c.h > 0.08) setCrop(c);
            }}
            onPointerUp={() => (from.current = null)}
          >
            <img src={photo.url} alt="The photograph to be read" draggable={false} />
            <div className="cropframe" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }} />
          </div>
          <p className="micro">Drag across the date line to crop, or read the whole photo.</p>
          <p className="row">
            <button type="button" className="button" disabled={busy} onClick={() => onUse(photo.blob, crop)}>
              {busy ? "Reading" : "Read this label"}
            </button>
            <button type="button" className="linkish" onClick={() => setCrop(FULL)}>
              Whole photo
            </button>
          </p>
        </>
      )}
    </div>
  );
}
