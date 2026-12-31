"use client";

import Thumbnail from "./thumbnail";
import {
  ExternalLink,
  X,
  ArrowLeft,
  ArrowRight,
  Maximize2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { HomeGalleryImage } from "./home-data";
import styles from "./home.module.css";

type GalleryRows = {
  top: HomeGalleryImage[];
  middle: HomeGalleryImage[];
  bottom: HomeGalleryImage[];
};

type NavigatorWithSaveData = Navigator & {
  connection?: { saveData?: boolean };
};

function PreviewButton({
  item,
  onPreview,
}: {
  item: HomeGalleryImage;
  onPreview: (item: HomeGalleryImage) => void;
}) {
  return (
    <button
      className={styles.outputGalleryImageButton}
      type="button"
      onClick={() => onPreview(item)}
      aria-label={`Preview ${item.alt_text || "Fluxora creation"}`}
    >
      <Thumbnail src={item.image_url} sizes="(max-width: 900px) 43vw, clamp(230px, 15vw, 355px)" />
      <span>
        <Maximize2 size={16} />
      </span>
    </button>
  );
}

export function HomeOutputGallery({ rows }: { rows: GalleryRows }) {
  const [selected, setSelected] = useState<HomeGalleryImage | null>(null);
  const [group, setGroup] = useState(0);
  const groups = [rows.top, rows.middle, rows.bottom].filter(
    (row) => row.length,
  );
  const [rowsVisible, setRowsVisible] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;

    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setRowsVisible(true));
      return () => cancelAnimationFrame(frame);
    }

    const saveData =
      (navigator as NavigatorWithSaveData).connection?.saveData === true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setRowsVisible(true);
        observer.disconnect();
      },
      { rootMargin: saveData ? "100px 0px" : "320px 0px" },
    );

    observer.observe(gallery);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!selected || !dialog) return;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [selected]);

  return (
    <>
      <div
        ref={galleryRef}
        className={styles.outputGallery}
        aria-label="Examples made with Fluxora"
        aria-busy={!rowsVisible}
      >
        {rowsVisible && groups.length > 0 && (
          <>
            <div className={styles.mosaic} data-count={groups[group].length} key={group}>
              {groups[group].map((item) => (
                <PreviewButton
                  item={item}
                  key={item.id}
                  onPreview={setSelected}
                />
              ))}
            </div>
            {groups.length > 1 && (
              <div className={styles.galleryControls}>
                <button
                  type="button"
                  aria-label="Previous collection"
                  onClick={() =>
                    setGroup((i) => (i + groups.length - 1) % groups.length)
                  }
                >
                  <ArrowLeft size={18} />
                </button>
                <span aria-live="polite">
                  Collection {group + 1} of {groups.length}
                </span>
                <button
                  type="button"
                  aria-label="Next collection"
                  onClick={() => setGroup((i) => (i + 1) % groups.length)}
                >
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className={styles.previewModal}
        aria-label={`Preview ${selected?.alt_text || "Fluxora image"}`}
        onCancel={() => setSelected(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}
      >
        {selected && (
          <div className={styles.previewPanel}>
            <button
              className={styles.previewClose}
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close preview"
            >
              <X size={20} />
            </button>
            <div className={styles.previewImageWrap}>
              <img
                src={selected.image_url}
                alt={selected.alt_text || "Fluxora image preview"}
                decoding="async"
              />
            </div>
            <div className={styles.previewMeta}>
              <span>Fluxora preview</span>
              <h2>{selected.alt_text || "Creative preview"}</h2>
              {selected.target_url && (
                <a
                  href={selected.target_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {selected.cta_label || "Open resource"}{" "}
                  <ExternalLink size={15} />
                </a>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
