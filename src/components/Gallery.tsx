import { galleryConfig } from "@/config/gallery";
import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/Button";
import { getGalleryPhotos } from "@/lib/site-content";
import { GalleryMasonry } from "@/components/GalleryMasonry";

function PlaceholderTile({ index }: { index: number }) {
  return (
    <div className="mb-4 flex min-h-[180px] break-inside-avoid items-end rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4">
      <p className="text-xs text-muted">Photo slot {index + 1}</p>
    </div>
  );
}

export async function Gallery() {
  const photos = await getGalleryPhotos();
  const hasPhotos = photos.length > 0;

  return (
    <section id="gallery" className="relative py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-14 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-sky">
              Gallery
            </p>
            <h2 className="font-display mb-4 text-3xl font-bold text-cream md:text-5xl">
              {galleryConfig.title}
            </h2>
            <p className="text-lg text-cream/70">{galleryConfig.description}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button href={siteConfig.links.instagram} variant="secondary" external>
              View on Instagram
            </Button>
            <Button href={siteConfig.links.discord} variant="ghost" external>
              Share in Discord
            </Button>
          </div>
        </div>

        {hasPhotos ? (
          <GalleryMasonry photos={photos} />
        ) : (
          <div className="columns-2 gap-4 md:columns-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <PlaceholderTile key={i} index={i} />
            ))}
          </div>
        )}

        {!hasPhotos && (
          <p className="mt-8 text-center text-cream/60">{galleryConfig.emptyMessage}</p>
        )}
      </div>
    </section>
  );
}
