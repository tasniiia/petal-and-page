import { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { X, Download, Share2, Settings2 } from '../ui/icons';
import { shareImage, canShareFiles } from '../../lib/share';
import RecapCard from './RecapCard';
import CustomizeSummaryModal from './CustomizeSummaryModal';
import { resolveSummaryInsights } from '../../lib/slides';
import { getCustomSummarySelection, setCustomSummarySelection } from '../../lib/summaryCustomization';

export default function RecapModal({ heroStats, genreMix, shareableSlides, scopeLabel, onClose }) {
  const cardRef = useRef(null);
  const canShare = useMemo(() => canShareFiles(), []);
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
      setError('');
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2 });
      await shareImage(dataUrl, 'petal-and-page-year.png', 'My year in books');
    } catch {
      setError('The image export failed. Try again, or take a screenshot instead.');
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-[#0F1A14] overflow-y-auto">
      <div className="mx-auto w-full max-w-sm px-4 pt-4 pb-8 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <p className="font-display text-[14px] font-bold text-white/80">Your share card</p>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1 -mr-1" aria-label="Close">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div
          className="rounded-2xl overflow-hidden mx-auto"
          style={{ aspectRatio: '9 / 16', width: 'min(100%, calc((100dvh - 12rem) * 0.5625))', minWidth: '16rem' }}
        >
          <RecapCard ref={cardRef} heroStats={heroStats} genreMix={genreMix} topInsights={topInsights} scopeLabel={scopeLabel} />
        </div>

        {error && <p className="text-[14px] font-semibold text-[#B3261E] bg-white px-3 py-1.5 rounded">{error}</p>}
        <div className="flex flex-col gap-2">
          <button
            onClick={handleDownload}
            className="flex items-center justify-center gap-2 font-display text-[15px] font-bold text-[#1F3A2E] bg-[#FFFEF8] hover:bg-white px-4 py-3 rounded-full transition-colors"
          >
            {canShare ? <Share2 className="w-4 h-4" /> : <Download className="w-4 h-4" />} {canShare ? 'Share image' : 'Save image'}
          </button>
          <button
            onClick={() => setCustomizeOpen(true)}
            className="flex items-center justify-center gap-2 font-display text-[14px] font-bold text-white/85 hover:text-white px-4 py-2 transition-colors"
          >
            <Settings2 className="w-4 h-4" /> Choose which stats to show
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
