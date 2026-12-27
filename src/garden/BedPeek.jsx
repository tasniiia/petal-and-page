import { useMemo } from 'react';
import { HEAD_SCALE } from './topArt';
import { layoutBed } from './TopGarden';

// A close-up of the same flower bed the app draws, planted the same way, for the front page.
const KINDS = ['poppy', 'peony', 'daisy', 'cornflower', 'sunflower', 'pansy', 'lily', 'cosmos', 'rose', 'marigold', 'orchid', 'daffodil'];
const BED = { x: -14, y: -14, w: 508, h: 268, k: 1 };

export default function BedPeek() {
  const plants = useMemo(() => layoutBed(Array.from({ length: 46 }, (_, i) => ({ key: `peek-${i}`, flower: KINDS[(i * 5) % KINDS.length], rating: 3 + (i % 3) })), BED, 46), []);
  return (
    <svg viewBox="0 0 480 240" className="block w-full rounded-2xl mb-8" style={{ background: '#9C7853' }} aria-hidden="true">
      {plants.map((p) => (
        <g key={`l${p.idx}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(p.sz * p.ls).toFixed(2)}) rotate(${p.lrot || 0})`}>
          <use href={`#lv-${p.flower}`} />
        </g>
      ))}
      {plants.map((p) => (
        <g key={`h${p.idx}`} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(0)}) scale(${(p.sz * (HEAD_SCALE[p.flower] || 1)).toFixed(2)})`}>
          <use href={`#hd-${p.flower}`} />
        </g>
      ))}
    </svg>
  );
}
