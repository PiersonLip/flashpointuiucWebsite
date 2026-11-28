"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import type { GalleryPhotoPublic } from "@/lib/site-content";

type SizedPhoto = GalleryPhotoPublic & { nw: number; nh: number };

function columnCountForWidth(width: number) {
  if (width < 600) return 1;
  if (width < 900) return 2;
  return 3;
}

/** Shortest-column masonry, matching piersonl.com gallery packing. */
function packColumns(photos: SizedPhoto[], numCols: number): SizedPhoto[][] {
  const cols: SizedPhoto[][] = Array.from({ length: numCols }, () => []);
  const heights = Array(numCols).fill(0);

  for (const photo of photos) {
    const ratio = photo.nw > 0 ? photo.nh / photo.nw : 2 / 3;
    let col = 0;
    for (let c = 1; c < numCols; c++) {
      if (heights[c] < heights[col]) col = c;
    }
    cols[col].push(photo);
    heights[col] += ratio;
  }

  return cols;
}

export function GalleryMasonry({ photos }: { photos: GalleryPhotoPublic[] }) {
  const [viewportWidth, setViewportWidth] = useState(1200);
  const [sized, setSized] = useState<SizedPhoto[] | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const titleId = useId();

  useEffect(() => {
    const update = () => setViewportWidth(window.innerWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.all(
      photos.map(
        (photo) =>
          new Promise<SizedPhoto>((resolve) => {
            const img = new window.Image();
            img.onload = () =>
              resolve({
                ...photo,
                nw: img.naturalWidth || 3,
                nh: img.naturalHeight || 2,
              });
            img.onerror = () => resolve({ ...photo, nw: 3, nh: 2 });
            img.src = photo.src;
          }),
      ),
    ).then((result) => {
      if (!cancelled) setSized(result);
    });

    return () => {
      cancelled = true;
    };
  }, [photos]);

  const numCols = columnCountForWidth(viewportWidth);
  const columns = useMemo(() => {
    const source =
      sized ??
      photos.map((photo) => ({ ...photo, nw: 3, nh: 2 }));
    return packColumns(source, numCols);
  }, [sized, photos, numCols]);

  // Flat order for lightbox navigation = original photo order, not column order.
  const close = useCallback(() => setActiveIndex(null), []);
  const showPrev = useCallback(() => {
    setActiveIndex((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
  }, [photos.length]);
  const showNext = useCallback(() => {
    setActiveIndex((i) => (i === null ? i : (i + 1) % photos.length));
  }, [photos.length]);

  useEffect(() => {
    if (activeIndex === null) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [activeIndex, close, showPrev, showNext]);

  const active = activeIndex === null ? null : photos[activeIndex];
  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    photos.forEach((photo, i) => map.set(photo.id, i));
    return map;
  }, [photos]);

  return (
    <>
      <div className="flex items-start gap-4 md:gap-5">
        {columns.map((col, colIndex) => (
          <div key={colIndex} className="flex min-w-0 flex-1 flex-col gap-4 md:gap-5">
            {col.map((photo) => {
              const index = indexById.get(photo.id) ?? 0;
              return (
                <figure
                  key={photo.id}
                  className="group relative overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)]"
                >
                  <button
                    type="button"
                    className="block w-full cursor-zoom-in text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`View ${photo.alt || "gallery photo"} fullscreen`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.src}
                      alt={photo.alt || "Community gallery photo"}
                      width={photo.nw}
                      height={photo.nh}
                      className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.02]"
                      style={{ aspectRatio: `${photo.nw} / ${photo.nh}` }}
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                  <PhotoCaption photo={photo} />
                </figure>
              );
            })}
          </div>
        ))}
      </div>

      {active && activeIndex !== null ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-deep/92 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={close}
        >
          <p id={titleId} className="sr-only">
            {active.alt || "Community gallery photo"}
            {active.photographer ? ` by ${active.photographer}` : ""}
          </p>

          <button
            type="button"
            className="absolute right-4 top-4 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-cream hover:bg-white/10"
            onClick={close}
            aria-label="Close fullscreen photo"
          >
            Close
          </button>

          {photos.length > 1 ? (
            <>
              <button
                type="button"
                className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-lg leading-none text-cream hover:bg-white/10 md:left-6"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                aria-label="Previous photo"
              >
                ‹
              </button>
              <button
                type="button"
                className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-lg leading-none text-cream hover:bg-white/10 md:right-6"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                aria-label="Next photo"
              >
                ›
              </button>
            </>
          ) : null}

          <figure
            className="flex max-h-full max-w-6xl flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.src}
              alt={active.alt || "Community gallery photo"}
              className="max-h-[min(85vh,900px)] max-w-full object-contain"
            />
            {(active.photographer || active.event || active.caption) && (
              <figcaption className="max-w-xl text-center text-sm text-cream/80">
                {active.photographer && (
                  <span className="font-medium text-cream">{active.photographer}</span>
                )}
                {active.event && (
                  <span className="text-muted">
                    {active.photographer ? " · " : ""}
                    {active.event}
                  </span>
                )}
                {active.caption && (
                  <span className="mt-1 block text-cream/65">{active.caption}</span>
                )}
              </figcaption>
            )}
          </figure>
        </div>
      ) : null}
    </>
  );
}

function PhotoCaption({ photo }: { photo: GalleryPhotoPublic }) {
  if (!photo.photographer && !photo.event && !photo.caption) return null;

  return (
    <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-deep/90 to-transparent p-4 opacity-0 transition-opacity group-hover:opacity-100">
      {photo.photographer && (
        <p className="text-sm font-medium text-cream">{photo.photographer}</p>
      )}
      {photo.event && <p className="text-xs text-muted">{photo.event}</p>}
      {photo.caption && (
        <p className="mt-1 text-xs text-cream/70">{photo.caption}</p>
      )}
    </figcaption>
  );
}
