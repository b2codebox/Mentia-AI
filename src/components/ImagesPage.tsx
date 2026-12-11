import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Sparkles } from 'lucide-react';
import { IMAGE_TITLES, gradientSvg } from '../lib/placeholder';
import { useStore } from '../store';
import { Reveal } from '../lib/Reveal';
import { Modal } from './Modal';
import { PreRenderedImage } from './Skeleton';

export function ImagesPage() {
  const { showToast } = useStore();
  const images = useMemo(() => IMAGE_TITLES.map((title, i) => ({ title, src: gradientSvg(i * 7 + 3) })), []);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setOpen((i) => (i === null ? i : (i + 1) % images.length));
      if (e.key === 'ArrowLeft') setOpen((i) => (i === null ? i : (i - 1 + images.length) % images.length));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, images.length]);

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-4 md:px-8 md:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight">Images</h1>
            <p className="mt-1 text-[16px] text-muted">Pictures you created in chats. These are placeholder tiles generated locally.</p>
          </div>
          <button type="button" className="primary-btn" onClick={() => showToast('Image generation is simulated in this demo')}>
            <Sparkles size={17} aria-hidden /> Create image
          </button>
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.title}>
              <Reveal delay={Math.min(i, 8) * 50}>
              <button type="button" onClick={() => setOpen(i)} className="group block w-full text-left" aria-label={`Open ${img.title}`}>
                <PreRenderedImage seed={i * 7 + 3} src={img.src} alt="" className="aspect-square w-full shadow-card transition-transform duration-200 ease-move group-hover:scale-[1.02]" />
                <span className="mt-2 block truncate text-[15px]">{img.title}</span>
              </button>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>

      <Modal open={open !== null} onClose={() => setOpen(null)} title={open !== null ? images[open].title : 'Image'} className="sm:max-w-[760px]">
        {open !== null && (
          <div className="p-4 pt-3">
            <PreRenderedImage seed={open * 7 + 3} src={images[open].src} alt={`${images[open].title}, placeholder artwork`} className="mx-auto max-h-[62dvh] w-full" imgClassName="object-contain" />
            <div className="mt-3 flex items-center justify-between gap-2">
              <button type="button" className="pill-btn" onClick={() => setOpen((open - 1 + images.length) % images.length)} aria-label="Previous image">
                <ChevronLeft size={18} aria-hidden /> Prev
              </button>
              <a href={images[open].src} download={`${images[open].title}.svg`} className="pill-btn">
                <Download size={17} aria-hidden /> Download
              </a>
              <button type="button" className="pill-btn" onClick={() => setOpen((open + 1) % images.length)} aria-label="Next image">
                Next <ChevronRight size={18} aria-hidden />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
