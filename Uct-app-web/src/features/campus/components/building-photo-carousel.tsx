"use client";

import Image from 'next/image';
import { useRef, useState } from 'react';
import { MdChevronLeft, MdChevronRight } from 'react-icons/md';

const arrowClass =
  'grid size-11 shrink-0 place-items-center rounded-xl border border-uct-border bg-uct-card text-uct-base-text not-aria-disabled:cursor-pointer not-aria-disabled:hover:bg-uct-primary/5 aria-disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uct-primary';

export function BuildingPhotoCarousel({
  buildingName,
  photos,
}: {
  buildingName: string;
  photos: readonly string[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedPhotos, setFailedPhotos] = useState<string[]>([]);

  function goToPhoto(index: number) {
    const track = trackRef.current;
    if (!track || index < 0 || index >= photos.length) return;

    track.scrollTo({ left: index * track.clientWidth });
    setActiveIndex(index);
  }

  return (
    <div role="group" aria-label={`Fotos de ${buildingName}`}>
      <div
        ref={trackRef}
        onScroll={({ currentTarget }) => {
          const { clientWidth, scrollLeft } = currentTarget;
          if (clientWidth === 0) return;

          setActiveIndex(Math.max(0, Math.min(photos.length - 1, Math.round(scrollLeft / clientWidth))));
        }}
        className="flex aspect-video max-h-[26dvh] snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl bg-uct-bg scrollbar-none"
      >
        {photos.map((file, index) => (
          <div
            key={file}
            aria-hidden={index !== activeIndex}
            className="relative grid w-full shrink-0 snap-start place-items-center"
          >
            {failedPhotos.includes(file) ? (
              <p role="status" className="px-3 text-center text-sm text-uct-text-secondary">
                No se pudo cargar esta foto.
              </p>
            ) : (
              <Image
                src={file}
                alt={`Foto ${index + 1} de ${buildingName}`}
                fill
                sizes="(min-width: 1280px) 352px, (min-width: 1024px) 304px, (min-width: 768px) 272px, calc(100vw - 56px)"
                className="object-contain"
                draggable={false}
                onError={() => setFailedPhotos((failed) => [...failed, file])}
              />
            )}
          </div>
        ))}
      </div>

      {photos.length > 1 && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Foto anterior"
            aria-disabled={activeIndex === 0}
            className={arrowClass}
            onClick={() => goToPhoto(activeIndex - 1)}
          >
            <MdChevronLeft aria-hidden="true" className="size-5" />
          </button>
          <p role="status" className="text-center text-xs font-medium tabular-nums text-uct-text-secondary">
            Foto {activeIndex + 1} de {photos.length}
          </p>
          <button
            type="button"
            aria-label="Foto siguiente"
            aria-disabled={activeIndex === photos.length - 1}
            className={arrowClass}
            onClick={() => goToPhoto(activeIndex + 1)}
          >
            <MdChevronRight aria-hidden="true" className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
