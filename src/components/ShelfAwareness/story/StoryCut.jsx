import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { X, ChevronLeft, ChevronRight } from '../../ui/icons';
import { shareImage } from '../../../lib/share';
import { buildDeck } from './render';
import './storyCut.css';

// The cards are laid out on one fixed canvas, then scaled to fit the screen, so they look the same everywhere.
const BASE_W = 400;
const BASE_H = 711;

function useFitScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    function fit() {
      const wide = window.innerWidth >= 768;
      const w = window.innerWidth - (wide ? 160 : 24);
      const h = window.innerHeight - (wide ? 64 : 24);
      setScale(Math.max(0.5, Math.min(w / BASE_W, h / BASE_H, 1.6)));
    }
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return scale;
}

const slug = (s) => String(s || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// <use href="#hd-..."> points at drawings outside the card, which an image export can't follow.
// Copy each referenced drawing into the clone so the picture comes out whole.
function inlineUses(root) {
  root.querySelectorAll('use').forEach((u) => {
    const id = (u.getAttribute('href') || u.getAttribute('xlink:href') || '').replace('#', '');
    const src = id && document.getElementById(id);
    if (!src) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = src.innerHTML;
    u.replaceWith(g);
  });
}

async function cardToPng(el) {
  // offsetWidth/Height are the card's own size, before the on-screen scaling.
  const rect = { width: el.offsetWidth, height: el.offsetHeight };
  const wrap = document.createElement('div');
  wrap.className = 'sc sc-still';
  wrap.style.cssText = `position:fixed;left:-10000px;top:0;width:${rect.width}px;height:${rect.height}px;`;
  const clone = el.cloneNode(true);
  clone.style.animation = 'none';
  clone.querySelectorAll('.shp,.dacts,.prog').forEach((n) => n.remove());
  inlineUses(clone);
  wrap.appendChild(clone);
  document.body.appendChild(wrap);
  try {
    return await toPng(wrap, { pixelRatio: 3, cacheBust: false });
  } finally {
    wrap.remove();
  }
}

function countUp(host) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  host.querySelectorAll('.bn .n,.stb b').forEach((e) => {
    const m = e.textContent.match(/^(\d[\d,]*)(.*)$/);
    if (!m) return;
    const to = Number(m[1].replace(/,/g, ''));
    const suffix = m[2];
    if (to < 2) return;
    const big = m[1].includes(',');
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 800);
      const v = Math.round(to * (1 - (1 - p) ** 3));
      e.textContent = (big ? v.toLocaleString('en-US') : v) + suffix;
      if (p < 1 && e.isConnected) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/** The tap-through "Year in Bloom" story. All of it is drawn from the data in `data`. */
export default function StoryCut({ data, startAtEnd = false, onClose }) {
  const deck = useMemo(() => buildDeck(data), [data]);
  const last = deck.slides.length - 1;
  const [cur, setCur] = useState(startAtEnd ? last : 0);
  const [, force] = useState(0);
  const [note, setNote] = useState('');
  const host = useRef(null);
  const scale = useFitScale();
  const noteTimer = useRef(null);

  const html = useMemo(() => deck.render(cur), [deck, cur]);
  const goNext = useCallback(() => setCur((c) => Math.min(c + 1, last)), [last]);
  const goPrev = useCallback(() => setCur((c) => Math.max(c - 1, 0)), []);

  // A card with more words than fits gets a little tighter, in steps, rather than being cut off.
  useLayoutEffect(() => {
    const card = host.current?.querySelector('.card');
    const cb = card?.querySelector('.cb');
    if (!card || !cb) return;
    for (const step of ['tight1', 'tight2', 'tight3']) {
      if (cb.scrollHeight <= cb.clientHeight + 1) break;
      card.classList.add(step);
    }
  }, [html]);

  useEffect(() => {
    if (host.current) countUp(host.current);
  }, [html]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, onClose]);

  useEffect(() => () => clearTimeout(noteTimer.current), []);

  function say(msg) {
    setNote(msg);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(''), 2600);
  }

  async function exportCard(el, name, mode) {
    try {
      const url = await cardToPng(el);
      if (mode === 'save') {
        const a = document.createElement('a');
        a.download = `${name}.png`;
        a.href = url;
        a.click();
        say('Saved to your device.');
      } else {
        const r = await shareImage(url, `${name}.png`, 'My year in books');
        if (r === 'saved') say('Saved to your device.');
      }
    } catch (err) {
      console.warn('[Petal & Page] Could not make that image:', err?.message || err);
      say('Could not make an image of that card.');
    }
  }

  function onHostClick(e) {
    const tab = e.target.closest('.tabs button');
    if (tab) {
      const s = deck.slides[cur];
      s.tab = tab.dataset.t;
      const ch = host.current.querySelector('.ch');
      if (ch && s.list) ch.innerHTML = s.list(s.tab);
      force((n) => n + 1);
      return;
    }
    const shareCard = e.target.closest('[data-sh]');
    if (shareCard) {
      const card = host.current.querySelector('.card');
      exportCard(card, `petal-and-page-${slug(deck.slides[cur].t)}`, 'share');
      return;
    }
    if (e.target.closest('#sh')) exportCard(host.current.querySelector('.ocard'), 'petal-and-page-summary', 'share');
    if (e.target.closest('#sv')) exportCard(host.current.querySelector('.ocard'), 'petal-and-page-summary', 'save');
  }

  return (
    <div className="sc fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-8" style={{ background: '#0F1A14' }}>
      <button onClick={onClose} className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 p-1.5 text-white/75 hover:text-white" aria-label="Close">
        <X className="w-6 h-6" />
      </button>

      <button
        onClick={goPrev}
        disabled={cur === 0}
        className="hidden md:flex absolute left-8 top-1/2 -translate-y-1/2 text-white/70 hover:text-white disabled:opacity-20"
        aria-label="Previous card"
      >
        <ChevronLeft className="w-8 h-8" />
      </button>

      <div style={{ width: BASE_W * scale, height: BASE_H * scale, flex: 'none' }}>
      <div className="deck" style={{ width: BASE_W, height: BASE_H, maxWidth: 'none', aspectRatio: 'auto', transform: `scale(${scale})`, transformOrigin: '0 0' }}>
        {/* Tap zones sit under the card; the card itself lets taps through except on its buttons. */}
        <button type="button" className="absolute left-0 top-0 h-full w-1/3" style={{ zIndex: 4 }} aria-label="Previous card" onClick={goPrev} />
        <button type="button" className="absolute right-0 top-0 h-full w-2/3" style={{ zIndex: 4 }} aria-label="Next card" onClick={goNext} />
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div ref={host} style={{ display: 'contents' }} onClick={onHostClick} dangerouslySetInnerHTML={{ __html: html }} />
      </div>
      </div>

      <button
        onClick={goNext}
        disabled={cur === last}
        className="hidden md:flex absolute right-8 top-1/2 -translate-y-1/2 text-white/70 hover:text-white disabled:opacity-20"
        aria-label="Next card"
      >
        <ChevronRight className="w-8 h-8" />
      </button>

      {note && (
        <div id="toast" role="status">
          {note}
        </div>
      )}
    </div>
  );
}
