'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Car, ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import type { PublicCarPhoto } from '@/lib/public-car-queries';

const KIND_LABELS: Record<string, string> = {
  front: 'Front',
  rear: 'Rear',
  left: 'Left side',
  right: 'Right side',
  interior: 'Interior',
  dashboard: 'Dashboard',
  odometer: 'Odometer',
  engine: 'Engine',
  extra: 'Photo',
};

const DEFAULT_BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjEyIiBmaWxsPSIjZTRlNGU3Ii8+PC9zdmc+';

export function CarPhotoGallery({
  photos,
  title,
}: {
  photos: PublicCarPhoto[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const count = photos.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;

  const scrollToIndex = useCallback(
    (nextIndex: number) => {
      if (count === 0) return;
      const clamped = ((nextIndex % count) + count) % count;
      setActiveIndex(clamped);
      const track = trackRef.current;
      if (track) {
        track.scrollTo({
          left: clamped * track.clientWidth,
          behavior: 'smooth',
        });
      }
    },
    [count]
  );

  useEffect(() => {
    if (!zoomOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setZoomOpen(false);
      if (e.key === 'ArrowRight') scrollToIndex(safeIndex + 1);
      if (e.key === 'ArrowLeft') scrollToIndex(safeIndex - 1);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen, safeIndex, scrollToIndex]);

  function handleTrackScroll() {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    if (idx >= 0 && idx < count && idx !== activeIndex) {
      setActiveIndex(idx);
    }
  }

  if (count === 0) {
    return (
      <div className="aspect-[16/10] w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex flex-col items-center justify-center text-zinc-500 dark:text-zinc-400 gap-2">
        <Car className="h-8 w-8" aria-hidden="true" />
        <p className="text-sm font-medium">Photos coming soon</p>
      </div>
    );
  }

  const activePhoto = photos[safeIndex];

  return (
    <div className="space-y-2.5">
      <div className="relative rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          data-testid="car-gallery-track"
          className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                setZoomOpen(true);
              }}
              aria-label={`View ${title} ${KIND_LABELS[photo.kind] ?? 'photo'} fullscreen`}
              className="relative w-full shrink-0 snap-center aspect-[4/3] sm:aspect-[16/10] bg-zinc-950 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
            >
              <Image
                src={photo.url}
                alt={`${title} — ${KIND_LABELS[photo.kind] ?? 'photo'}`}
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                priority={idx === 0}
                fetchPriority={idx === 0 ? 'high' : 'low'}
                loading={idx === 0 ? undefined : 'lazy'}
                placeholder="blur"
                blurDataURL={photo.blurDataUrl || DEFAULT_BLUR_DATA_URL}
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </button>
          ))}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToIndex(safeIndex - 1)}
              aria-label="Previous photo"
              className="hidden sm:inline-flex absolute left-3 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(safeIndex + 1)}
              aria-label="Next photo"
              className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}

        <div className="pointer-events-none absolute bottom-3 inset-x-3 flex items-center justify-between text-xs font-medium text-white">
          <span className="rounded-md bg-black/65 px-2.5 py-1">
            {KIND_LABELS[activePhoto.kind] ?? 'Photo'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-black/65 px-2.5 py-1 tabular-nums">
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {safeIndex + 1} / {count}
            </span>
          </span>
        </div>
      </div>

      {count > 1 && (
        <div
          aria-label="Car photo thumbnails"
          className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => scrollToIndex(idx)}
                aria-label={`Show photo ${idx + 1}: ${KIND_LABELS[photo.kind] ?? 'photo'}`}
                aria-current={isSelected ? 'true' : undefined}
                className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden border-2 transition ${
                  isSelected
                    ? 'border-zinc-950 dark:border-zinc-100 opacity-100'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <Image
                  src={photo.url}
                  alt=""
                  fill
                  sizes="80px"
                  loading="lazy"
                  fetchPriority="low"
                  referrerPolicy="no-referrer"
                  className="object-cover bg-zinc-200 dark:bg-zinc-800"
                />
              </button>
            );
          })}
        </div>
      )}

      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} photo viewer`}
          data-testid="car-gallery-lightbox"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4"
        >
          <div className="flex items-center justify-between text-white">
            <span className="text-sm font-medium tabular-nums">
              {safeIndex + 1} / {count} ·{' '}
              {KIND_LABELS[activePhoto.kind] ?? 'Photo'}
            </span>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoom viewer"
              className="h-11 w-11 inline-flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex-1 my-4 min-h-0 w-full">
            <Image
              src={activePhoto.url}
              alt={`${title} — ${KIND_LABELS[activePhoto.kind] ?? 'photo'}`}
              fill
              sizes="100vw"
              placeholder="blur"
              blurDataURL={activePhoto.blurDataUrl || DEFAULT_BLUR_DATA_URL}
              referrerPolicy="no-referrer"
              className="object-contain rounded-lg"
            />

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => scrollToIndex(safeIndex - 1)}
                  aria-label="Previous photo"
                  className="absolute left-1 sm:left-4 top-1/2 -translate-y-1/2 h-11 w-11 inline-flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToIndex(safeIndex + 1)}
                  aria-label="Next photo"
                  className="absolute right-1 sm:right-4 top-1/2 -translate-y-1/2 h-11 w-11 inline-flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <div className="text-center text-xs text-zinc-400">
            Tap outside or press Escape to close
          </div>
        </div>
      )}
    </div>
  );
}
