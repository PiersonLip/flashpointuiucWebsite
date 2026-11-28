"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GalleryPhotoPublic } from "@/lib/site-content";

const GAP = 16;
const TARGET_ROW_HEIGHT = 240;

type SizedPhoto = GalleryPhotoPublic & { nw: number; nh: number };

type LaidOutItem = SizedPhoto & { displayWidth: number };

type LaidOutRow = {
  height: number;
  items: LaidOutItem[];
};

function packRows(photos: SizedPhoto[], containerWidth: number): LaidOutRow[] {
  if (containerWidth <= 0 || photos.length === 0) return [];

  const rows: LaidOutRow[] = [];
  let i = 0;

  while (i < photos.length) {
    const rowPhotos: SizedPhoto[] = [];
    let aspectSum = 0;

    while (i < photos.length) {
      const photo = photos[i];
      const aspect = photo.nw / photo.nh;
      const nextAspectSum = aspectSum + aspect;
      const gaps = rowPhotos.length * GAP;
      const widthAtTarget = nextAspectSum * TARGET_ROW_HEIGHT + gaps;

      if (rowPhotos.length > 0 && widthAtTarget > containerWidth) {
        break;
      }

      rowPhotos.push(photo);
      aspectSum = nextAspectSum;
      i += 1;

      // Single very wide image: take it alone and scale to width
      if (rowPhotos.length === 1 && widthAtTarget >= containerWidth) {
        break;
      }
    }

    const gaps = Math.max(0, rowPhotos.length - 1) * GAP;
    const isLastRow = i >= photos.length;
    const naturalWidth = aspectSum * TARGET_ROW_HEIGHT + gaps;

    // Last row: keep target height if it doesn't nearly fill; otherwise stretch.
    const shouldStretch = !isLastRow || naturalWidth / containerWidth > 0.7;
    const height = shouldStretch
      ? (containerWidth - gaps) / aspectSum
      : TARGET_ROW_HEIGHT;

    rows.push({
      height,
      items: rowPhotos.map((photo) => ({
        ...photo,
        displayWidth: (photo.nw / photo.nh) * height,
      })),
    });
  }

  return rows;
}

export function GalleryMasonry({ photos }: { photos: GalleryPhotoPublic[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [sized, setSized] = useState<SizedPhoto[] | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => setContainerWidth(el.clientWidth);
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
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
                nw: img.naturalWidth || 4,
                nh: img.naturalHeight || 3,
              });
            img.onerror = () => resolve({ ...photo, nw: 4, nh: 3 });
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

  const rows = useMemo(
    () => (sized ? packRows(sized, containerWidth) : []),
    [sized, containerWidth],
  );

  return (
    <div ref={containerRef} className="w-full">
      {!sized || containerWidth === 0 ? (
        <div className="columns-2 gap-4 md:columns-3 lg:columns-4">
          {photos.map((photo) => (
            <figure
              key={photo.id}
              className="group relative mb-4 break-inside-avoid overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={photo.alt || "Community gallery photo"}
                className="block h-auto w-full"
                loading="lazy"
              />
              <PhotoCaption photo={photo} />
            </figure>
          ))}
        </div>
      ) : (
        <div className="flex flex-col" style={{ gap: GAP }}>
          {rows.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className="flex"
              style={{ gap: GAP, height: row.height }}
            >
              {row.items.map((photo) => (
                <figure
                  key={photo.id}
                  className="group relative overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)]"
                  style={{ width: photo.displayWidth, height: row.height }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={photo.alt || "Community gallery photo"}
                    className="block h-full w-full transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <PhotoCaption photo={photo} />
                </figure>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PhotoCaption({ photo }: { photo: GalleryPhotoPublic }) {
  if (!photo.photographer && !photo.event && !photo.caption) return null;

  return (
    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-deep/90 to-transparent p-4 opacity-0 transition-opacity group-hover:opacity-100">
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
