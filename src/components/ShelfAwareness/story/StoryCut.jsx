import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { X, ChevronLeft, ChevronRight } from '../../ui/icons';
import { loadCovers } from '../../../lib/covers';
import { appLinks, canShareFiles, copyImage, downloadImage, shareImage } from '../../../lib/share';
import { validBirthYear } from './gardenStats';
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

// The image maker copies each element's look into the picture, but skips parts of drawings (SVG text and shapes),
// so anything styled by a class loses its colour and font. This writes those looks onto the drawing itself.
function inlineSvgStyles(root) {
  const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'opacity', 'font-family', 'font-size', 'font-weight', 'letter-spacing'];
  root.querySelectorAll('svg [class]').forEach((n) => {
    const cs = getComputedStyle(n);
    props.forEach((p) => n.style.setProperty(p, cs.getPropertyValue(p)));
  });
}

async function cardToPng(source) {
  // The summary sits in a frame with buttons under it; the picture is just the card itself.
  const el = source.classList?.contains('ocard') ? source.querySelector('.rc') || source : source;
  // offsetWidth/Height are the card's own size, before the on-screen scaling.
  const rect = { width: el.offsetWidth, height: el.offsetHeight };
  // The picture is taken of an inner box. Only the outer box sits off-screen: if the box being photographed
  // were itself positioned off-screen, the picture would come out blank.
  const park = document.createElement('div');
  park.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none;';
  const wrap = document.createElement('div');
  wrap.className = 'sc sc-still';
  wrap.style.cssText = `position:relative;width:${rect.width}px;height:${rect.height}px;`;
  const clone = el.cloneNode(true);
  clone.style.animation = 'none';
  clone.querySelectorAll('[data-final]').forEach((n) => { n.textContent = n.dataset.final; }); // shared mid-count, it still shows the real number
  clone.querySelectorAll('.shp,.dacts,.prog').forEach((n) => n.remove());
  inlineUses(clone);
  wrap.appendChild(clone);
  park.appendChild(wrap);
  document.body.appendChild(park);
  // A picture can't scroll: keep the rows that fit whole, and say how many more there are.
  wrap.querySelectorAll('.scl').forEach((list) => {
    const hint = list.parentElement.querySelector('.mo');
    if (hint && list.scrollHeight > list.clientHeight + 2) {
      hint.hidden = false;
      hint.textContent = 'and more'; // holds its line while the rows are measured
    }
    const floor = list.getBoundingClientRect().bottom + 1;
    const rows = [...list.children];
    const extra = rows.filter((n) => n.getBoundingClientRect().bottom > floor);
    extra.forEach((n) => n.remove());
    if (hint) hint.textContent = extra.length ? `and ${extra.length} more` : '';
  });
  inlineSvgStyles(wrap);
  try {
    // Fonts and drawings can trip the first attempt (Safari especially), so retry, then retry without embedding fonts.
    const opts = { pixelRatio: 3, cacheBust: false };
    try {
      return await toPng(wrap, opts);
    } catch {
      try {
        return await toPng(wrap, opts);
      } catch {
        return await toPng(wrap, { ...opts, skipFonts: true });
      }
    }
  } finally {
    park.remove();
  }
}

// Numbers count along with what the scene is showing. The finished text is kept in data-final, for shared images.
//   data-count: runs from 0 over data-ms, starting at data-at    data-steps: jumps to each value at its moment
function playNumbers(host) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const pay = parseFloat(host.querySelector('.cb')?.style.getPropertyValue('--pay')) || 0;
  const jobs = [];
  host.querySelectorAll('[data-count],.stb b').forEach((e) => {
    const m = e.textContent.match(/^(\d[\d,]*)(.*)$/);
    const to = m ? Number(m[1].replace(/,/g, '')) : 0;
    if (to < 2) return;
    const at = Number(e.dataset.at ?? pay);
    const ms = Number(e.dataset.ms ?? 700);
    const show = (v) => (m[1].includes(',') ? v.toLocaleString('en-US') : v) + m[2];
    jobs.push({ e, end: at + ms, first: show(0), text: (t) => { const p = Math.max(0, Math.min(1, (t - at) / ms)); return show(Math.round(to * (e.dataset.linear ? p : 1 - (1 - p) ** 3))); } });
  });
  host.querySelectorAll('[data-steps]').forEach((e) => {
    const list = e.dataset.steps.split(',').map((x) => x.split(':').map(Number));
    if (!list.length) return;
    jobs.push({ e, end: list[list.length - 1][0], first: '0', text: (t) => String(list.reduce((v, [at, n]) => (t >= at ? n : v), 0)) });
  });
  jobs.forEach((j) => {
    j.e.dataset.final = j.e.textContent;
    j.e.textContent = j.first;
  });
  const t0 = performance.now();
  const tick = (now) => {
    let busy = false;
    jobs.forEach((j) => {
      if (j.done || !j.e.isConnected) return;
      const t = now - t0;
      j.done = t >= j.end;
      busy = busy || !j.done;
      const v = j.done ? j.e.dataset.final : j.text(t);
      if (j.e.textContent !== v) j.e.textContent = v;
    });
    if (busy) requestAnimationFrame(tick);
  };
  if (jobs.length) requestAnimationFrame(tick);
}

/** The tap-through "Year in Bloom" story. All of it is drawn from the data in `data`. */
export default function StoryCut({ data, startAtEnd = false, onClose, onBirthYear }) {
  // Covers for the books the cards show. They arrive a moment after the cards open; a book with none keeps its flower.
  const [covers, setCovers] = useState({});
  useEffect(() => {
    let live = true;
    const books = [
      data.jump?.from.book,
      data.jump?.to.book,
      ...(data.fastest?.items || []).map((i) => i.book),
    ];
    loadCovers(books).then((c) => live && setCovers(c));
    return () => {
      live = false;
    };
  }, [data]);
  const deck = useMemo(() => buildDeck({ ...data, covers }), [data, covers]);
  const last = deck.slides.length - 1;
  const [cur, setCur] = useState(startAtEnd ? last : 0);
  const [, force] = useState(0);
  const [note, setNote] = useState('');
  const [sheet, setSheet] = useState(null); // { url, name } while the share sheet is open
  const host = useRef(null);
  const scale = useFitScale();
  const noteTimer = useRef(null);
  const sheetRef = useRef(null);
  sheetRef.current = sheet;

  const html = useMemo(() => deck.render(cur), [deck, cur]);
  const [dir, setDir] = useState(1); // which way the reader is heading, so words arrive from that side
  const goNext = useCallback(() => { setDir(1); setCur((c) => Math.min(c + 1, last)); }, [last]);
  const goPrev = useCallback(() => { setDir(-1); setCur((c) => Math.max(c - 1, 0)); }, []);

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

  useLayoutEffect(() => {
    if (host.current) playNumbers(host.current);
  }, [html]);

  useEffect(() => {
    function onKey(e) {
      if (e.target.closest?.('input')) return; // typing a year, not turning cards
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'Escape') (sheetRef.current ? setSheet(null) : onClose());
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
        downloadImage(url, `${name}.png`);
        say('Saved to your device.');
      } else {
        const r = await shareImage(url, `${name}.png`, 'My year in books');
        // No file sharing here, or the browser wanted a fresh tap: offer the app's own share sheet.
        if (r === 'unsupported' || r === 'blocked') setSheet({ url, name });
      }
    } catch (err) {
      console.warn('[Petal & Page] Could not make that image:', err?.message || err);
      if (mode === 'share') setSheet({ url: null, name }); // the links still work without the picture
      else say('Could not make an image of that card.');
    }
  }

  async function sheetShare() {
    const r = await shareImage(sheet.url, `${sheet.name}.png`, 'My year in books');
    if (r === 'shared') setSheet(null);
    else if (r === 'blocked') say('Your browser could not open the share menu. Save the image instead.');
  }
  function sheetInstagram() {
    downloadImage(sheet.url, `${sheet.name}.png`);
    say('Saved. Open Instagram, start a story and pick this image.');
    // On a phone this opens Instagram's story camera; elsewhere it quietly does nothing.
    if (/iPhone|iPad|Android/i.test(navigator.userAgent)) setTimeout(() => { window.location.href = 'instagram://story-camera'; }, 700);
    setSheet(null);
  }
  async function sheetCopy() {
    say((await copyImage(sheet.url)) ? 'Image copied. Paste it into a chat or post.' : 'Could not copy here. Try Save image.');
  }

  // The one question the story asks. Enter works too, since it is a real form.
  function onHostSubmit(e) {
    const form = e.target.closest('[data-byr]');
    if (!form) return;
    e.preventDefault();
    const y = Number(form.elements.year.value.trim());
    if (!validBirthYear(y)) {
      form.querySelector('.byr-e').textContent = `Enter a year from 1900 to ${new Date().getFullYear()}.`;
      return;
    }
    onBirthYear?.(y);
  }

  function onHostClick(e) {
    if (e.target.closest('[data-byr-edit]')) {
      onBirthYear?.(null);
      return;
    }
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
      <div className="deck" style={{ '--dir': dir, width: BASE_W, height: BASE_H, maxWidth: 'none', aspectRatio: 'auto', transform: `scale(${scale})`, transformOrigin: '0 0' }}>
        {/* Tap zones sit under the card; the card itself lets taps through except on its buttons. */}
        <button type="button" className="absolute left-0 top-0 h-full w-1/3" style={{ zIndex: 4 }} aria-label="Previous card" onClick={goPrev} />
        <button type="button" className="absolute right-0 top-0 h-full w-2/3" style={{ zIndex: 4 }} aria-label="Next card" onClick={goNext} />
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div ref={host} style={{ display: 'contents' }} onClick={onHostClick} onSubmit={onHostSubmit} dangerouslySetInnerHTML={{ __html: html }} />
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


      {sheet && (
        <div className="shs-back" onClick={() => setSheet(null)}>
          <div className="shs" role="dialog" aria-modal="true" aria-label="Share this card" onClick={(e) => e.stopPropagation()}>
            <div className="shs-top">
              {sheet.url && <img src={sheet.url} alt="" className="shs-thumb" />}
              <div>
                <b>Share this card</b>
                <span>{sheet.url ? 'Pick where it goes.' : 'The picture could not be made this time, but you can still share a link.'}</span>
              </div>
              <button type="button" className="shs-x" onClick={() => setSheet(null)} aria-label="Close share options">
                <X className="w-5 h-5" />
              </button>
            </div>
            {sheet.url && canShareFiles() && (
              <button type="button" className="shs-main" onClick={sheetShare}>
                Share to Instagram, Messages and more
              </button>
            )}
            <div className="shs-grid">
              {sheet.url && <button type="button" onClick={sheetInstagram}>Instagram</button>}
              {appLinks().map((l) => (
                <a key={l.id} href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                </a>
              ))}
              {sheet.url && <button type="button" onClick={sheetCopy}>Copy image</button>}
              {sheet.url && <button type="button" onClick={() => { downloadImage(sheet.url, `${sheet.name}.png`); say('Saved to your device.'); }}>Save image</button>}
            </div>
            <p className="shs-note">App links share the words and a link. To post the picture itself, save or copy it first.</p>
          </div>
        </div>
      )}

      {note && (
        <div id="toast" role="status">
          {note}
        </div>
      )}
    </div>
  );
}
