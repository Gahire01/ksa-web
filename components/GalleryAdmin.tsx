"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client";
import type { GalleryAdminItem, GalleryFormResult, FormResult } from "@/lib/types";

const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = 5_000_000;
const MAX_DIMENSION = 1600;

const defaultCategories = [
  "Training",
  "First aid",
  "Fire safety",
  "Construction",
  "Rigging",
  "Workplace safety",
  "Events",
];

async function prepareImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("That image is larger than 12 MB. Please choose a smaller file.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("The image could not be read."));
      element.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not prepare the image.");

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      throw new Error("The processed image is still too large. Please choose a smaller photo.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function GalleryAdmin({
  initialItems,
  databaseConfigured,
  databaseError,
}: {
  initialItems: GalleryAdminItem[];
  databaseConfigured: boolean;
  databaseError?: string;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState(initialItems);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [pending, setPending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [categories, setCategories] = useState(defaultCategories);

  function resetFileInput() {
    if (fileInputRef.current) fileInputRef.current.value = "";
    setPreview(null);
    setFileName("");
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setStatus(null);
    if (!file) {
      resetFileInput();
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setStatus({ type: "error", message: "Choose a JPEG, PNG, or WebP image." });
      resetFileInput();
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setStatus({ type: "error", message: "That image is larger than 12 MB. Please choose a smaller file." });
      resetFileInput();
      return;
    }
    setFileName(file.name);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setStatus({ type: "error", message: "Choose a photo to upload." });
      return;
    }

    setPending(true);
    setStatus(null);
    try {
      const imageData = await prepareImage(file);
      const result = await postJson<GalleryFormResult>("/api/gallery/items", {
        title: data.get("title"),
        caption: data.get("caption"),
        category: data.get("category"),
        altText: data.get("altText"),
        imageData,
        published: data.get("published") !== "draft",
      });

      if (!result.ok || !result.data.ok || !result.data.item) {
        throw new Error(result.data.message || "The photo could not be uploaded.");
      }

      setItems((current) => [result.data.item as GalleryAdminItem, ...current]);
      setStatus({ type: "success", message: result.data.message });
      form.reset();
      resetFileInput();
      router.refresh();
    } catch (error) {
      setStatus({
        type: "error",
        message: error instanceof Error ? error.message : "The photo could not be uploaded.",
      });
    } finally {
      setPending(false);
    }
  }

  async function setPublished(item: GalleryAdminItem, published: boolean) {
    setBusyId(item.id);
    setStatus(null);
    const result = await postJson<GalleryFormResult>(`/api/gallery/items/${item.id}`, { published });
    setBusyId(null);

    if (result.ok && result.data.ok && result.data.item) {
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? (result.data.item as GalleryAdminItem) : entry)),
      );
      setStatus({ type: "success", message: result.data.message });
    } else {
      setStatus({ type: "error", message: result.data.message });
    }
  }

  async function remove(item: GalleryAdminItem) {
    if (!window.confirm(`Remove "${item.title}" from the gallery? This cannot be undone.`)) return;
    setBusyId(item.id);
    setStatus(null);

    const response = await fetch(`/api/gallery/items/${item.id}`, { method: "DELETE" });
    const result = (await response.json().catch(() => ({
      ok: false,
      message: "The server returned an unexpected response.",
    }))) as FormResult;
    setBusyId(null);

    if (response.ok && result.ok) {
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setStatus({ type: "success", message: result.message });
      router.refresh();
    } else {
      setStatus({ type: "error", message: result.message });
    }
  }

  async function signOut() {
    await postJson<FormResult>("/api/gallery/admin/logout", {});
    router.refresh();
  }

  return (
    <div className="admin-gallery">
      <div className="admin-toolbar">
        <a className="text-link" href="/gallery" target="_blank" rel="noreferrer">
          View public gallery <span aria-hidden="true">↗</span>
        </a>
        <button type="button" className="outline-button" onClick={signOut}>Sign out</button>
      </div>

      {!databaseConfigured ? (
        <div className="form-status is-error">
          The gallery database is not configured. Add <code>DATABASE_URL</code> to the environment before uploading photos.
        </div>
      ) : null}
      {databaseError ? <div className="form-status is-error">{databaseError}</div> : null}
      {status ? (
        <p className={`form-status is-${status.type}`} role={status.type === "error" ? "alert" : "status"}>
          {status.message}
        </p>
      ) : null}

      <div className="admin-layout">
        <section className="admin-panel" aria-labelledby="upload-title">
          <span className="eyebrow">NEW PHOTO</span>
          <h2 id="upload-title">Add a gallery photo</h2>
          <p className="form-intro">
            Upload a training moment. Large photos are resized in your browser before they are saved.
          </p>
          <form className="stacked-form admin-upload-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="gallery-photo">Photo</label>
              <input
                ref={fileInputRef}
                id="gallery-photo"
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                required
              />
              <span className="form-note">{fileName || "JPEG, PNG, or WebP up to 12 MB."}</span>
            </div>

            {preview ? (
              <div className="admin-preview">
                <img src={preview} alt="Selected photo preview" />
                <button type="button" className="text-button" onClick={resetFileInput}>Remove photo</button>
              </div>
            ) : null}

            <div className="field">
              <label htmlFor="gallery-title">Title</label>
              <input id="gallery-title" name="title" type="text" maxLength={120} placeholder="e.g. First aid skills day" required />
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="gallery-category">Category</label>
                <input
                  id="gallery-category"
                  name="category"
                  type="text"
                  list="gallery-category-options"
                  maxLength={50}
                  placeholder="Training"
                  onChange={(event) => {
                    const value = event.currentTarget.value.trim();
                    if (value && !categories.includes(value)) {
                      setCategories((current) => [...current, value]);
                    }
                  }}
                />
                <datalist id="gallery-category-options">
                  {categories.map((category) => <option value={category} key={category} />)}
                </datalist>
              </div>
              <div className="field">
                <label htmlFor="gallery-status">Visibility</label>
                <select id="gallery-status" name="published" defaultValue="published">
                  <option value="published">Publish immediately</option>
                  <option value="draft">Save as draft</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="gallery-caption">Caption <span className="field-optional">(optional)</span></label>
              <textarea id="gallery-caption" name="caption" rows={3} maxLength={600} placeholder="A short description of the moment." />
            </div>
            <div className="field">
              <label htmlFor="gallery-alt">Image description <span className="field-optional">(optional)</span></label>
              <input
                id="gallery-alt"
                name="altText"
                type="text"
                maxLength={220}
                placeholder="Describe the photo for screen readers; uses the title if left blank."
              />
            </div>
            <button type="submit" className="form-submit" disabled={pending || !databaseConfigured}>
              {pending ? "Preparing and uploading…" : "Add to gallery"}
            </button>
          </form>
        </section>

        <aside className="admin-side" aria-label="Gallery admin guidance">
          <div className="sidebar-card">
            <h2>Publishing tips</h2>
            <ul className="auth-list">
              <li>Use clear, well-lit photos from real training activities.</li>
              <li>Get consent before publishing a recognizable learner.</li>
              <li>Keep captions short and avoid personal contact details.</li>
              <li>Drafts are saved but are not visible on the public gallery.</li>
            </ul>
          </div>
          <div className="sidebar-card sidebar-help">
            <h2>Photo guidance</h2>
            <p>Landscape photos work best. The gallery accepts JPEG, PNG, and WebP and resizes images to 1600px.</p>
          </div>
        </aside>
      </div>

      <section className="admin-library" aria-labelledby="uploaded-title">
        <div className="section-head">
          <div>
            <span className="eyebrow">PUBLISHED CONTENT</span>
            <h2 id="uploaded-title">Uploaded photos</h2>
            <p>{items.length ? `${items.length} uploaded photo${items.length === 1 ? "" : "s"}.` : "No uploaded photos yet."}</p>
          </div>
        </div>

        {items.length ? (
          <div className="admin-photo-grid">
            {items.map((item) => (
              <article className="admin-photo-card" key={item.id}>
                <img src={item.imageUrl} alt={item.altText} loading="lazy" />
                <div className="admin-photo-copy">
                  <div className="admin-photo-top">
                    <span className={`pill ${item.published ? "pill-format-in-person" : "pill-closed"}`}>
                      {item.published ? "Published" : "Draft"}
                    </span>
                    <span>{item.category}</span>
                  </div>
                  <h3>{item.title}</h3>
                  {item.caption ? <p>{item.caption}</p> : null}
                  <div className="admin-photo-actions">
                    <button
                      type="button"
                      className="text-button"
                      disabled={busyId === item.id}
                      onClick={() => setPublished(item, !item.published)}
                    >
                      {busyId === item.id ? "Updating…" : item.published ? "Move to drafts" : "Publish"}
                    </button>
                    <button
                      type="button"
                      className="text-button admin-delete"
                      disabled={busyId === item.id}
                      onClick={() => remove(item)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No uploads yet</h3>
            <p>Use the form above to add the first training photo to the gallery.</p>
          </div>
        )}
      </section>
    </div>
  );
}
