"use client";

import ContentIndex, { type Entry } from "./content-index";
import ShowcaseEditor from "./showcase-editor";
import { useEffect, useState, type ChangeEvent } from "react";
import { queryOne, queryRows, updateRow } from "../lib/supabase";
import CardMedia from "./card-media";
import { validURL, type Example, type Showcase } from "../showcase";
import styles from "./homepage-content-admin.module.css";

type Primitive = string | number | boolean | null;
type GalleryRow = Record<string, Primitive> & {
  id: string;
  row_position?: Primitive;
  sort_order?: Primitive;
};
type ToolRow = Record<string, Primitive> & { id: string; sort_order?: Primitive };
type FaqRow = Record<string, Primitive> & { id: string; sort_order?: Primitive };

const rowOrder = ["top", "middle", "bottom"];

function patch<T extends { id: string }>(rows: T[], id: string, key: string, value: Primitive) {
  return rows.map((row) => (row.id === id ? { ...row, [key]: value } : row));
}

export default function HomepageContentAdmin({
  section,
  record,
  select,
}: {
  section: string;
  record: number;
  select: (section: string, record?: number) => void;
}) {
  const [items, setItems] = useState<Example[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Set<string>>(new Set());
  function draft(id: string, dirty = true) {
    setDrafts((old) => {
      const copy = new Set(old);
      if (dirty) copy.add(id);
      else copy.delete(id);
      return copy;
    });
  }
  const [gallery, setGallery] = useState<GalleryRow[]>([]);
  const [tools, setTools] = useState<ToolRow[]>([]);
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState({ section: "", record: 0, text: "" });
  const notice = message.section === section && message.record === record ? message.text : "";
  function setNotice(text: string) {
    setMessage({ section, record, text });
  }

  useEffect(() => {
    if (!drafts.size && !busy) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!localStorage.getItem("fluxora-supabase-session")) return;
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [drafts.size, busy]);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      queryOne<Showcase>("homepage_showcase", "select=items&id=eq.main", true),
      queryRows<GalleryRow>(
        "gallery_images",
        "select=*&sort_order=lte.6&order=row_position.asc,sort_order.asc",
        true,
      ),
      queryRows<ToolRow>("homepage_tool_previews", "select=*&order=sort_order.asc", true),
      queryRows<FaqRow>("homepage_faqs", "select=*&order=sort_order.asc", true),
    ]).then(([showcase, images, previews, questions]) => {
      if (cancelled) return;
      const failed: string[] = [];
      if (
        showcase.status === "fulfilled" &&
        !showcase.value.error &&
        Array.isArray(showcase.value.data?.items)
      )
        setItems(showcase.value.data.items);
      else failed.push("campaigns");
      if (images.status === "fulfilled" && !images.value.error && images.value.data)
        setGallery(
          images.value.data.sort(
            (a, b) =>
              rowOrder.indexOf(String(a.row_position)) - rowOrder.indexOf(String(b.row_position)) ||
              Number(a.sort_order) - Number(b.sort_order),
          ),
        );
      else failed.push("gallery");
      if (previews.status === "fulfilled" && !previews.value.error && previews.value.data)
        setTools(previews.value.data);
      else failed.push("tools");
      if (questions.status === "fulfilled" && !questions.value.error && questions.value.data)
        setFaqs(questions.value.data);
      else failed.push("faq");
      setUnavailable(failed);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(table: string, row: Record<string, Primitive> & { id: string }) {
    if (table !== "homepage_faqs" && "image_url" in row) {
      const image = String(row.image_url || "");
      const video = String(row.video_url || "");
      if (
        (image && (!validURL(image) || /\.(mp4|webm|mov)(?:[?#]|$)/i.test(image))) ||
        (video && (!image || !validURL(video) || video === image))
      ) {
        setNotice("Use a separate thumbnail for video. Choose HTTPS URLs or local paths.");
        return;
      }
    }
    setBusy(`${table}-${row.id}`);
    setNotice("Saving homepage content…");
    try {
      const body = Object.fromEntries(
        Object.entries(row).filter(
          ([key]) => !["id", "created_at", "updated_at", "row_position", "sort_order"].includes(key),
        ),
      );
      const result = await updateRow<{ id: string }>(table, row.id, body);
      if (result.error || result.data?.id !== row.id)
        throw Error(result.error?.message || "Could not save this item.");
      draft(row.id, false);
      setNotice("Saved. Allow a minute for the homepage to refresh.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Save failed. Retry.");
    } finally {
      setBusy("");
    }
  }

  function mediaFields(row: GalleryRow | ToolRow, kind: "hero" | "tools") {
    return (
      <CardMedia
        kind={kind}
        poster={String(row.image_url || "")}
        video={String(row.video_url || "")}
        ratio={String(row.card_ratio || "")}
        busy={!!busy}
        setBusy={(value) => setBusy(value ? `upload-${row.id}` : "")}
        onChange={(field, value) => {
          draft(row.id);
          const column = { poster: "image_url", video: "video_url", ratio: "card_ratio" }[field];
          if (kind === "hero") setGallery((rows) => patch(rows, row.id, column, value || null));
          else setTools((rows) => patch(rows, row.id, column, value || null));
        }}
      />
    );
  }

  if (loading) return <p role="status">Loading homepage content…</p>;
  if (unavailable.includes(section))
    return (
      <p role="alert">
        Couldn’t load this section. <button onClick={() => location.reload()}>Reload</button>
      </p>
    );
  const entries: Entry[] = [
    ...items.map((x, index) => ({
      group: "campaigns" as const,
      index,
      name: x.title || "Untitled campaign",
      detail: x.category || "No category",
      poster: x.poster,
      video: !!x.video,
      visible: true,
      draft: drafts.has("showcase"),
    })),
    ...gallery.map((x, index) => ({
      group: "gallery" as const,
      index,
      name: String(x.alt_text || x.cta_label || "Gallery image"),
      detail: String(x.row_position) + " row · Slot " + x.sort_order,
      poster: String(x.image_url || ""),
      video: !!x.video_url,
      visible: !!x.is_active,
      draft: drafts.has(x.id),
    })),
    ...tools.map((x, index) => ({
      group: "tools" as const,
      index,
      name: String(x.title || "Untitled tool"),
      detail: "Featured tool " + (index + 1),
      poster: String(x.image_url || ""),
      video: !!x.video_url,
      visible: !!x.is_active,
      draft: drafts.has(x.id),
    })),
    ...faqs.map((x, index) => ({
      group: "faq" as const,
      index,
      name: String(x.question || "Untitled question"),
      detail: "Question " + (index + 1),
      visible: !!x.is_active,
      draft: drafts.has(x.id),
    })),
  ];
  const current = entries.filter((e) => e.group === section);
  const choose = (next: number) => {
    setNotice("");
    select(section, next);
  };
  return (
    <>
      <div hidden={section !== "overview"}>
        {drafts.has("showcase") && (
          <div role="status" className={styles.notice}>
            Campaign changes are unpublished. The homepage still shows the last published list.{" "}
            <button type="button" onClick={() => select("campaigns", 0)}>
              Review and publish campaigns
            </button>
          </div>
        )}
        <ContentIndex entries={entries} select={select} unavailable={unavailable} />
      </div>
      <div className={styles.panel} hidden={section === "overview"}>
        <div className={styles.picker}>
          <button onClick={() => select("overview")}>← Overview</button>
          {current.length > 0 && (
            <select
              aria-label="Choose item"
              disabled={!!busy}
              value={record}
              onChange={(e) => choose(Number(e.target.value))}
            >
              {current.map((e) => (
                <option key={e.index} value={e.index}>
                  {e.index + 1}. {e.name} · {e.detail}
                </option>
              ))}
            </select>
          )}
        </div>
        {!current.length && section !== "campaigns" && <p>No items in this section.</p>}
        <div hidden={section !== "campaigns"}>
          <ShowcaseEditor
            items={items}
            set={setItems}
            record={record}
            choose={choose}
            dirty={(value) => draft("showcase", value)}
          />
        </div>
        {section !== "campaigns" && notice && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
        {section === "gallery" &&
          gallery.slice(record, record + 1).map((row) => (
            <fieldset
              disabled={!!busy}
              className={styles.itemCard}
              key={row.id}
              onChange={() => {
                draft(row.id);
                setNotice("Unsaved changes");
              }}
            >
              <h2>
                Gallery · {row.row_position} row · Slot {row.sort_order}
              </h2>
              {mediaFields(row, "hero")}
              <label>
                Click / preview link
                <input
                  value={String(row.target_url || "")}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setGallery((current) => patch(current, row.id, "target_url", e.target.value))
                  }
                />
              </label>
              <label>
                CTA label
                <input
                  placeholder="View prompt / Open tool / View workflow"
                  value={String(row.cta_label || "")}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setGallery((current) => patch(current, row.id, "cta_label", e.target.value))
                  }
                />
              </label>
              <label>
                Alt text
                <input
                  value={String(row.alt_text || "")}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setGallery((current) => patch(current, row.id, "alt_text", e.target.value))
                  }
                />
              </label>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={Boolean(row.is_active)}
                  onChange={(e) =>
                    setGallery((current) => patch(current, row.id, "is_active", e.target.checked))
                  }
                />{" "}
                Show card
              </label>
              <button type="button" onClick={() => save("gallery_images", row)} disabled={!!busy}>
                Save slot
              </button>
            </fieldset>
          ))}
        {section === "tools" &&
          tools.slice(record, record + 1).map((row) => (
            <fieldset
              disabled={!!busy}
              className={styles.itemCard}
              key={row.id}
              onChange={() => {
                draft(row.id);
                setNotice("Unsaved changes");
              }}
            >
              <h2>Tool preview {record + 1}</h2>
              {mediaFields(row, "tools")}
              <label>
                Badge
                <input
                  value={String(row.badge || "")}
                  onChange={(e) => setTools((current) => patch(current, row.id, "badge", e.target.value))}
                />
              </label>
              <label>
                Title
                <input
                  value={String(row.title || "")}
                  onChange={(e) => setTools((current) => patch(current, row.id, "title", e.target.value))}
                />
              </label>
              <label>
                Description
                <textarea
                  value={String(row.description || "")}
                  onChange={(e) =>
                    setTools((current) => patch(current, row.id, "description", e.target.value))
                  }
                />
              </label>
              <label>
                Button label
                <input
                  value={String(row.button_label || "")}
                  onChange={(e) =>
                    setTools((current) => patch(current, row.id, "button_label", e.target.value))
                  }
                />
              </label>
              <label>
                Button URL
                <input
                  value={String(row.button_url || "")}
                  onChange={(e) =>
                    setTools((current) => patch(current, row.id, "button_url", e.target.value))
                  }
                />
              </label>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={Boolean(row.is_active)}
                  onChange={(e) =>
                    setTools((current) => patch(current, row.id, "is_active", e.target.checked))
                  }
                />{" "}
                Show preview
              </label>
              <button type="button" onClick={() => save("homepage_tool_previews", row)} disabled={!!busy}>
                Save preview
              </button>
            </fieldset>
          ))}
        {section === "faq" &&
          faqs.slice(record, record + 1).map((row) => (
            <fieldset
              disabled={!!busy}
              className={styles.faqCard}
              key={row.id}
              onChange={() => {
                draft(row.id);
                setNotice("Unsaved changes");
              }}
            >
              <h2>Question {record + 1}</h2>
              <label>
                Question
                <input
                  value={String(row.question || "")}
                  onChange={(e) => setFaqs((current) => patch(current, row.id, "question", e.target.value))}
                />
              </label>
              <label>
                Answer
                <textarea
                  value={String(row.answer || "")}
                  onChange={(e) => setFaqs((current) => patch(current, row.id, "answer", e.target.value))}
                />
              </label>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={Boolean(row.is_active)}
                  onChange={(e) =>
                    setFaqs((current) => patch(current, row.id, "is_active", e.target.checked))
                  }
                />{" "}
                Show FAQ
              </label>
              <button type="button" onClick={() => save("homepage_faqs", row)} disabled={!!busy}>
                {busy === `homepage_faqs-${row.id}` ? "Saving…" : "Save FAQ"}
              </button>
            </fieldset>
          ))}
      </div>
    </>
  );
}
