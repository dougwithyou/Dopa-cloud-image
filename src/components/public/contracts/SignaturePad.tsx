'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

export interface SignaturePadHandle {
  isEmpty: () => boolean;
  getDataUrl: () => string | null;
  clear: () => void;
}

/**
 * Recuadro para firmar con el dedo o el mouse (sin dependencias). Exporta la
 * firma recortada a PNG, para que no quede una marca diminuta en el PDF.
 */
export const SignaturePad = forwardRef<SignaturePadHandle, { className?: string; placeholder: string }>(function SignaturePad(
  { className, placeholder },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  // Ajusta el lienzo a su tamaño en pantalla y a la densidad de píxeles.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.max(1, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#221c17';
  }, []);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = point(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && last.current) {
      ctx.beginPath();
      ctx.arc(last.current.x, last.current.y, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = '#221c17';
      ctx.fill();
    }
    setEmpty(false);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || !last.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    const p = point(e);
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  }

  function end() {
    drawing.current = false;
    last.current = null;
  }

  useImperativeHandle(ref, () => ({
    isEmpty: () => empty,
    getDataUrl: () => {
      const canvas = canvasRef.current;
      if (!canvas || empty) return null;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      const { width, height } = canvas;
      const pixels = ctx.getImageData(0, 0, width, height).data;
      let minX = width, minY = height, maxX = -1, maxY = -1;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (pixels[(y * width + x) * 4 + 3] > 0) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) return null;
      const pad = 8;
      const w = Math.min(width, maxX - minX + 1 + pad * 2);
      const h = Math.min(height, maxY - minY + 1 + pad * 2);
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      out.getContext('2d')?.drawImage(canvas, Math.max(0, minX - pad), Math.max(0, minY - pad), w, h, 0, 0, w, h);
      return out.toDataURL('image/png');
    },
    clear: () => {
      const canvas = canvasRef.current;
      canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
      setEmpty(true);
    },
  }));

  return (
    <div className={cn('relative overflow-hidden rounded-md border border-ink/20 bg-white', className)}>
      <canvas
        ref={canvasRef}
        className="block h-40 w-full touch-none"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={end}
      />
      {empty ? (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-body text-sm text-ink/30">{placeholder}</span>
      ) : null}
    </div>
  );
});
