import { useEffect, useRef, useState } from 'react';

// Where each head sits in its own drawing, so we can size it to fit the stem.
const HEAD_BOX = {"poppy":[-39,-39,77,77],"sunflower":[-37,-37,74,74],"daffodil":[-37,-38,77,72],"rose":[-39,-35,77,78],"cosmos":[-35,-32,67,65],"tulip":[-17,-51,34,57],"daisy":[-36,-34,71,69],"peony":[-44,-40,86,85],"dahlia":[-35,-35,70,70],"marigold":[-36,-36,71,72],"lily":[-38,-39,77,76],"ranunculus":[-38,-37,75,74],"zinnia":[-36,-34,72,67],"orchid":[-31,-30,62,61],"lavender":[-10,-66,21,66],"cherry":[-33,-34,68,68]};
const TALL = new Set(['tulip', 'lavender']);

const STEM_H = 98;
const EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)';
const t = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));

// Raindrops: thin falling lines (never dots), spread under the cloud.
const DROPS = Array.from({ length: 12 }, (_, i) => ({ x: -44 + i * 8, y: (i % 3) * 5, d: (i * 0.13).toFixed(2) }));

/**
 * A little plot for a book you're reading. The seedling grows with your
 * progress; when you log more pages a cloud drifts in and it rains, and the
 * plant grows slowly while it does. At 100% it opens into the book's flower.
 */
export default function GrowthPlot({ progress = 0, flower = 'tulip', title = '' }) {
  const p = Math.max(0, Math.min(100, progress)) / 100;
  const [raining, setRaining] = useState(false);
  const prev = useRef(progress);
  const timer = useRef(null);

  useEffect(() => {
    const gained = progress - prev.current;
    prev.current = progress;
    if (gained <= 0) return;
    setRaining(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setRaining(false), 1800 + Math.min(gained, 40) * 45);
  }, [progress]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const stem = t(p, 0.04, 0.7);
  const leafL = t(p, 0.22, 0.5);
  const leafR = t(p, 0.34, 0.6);
  const bud = t(p, 0.55, 0.82);
  const bloom = t(p, 0.9, 1);
  const topY = -STEM_H * stem;

  const [bx, by, bw, bh] = HEAD_BOX[flower] || [-34, -34, 68, 68];
  const headScale = (TALL.has(flower) ? 66 : 54) / Math.max(bw, bh);

  const grow = `transform 2.6s ${EASE}, opacity 1.6s ${EASE}`;

  return (
    <svg viewBox="0 0 360 190" className="block w-full h-auto rounded-xl" role="img" aria-label={`${title ? `${title}: ` : ''}${Math.round(p * 100)}% grown`}>
      <defs>
        <linearGradient id="gp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#DCEBE6" />
          <stop offset="1" stopColor="#F1F7F3" />
        </linearGradient>
      </defs>
      <rect width="360" height="190" fill="url(#gp-sky)" />
      <path d="M0 160 C60 152 120 158 180 156 C240 154 300 150 360 158 V190 H0Z" fill="#4A3F36" />
      <path d="M0 160 C60 152 120 158 180 156 C240 154 300 150 360 158 V163 C300 155 240 159 180 161 C120 163 60 157 0 166Z" fill="#6B5B4E" opacity=".55" />

      <g transform="translate(180 158)">
        <path d="M0 0 C0 -20 -3 -45 1 -98" fill="none" stroke="#3F7D58" strokeWidth="3" strokeLinecap="round" pathLength="1" strokeDasharray="1" style={{ strokeDashoffset: 1 - stem, transition: `stroke-dashoffset 2.6s ${EASE}` }} />
        <g style={{ transform: `scale(${leafL})`, transformOrigin: '-1px -24px', opacity: leafL > 0 ? 1 : 0, transition: grow }}>
          <path d="M-1 -24 C-17 -24 -30 -34 -34 -46 C-20 -46 -7 -38 -1 -24Z" fill="#5FA06F" />
        </g>
        <g style={{ transform: `scale(${leafR})`, transformOrigin: '0px -44px', opacity: leafR > 0 ? 1 : 0, transition: grow }}>
          <path d="M0 -44 C16 -44 29 -53 33 -66 C18 -66 6 -58 0 -44Z" fill="#6DAE7D" />
        </g>
        <g style={{ transform: `translate(1px, ${topY + 3}px) scale(${(0.35 + 0.65 * bud) * (1 - bloom)})`, transformOrigin: '0 0', opacity: bud > 0 && bloom < 1 ? 1 - bloom : 0, transition: grow }}>
          <path d="M0 4C-6 4 -8 -5 -6 -14C-4 -20 4 -20 6 -14C8 -5 6 4 0 4Z" fill="#8FC79A" stroke="#3F7D58" strokeWidth=".5" />
          <path d="M0 4C-3 -2 -2.5 -12 0 -19C2.5 -12 3 -2 0 4Z" fill="#F58C7A" opacity=".75" />
        </g>
        <g style={{ transform: `translate(1px, ${topY + 4}px) scale(${bloom * headScale})`, transformOrigin: '0 0', opacity: bloom, transition: grow }}>
          <g transform={`translate(${-(bx + bw / 2)} ${TALL.has(flower) ? 0 : -(by + bh / 2) + 0})`}>
            <use href={`#pp-${flower}-h`} />
          </g>
        </g>
      </g>

      <g style={{ transform: raining ? 'translate(0,0)' : 'translate(-170px,0)', opacity: raining ? 1 : 0, transition: 'transform 1.4s cubic-bezier(0.22,0.61,0.36,1), opacity 0.9s' }}>
        <path transform="translate(24 0)" d="M130 52 C118 52 112 42 120 35 C120 23 138 18 148 26 C154 14 178 14 184 30 C200 28 208 44 194 52Z" fill="#fff" stroke="#C3CFDC" strokeWidth="1" opacity=".95" />
        <g className={raining ? 'gp-rain' : ''} transform="translate(180 0)">
          {DROPS.map((d) => (
            <line key={d.x} className="gp-drop" x1={d.x} y1={d.y + 58} x2={d.x - 1.5} y2={d.y + 70} style={{ animationDelay: `${d.d}s` }} />
          ))}
        </g>
      </g>
    </svg>
  );
}
