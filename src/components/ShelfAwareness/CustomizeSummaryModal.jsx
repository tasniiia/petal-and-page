import { useState } from 'react';
import { X } from '../ui/icons';
import Button from '../ui/Button';

export default function CustomizeSummaryModal({ open, onClose, availableSlides, initialSelection, onSave }) {
  const [selected, setSelected] = useState(initialSelection || []);

  if (!open) return null;

  function toggle(id) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev; // cap at 3 — further clicks are simply ignored, not an error
      return [...prev, id];
    });
  }

  function handleSave() {
    onSave(selected);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div
        className="panel w-full max-w-sm p-6 relative max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-3 right-3 text-ink/50 hover:text-ink p-1.5" aria-label="Close">
          <X className="w-5 h-5" />
        </button>
        <h2 className="font-serif text-xl leading-tight card-title mb-3 pr-8">Pick your three</h2>
        <p className="text-[15px] text-ink/75 leading-snug mb-4">
          Choose which stats appear on your shareable summary. Pick none and we'll choose for you.
        </p>
        <div className="space-y-2 mb-5 overflow-y-auto min-h-0">
          {availableSlides.map((slide) => {
            const checked = selected.includes(slide.id);
            return (
              <label
                key={slide.id}
                className={`flex items-start gap-3 rounded border-2 p-3 cursor-pointer transition-colors ${
                  checked ? 'border-moss bg-card' : 'border-line bg-tint/50 hover:border-ink/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(slide.id)}
                  disabled={!checked && selected.length >= 3}
                  className="shrink-0 mt-1 w-4 h-4 accent-moss"
                />
                <div className="min-w-0">
                  <p className="font-display text-[13px] font-semibold text-ink/60 leading-tight">{slide.eyebrow}</p>
                  <p className="text-[15px] font-medium leading-snug break-words">{slide.headline}</p>
                </div>
              </label>
            );
          })}
        </div>
        <Button onClick={handleSave} className="w-full">
          Save my three
        </Button>
      </div>
    </div>
  );
}
