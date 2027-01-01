"use client";
import { useState } from "react";
import { updateRow } from "../lib/supabase";
import { type Example, type Showcase, validItem } from "../showcase";
import CardMedia from "./card-media";
import s from "./homepage-content-admin.module.css";
export default function ShowcaseEditor({
  items,
  set,
  record,
  choose,
  dirty,
}: {
  items: Example[];
  set: (next: Example[]) => void;
  record: number;
  choose: (i: number) => void;
  dirty: (value: boolean) => void;
}) {
  const [notice, status] = useState("");
  const [busy, lock] = useState(false);
  function change(next: Example[]) {
    set(next);
    dirty(true);
    status("Unsaved changes");
  }
  function move(i: number, j: number) {
    const next = items.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    change(next);
    choose(j);
  }
  async function save() {
    const invalid = items.findIndex((item) => !validItem(item));
    if (invalid !== -1) {
      choose(invalid);
      status(
        "Enter a title, category, poster and destination for each item. Use https:// URLs or local paths starting with /.",
      );
      return;
    }
    lock(true);
    status("Saving…");
    try {
      const { data, error } = await updateRow<Showcase>("homepage_showcase", "main", { items });
      if (!data || error) throw new Error(error?.message || "No changes published.");
      set(data.items);
      dirty(false);
      status("Published. Allow a minute for the homepage to refresh.");
    } catch (e) {
      status(e instanceof Error ? e.message : "Save failed. Retry.");
    } finally {
      lock(false);
    }
  }
  return (
    <div className={s.sectionBlock}>
      <div className={s.showActions}>
        <button
          type="button"
          disabled={busy || items.length >= 10}
          onClick={() => {
            change([...items, { title: "", category: "", poster: "", video: "", destination: "/tools" }]);
            choose(items.length);
          }}
        >
          Add campaign
        </button>
        <button type="button" disabled={busy || !items.length} onClick={save}>
          Publish showcase
        </button>
      </div>
      <p role="status" className={s.notice}>
        {notice || "The first campaign opens in the center. Publishing saves all campaigns."}
      </p>
      {items.map(
        (x, i) =>
          i === record && (
            <fieldset className={s.itemCard} key={i} disabled={busy} style={{ minWidth: 0 }}>
              <legend>Position {i + 1}</legend>
              <CardMedia
                kind="hero"
                poster={x.poster}
                video={x.video}
                ratio={x.ratio || ""}
                busy={busy}
                setBusy={lock}
                onChange={(field, value) =>
                  change(items.map((old, j) => (j === i ? { ...old, [field]: value } : old)))
                }
              />
              {(["title", "category", "destination"] as const).map((k) => (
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
                      change(items.map((old, j) => (j === i ? { ...old, [k]: e.target.value } : old)))
                    }
                  />
                </label>
              ))}
              <div className={s.move}>
                <button type="button" disabled={!i} onClick={() => move(i, i - 1)}>
                  Earlier
                </button>
                <button type="button" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>
                  Later
                </button>
                <button
                  type="button"
                  disabled={items.length === 1}
                  onClick={() => {
                    change(items.filter((_, j) => j !== i));
                    choose(Math.min(i, items.length - 2));
                  }}
                >
                  Remove
                </button>
              </div>
            </fieldset>
          ),
      )}
    </div>
  );
}
