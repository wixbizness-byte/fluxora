import Image from "next/image";
import { useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Film,
  Image as ImageIcon,
  Pencil,
  Search,
  Wrench,
} from "lucide-react";
import { validURL } from "../showcase";
import s from "./workspace.module.css";

export type Entry = {
  group: "campaigns" | "gallery" | "tools" | "faq";
  index: number;
  name: string;
  detail: string;
  poster?: string;
  video?: boolean;
  visible: boolean;
  draft?: boolean;
};
const groups = {
  campaigns: ["Campaigns", Film],
  gallery: ["Gallery", ImageIcon],
  tools: ["Featured tools", Wrench],
  faq: ["Homepage FAQ", CircleHelp],
} as const;
const pageSize = 8;

export default function ContentIndex({
  entries,
  select,
  unavailable,
}: {
  entries: Entry[];
  unavailable: string[];
  select: (id: string, index?: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(0);
  const filtered = entries.filter(
    (e) =>
      (filter === "all" || filter === e.group) &&
      [e.name, e.detail, groups[e.group][0]].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  const last = Math.max(0, Math.ceil(filtered.length / pageSize) - 1);
  const offset = Math.min(page, last) * pageSize;
  return (
    <>
      {!!unavailable.length && (
        <p className={s.error} role="alert">
          Failed to load {unavailable.map((k) => groups[k as Entry["group"]][0]).join(", ")}.{" "}
          <button onClick={() => location.reload()}>Reload</button>
        </p>
      )}
      <div className={s.metrics}>
        {Object.entries(groups).map(([key, [label, Icon]]) => {
          const group = entries.filter((e) => e.group === key);
          const failed = unavailable.includes(key);
          const shown = group.filter((e) => e.visible).length;
          return (
            <button className={s.stat} key={key} onClick={() => select(key)}>
              <span>
                <Icon />
              </span>
              <span>{label}</span>
              <ArrowUpRight />
              <strong>{failed ? "—" : group.length}</strong>
              <small>
                {failed
                  ? "Unavailable"
                  : key === "campaigns"
                    ? group.filter((e) => e.video).length + " with video"
                    : shown + " visible"}
              </small>
            </button>
          );
        })}
      </div>
      <section className={s.sheet} aria-label="Homepage content">
        <div className={s.toolbar}>
          <h2>Homepage content</h2>
          <label>
            <Search />
            <input
              aria-label="Search content"
              type="search"
              placeholder="Search content"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </label>
          <select
            aria-label="Filter by section"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="all">All sections</option>
            {Object.entries(groups).map(([key, [label]]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Content</th>
              <th>Section</th>
              <th>Format</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(offset, offset + pageSize).map((entry) => {
              const [label, Icon] = groups[entry.group];
              return (
                <tr key={entry.group + entry.index}>
                  <td>
                    <div className={s.item}>
                      <div className={s.thumb}>
                        <Icon />
                        {validURL(entry.poster) && !/\.(mp4|webm|mov)(?:[?#]|$)/i.test(entry.poster) && (
                          <Image
                            unoptimized
                            width={40}
                            height={40}
                            key={entry.poster}
                            loading="lazy"
                            src={entry.poster}
                            alt=""
                            onError={(e) => {
                              e.currentTarget.hidden = true;
                            }}
                          />
                        )}
                      </div>
                      <div>
                        <strong title={entry.name}>{entry.name}</strong>
                        <small>{entry.detail}</small>
                      </div>
                    </div>
                  </td>
                  <td>{label}</td>
                  <td>
                    {entry.group === "faq" ? "Text" : entry.video ? "Video" : entry.poster ? "Image" : "None"}
                  </td>
                  <td>
                    <span
                      className={s.status}
                      data-state={entry.draft ? "draft" : entry.visible ? "visible" : "hidden"}
                    >
                      {entry.draft ? "Edited" : entry.visible ? "Visible" : "Hidden"}
                    </span>
                  </td>
                  <td>
                    <button
                      className={s.edit}
                      aria-label={"Edit " + entry.name}
                      onClick={() => select(entry.group, entry.index)}
                    >
                      <Pencil />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!filtered.length && (
          <div className={s.empty}>
            No matching content.{" "}
            <button
              onClick={() => {
                setQuery("");
                setFilter("all");
                setPage(0);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
        <div className={s.pager}>
          <span role="status">
            {filtered.length ? offset + 1 : 0}–{Math.min(filtered.length, offset + pageSize)} of{" "}
            {filtered.length} items
          </span>
          <button
            aria-label="Previous page"
            disabled={!offset}
            onClick={() => setPage(offset / pageSize - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next page"
            disabled={offset / pageSize >= last}
            onClick={() => setPage(offset / pageSize + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </section>
    </>
  );
}
