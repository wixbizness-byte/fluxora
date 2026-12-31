"use client";
import { useState, useEffect } from "react";
import { queryOne, updateRow } from "../lib/supabase";
import { type Example, type Showcase, validItem } from "../showcase";
import CardMedia from "./card-media";
import s from "./homepage-content-admin.module.css";
export default function ShowcaseEditor() {
  const [items, set] = useState<Example[]>([]);
  const [notice, status] = useState("Loading showcase…");
  const [busy, lock] = useState(true);
  useEffect(() => {
    let ignore = false;
    queryOne<Showcase>("homepage_showcase", "select=items&id=eq.main", true)
      .then(({ data, error }) => {
        if (ignore) return;
        if (!Array.isArray(data?.items)) {
          status(error?.message || "Showcase unavailable");
          return;
        }
        set(data.items);
        lock(false);
        status("");
      })
      .catch(() => status("Could not load showcase. Refresh to retry."));
    return () => {
      ignore = true;
    };
  }, []);
  function change(next: Example[]) {
    set(next);
    status("Unsaved changes");
  }
  function move(i: number, j: number) {
    const next = items.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    change(next);
  }
  async function save() {
    if (!items.every(validItem)) {
      status(
        "Enter a title, category, poster and destination for each item. Use https:// URLs or local paths starting with /.",
      );
      return;
    }
    lock(true);
    status("Saving…");
    try {
      const { data, error } = await updateRow<Showcase>(
        "homepage_showcase",
        "main",
        { items },
      );
      if (!data || error)
        throw new Error(error?.message || "No changes published.");
      set(data.items);
      status("Published. Allow a minute for the homepage to refresh.");
    } catch (e) {
      status(e instanceof Error ? e.message : "Save failed. Retry.");
    } finally {
      lock(false);
    }
  }
  return (
    <div className={s.sectionBlock}>
      <div className={s.sectionTitle}>
        <div>
          <h3>Featured campaigns</h3>
          <p>
            The first item opens in the center. Upload a thumbnail and optionally a video. Only thumbnails load before a click.
          </p>
        </div>
      </div>
      <div className={s.itemGrid}>
        {items.map((x, i) => (
          <fieldset
            className={s.itemCard}
            key={i}
            disabled={busy}
            style={{ minWidth: 0 }}
          >
            <legend>Position {i + 1}</legend>
            <CardMedia kind="hero" poster={x.poster} video={x.video} ratio={x.ratio || ""}
              busy={busy} setBusy={lock} onChange={(field, value) =>
                change(items.map((old, j) => j === i ? { ...old, [field]: value } : old))} />
            {(
              ["title", "category", "destination"] as const
            ).map((k) => (
              <label key={k}>
                {
                  {
                    title: "Display title",
                    category: "Filter category",
                    destination: "Tool or prompt link",
                  }[k]
                }
                <input
                  value={x[k]}
                  onChange={(e) =>
                    change(
                      items.map((old, j) =>
                        j === i ? { ...old, [k]: e.target.value } : old,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                disabled={!i}
                onClick={() => move(i, i - 1)}
              >
                Earlier
              </button>
              <button
                type="button"
                disabled={i === items.length - 1}
                onClick={() => move(i, i + 1)}
              >
                Later
              </button>
              <button
                type="button"
                disabled={items.length === 1}
                onClick={() => change(items.filter((_, j) => j !== i))}
              >
                Remove
              </button>
            </div>
          </fieldset>
        ))}
      </div>
      <div className={s.faqCard}>
        <button
          type="button"
          disabled={busy || items.length >= 10}
          onClick={() =>
            change([
              ...items,
              {
                title: "",
                category: "",
                poster: "",
                video: "",
                destination: "/tools",
              },
            ])
          }
        >
          Add campaign
        </button>
        <button type="button" disabled={busy || !items.length} onClick={save}>
          Publish showcase
        </button>
        <p role="status">{notice}</p>
      </div>
    </div>
  );
}
