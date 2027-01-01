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
    status("Unpublished changes. Publish showcase to update the homepage.");
  }
  function move(i: number, j: number) {
    const next = items.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    change(next);
    choose(j);
  }
  async function save() {
    const blank = (item: Example) =>
      !item.title.trim() && !item.category.trim() && !item.poster && !item.video &&
      item.destination === "/tools" && !item.ratio;
    const ready = items.filter((item) => !blank(item));
    const invalid = items.findIndex((item) => !blank(item) && !validItem(item));
    if (invalid !== -1) {
      choose(invalid);
      status(
        "Nothing published. Complete or remove this campaign first. Check the title, category, image and destination.",
      );
      return;
    }
    if (!ready.length) {
      status("Complete at least one campaign before publishing.");
      return;
    }
    if (ready.length !== items.length &&
        !window.confirm("Discard empty campaign slots and publish the remaining campaigns?")) return;
    lock(true);
    status("Saving…");
    try {
      const { data, error } = await updateRow<Showcase>("homepage_showcase", "main", { items: ready });
      if (!data || error) throw new Error(error?.message || "No changes published.");
      set(data.items);
      choose(Math.min(record, data.items.length - 1));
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
                    status("Removed from draft. Publish showcase to remove it from the homepage.");
                    choose(Math.min(i, items.length - 2));
                  }}
                >
                  Remove from draft
                </button>
              </div>
            </fieldset>
          ),
      )}
    </div>
  );
}
