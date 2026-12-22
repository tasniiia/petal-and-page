import { useEffect, useState } from 'react';
import { LEAVES } from './topArt';
// Matches STEM_HEIGHTS in flowerArt.js; kept here so this file doesn't pull the art in eagerly.
const STEM_HEIGHTS = [88, 128, 168, 204];

// The flower drawings are big, so they load after first paint. Until they
// arrive, <Flower> renders nothing and the garden shows bare soil.
let artPromise = null;
export function loadArt() {
  if (!artPromise) artPromise = import('./flowerArt');
  return artPromise;
}

export function useFlowerArt() {
  const [mod, setMod] = useState(null);
  useEffect(() => {
    let live = true;
    loadArt().then((m) => live && setMod(m));
    return () => {
      live = false;
    };
  }, []);
  return mod;
}

/** One hidden <svg> holding every plant, so any number of <use> tags can reuse them. */
export default function FlowerDefs() {
  const mod = useFlowerArt();
  if (!mod) return null;
  const html = Object.entries(mod.ART)
    .map(([id, a]) => a.p.map((m, i) => `<g id="pp-${id}-${i}">${m}</g>`).join('') + `<g id="pp-${id}-card">${a.c}</g><g id="pp-${id}-h">${a.h}</g>`)
    .join('');
  // Raw heads (-30..30 box) used by Year in Bloom and the bouquets.
  const heads = Object.entries(mod.HEADS || {})
    .map(([id, g]) => `<g id="hd-${id}">${g}</g>`)
    .join('');
  // Leaf rosettes for the top-down garden.
  const leaves = Object.entries(LEAVES)
    .map(([id, g]) => `<g id="lv-${id}">${g}</g>`)
    .join('');
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs dangerouslySetInnerHTML={{ __html: html + heads + leaves }} />
    </svg>
  );
}

export function bucketForPages(pages) {
  const h = 84 + (Math.min(Math.max(pages || 320, 160), 640) - 160) / 480 * 118;
  return Math.min(STEM_HEIGHTS.length - 1, Math.max(0, Math.round((h - 88) / 38.7)));
}

/** A small flower (the card-size drawing) for legends and settings. */
export function FlowerIcon({ id, size = 40, className = '' }) {
  return (
    <svg viewBox="-50 -140 100 150" width={size * 0.8} height={size} className={className} aria-hidden="true">
      <use href={`#pp-${id}-card`} />
    </svg>
  );
}
