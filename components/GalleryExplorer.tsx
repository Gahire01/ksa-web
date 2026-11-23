"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GalleryPhoto } from "@/lib/types";

export default function GalleryExplorer({ photos }: { photos: GalleryPhoto[] }) {
  const [category, setCategory] = useState("All");
  const [active, setActive] = useState<GalleryPhoto | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(photos.map((photo) => photo.category))).sort()],
    [photos],
  );
  const visiblePhotos = category === "All" ? photos : photos.filter((photo) => photo.category === category);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) {
      dialog.showModal();
    } else if (!active && dialog.open) {
      dialog.close();
    }
  }, [active]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    function handleClose() {
      setActive(null);
    }
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  return (
    <>
      <div className="gallery-toolbar">
        <div className="filter-chips" aria-label="Filter gallery by category">
          {categories.map((item) => (
            <button
              type="button"
              key={item}
              className={`filter-chip${category === item ? " is-active" : ""}`}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <p className="gallery-count">
          {visiblePhotos.length} {visiblePhotos.length === 1 ? "photo" : "photos"}
        </p>
      </div>

      {visiblePhotos.length ? (
        <div className="gallery-grid">
          {visiblePhotos.map((photo, index) => (
            <button
              type="button"
              key={photo.id}
              className={`gallery-tile${index % 5 === 0 ? " is-wide" : ""}`}
              onClick={() => setActive(photo)}
              aria-label={`View larger: ${photo.title}`}
            >
              <img src={photo.imageUrl} alt={photo.altText} loading={index < 3 ? "eager" : "lazy"} />
              <span className="gallery-tile-overlay">
                <span className="gallery-tile-category">{photo.category}</span>
                <strong>{photo.title}</strong>
                <span className="gallery-tile-more">View photo <span aria-hidden="true">↗</span></span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h3>No photos in this category yet</h3>
          <p>Choose another category or check back soon for new academy moments.</p>
          <button type="button" className="outline-button" onClick={() => setCategory("All")}>
            View all photos
          </button>
        </div>
      )}

      <dialog ref={dialogRef} className="gallery-dialog" aria-labelledby="gallery-dialog-title">
        {active ? (
          <div className="gallery-dialog-inner">
            <button
              type="button"
              className="gallery-dialog-close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close photo"
            >
              ×
            </button>
            <img src={active.imageUrl} alt={active.altText} />
            <div className="gallery-dialog-copy">
              <span className="eyebrow">{active.category}</span>
              <h2 id="gallery-dialog-title">{active.title}</h2>
              <p>{active.caption}</p>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
