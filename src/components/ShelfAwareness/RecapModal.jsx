import { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { X, Download, Settings2 } from 'lucide-react';
import RecapCard from './RecapCard';
import CustomizeSummaryModal from './CustomizeSummaryModal';
import { resolveSummaryInsights } from '../../lib/slides';
import { getCustomSummarySelection, setCustomSummarySelection } from '../../lib/summaryCustomization';

export default function RecapModal({ heroStats, shareableSlides, scopeLabel, onClose }) {
  const cardRef = useRef(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [customSelection, setCustomSelectionState] = useState(getCustomSummarySelection());
  const [error, setError] = useState(null);

  const topInsights = useMemo(
    () => resolveSummaryInsights(shareableSlides, customSelection, 3),
    [shareableSlides, customSelection]
  );

  const availableForCustomize = useMemo(
    () => shareableSlides.filter((s) => s.id !== 'intro' && s.id !== 'outro'),
    [shareableSlides]
  );

  function handleSaveCustomSelection(ids) {
    setCustomSelectionState(ids.length ? ids : null);
    setCustomSummarySelection(ids);
  }

  async function handleDownload() {
    if (!cardRef.current) return;
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = 'petal-and-page-year.png';
      link.href = dataUrl;
      link.click();
    } catch {
      setError('The image export failed. Try again, or take a screenshot instead.');
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-ink flex items-center justify-center p-4 pb-24 sm:p-8 sm:pb-24 overflow-y-auto">
      <button onClick={onClose} className="absolute top-5 right-4 sm:right-8 text-white/80 hover:text-white p-1 z-10" aria-label="Close">
        <X className="w-6 h-6" />
      </button>

      <div className="relative w-full max-w-sm rounded-2xl overflow-hidden border border-line">
        <RecapCard ref={cardRef} heroStats={heroStats} topInsights={topInsights} scopeLabel={scopeLabel} />
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        {error && <p className="text-[14px] font-semibold text-tomato bg-white px-3 py-1.5 rounded">{error}</p>}
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 font-display text-sm font-bold text-ink bg-card hover:bg-white px-4 py-2.5 rounded-full transition-colors"
          >
            <Download className="w-4 h-4" /> Download image
          </button>
          <button
            onClick={() => setCustomizeOpen(true)}
            className="flex items-center gap-2 font-display text-sm font-bold text-ink bg-card hover:bg-white px-4 py-2.5 rounded-full transition-colors"
          >
            <Settings2 className="w-4 h-4" /> Choose stats
          </button>
        </div>
      </div>

      <CustomizeSummaryModal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        availableSlides={availableForCustomize}
        initialSelection={customSelection || []}
        onSave={handleSaveCustomSelection}
      />
    </div>
  );
}
