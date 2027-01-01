"use client";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  LayoutGrid,
  Maximize2,
  Play,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Example } from "./showcase";
import "./cinematic.css";

function CampaignDialog({ item, close }: { item: Example; close: () => void }) {
  const [failed, fail] = useState(false);
  return (
    <dialog
      aria-label={item.title}
      ref={(el) => {
        if (el && !el.open) {
          el.showModal();
          // Start inside the click that opened the dialog. Keep native controls
          // available if the browser requires another tap.
          const player = el.querySelector("video");
          if (player) {
            player.muted = false;
            void player.play().catch(() => {});
          }
        }
      }}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="fx-panel">
        <button
          className="close"
          aria-label="Close preview"
          onClick={(e) => e.currentTarget.closest("dialog")?.close()}
        >
          <X />
        </button>
        {item.video && !failed ? (
          <video
            controls
            autoPlay
            playsInline
            poster={item.poster}
            src={item.video}
            onError={() => fail(true)}
            aria-label={item.title}
          />
        ) : (
          <img src={item.poster} alt={item.title} />
        )}
        {failed && (
          <button onClick={() => fail(false)}>Video unavailable. Retry</button>
        )}
        <div>
          <strong>{item.title}</strong>
          <a className="primary" href={item.destination}>
            {item.destination === "/tools" ? "Browse tools" : "Explore"}{" "}
            <ArrowUpRight size={17} />
          </a>
        </div>
      </div>
    </dialog>
  );
}
function Poster({ item, hero = false }: { item: Example; hero?: boolean }) {
  const [broken, setBroken] = useState(false);
  return broken ? (
    <span>{item.category}</span>
  ) : (
    <img
      alt=""
      loading={hero ? "eager" : "lazy"}
      decoding="async"
      src={
        posters[item.poster]
          ? "/showcase/mini/" + posters[item.poster] + ".webp"
          : item.poster
      }
      onError={(e) => {
        if (e.currentTarget.getAttribute("src") !== item.poster)
          e.currentTarget.src = item.poster;
        else setBroken(true);
      }}
    />
  );
}
const posters: Record<string, string> = {
  "/showcase/4.jpg": "4",
  "/showcase/flat.webp": "flat",
  "/showcase/fruit.jpg": "fruit",
  "/showcase/pair.jpg": "pair",
  "/showcase/splash.jpg": "splash",
};
function Preview({ item }: { item: Example }) {
  return (
    <video
      aria-hidden="true"
      muted
      loop
      autoPlay
      playsInline
      src={item.video}
      style={{
        position: "absolute",
        inset: 0,
        height: "100%",
        pointerEvents: "none",
        opacity: 0,
      }}
      onPlaying={(e) => { e.currentTarget.style.opacity = "1"; }}
      onError={(e) => { e.currentTarget.style.opacity = "0"; }}
    />
  );
}

function useCampaignPreview(category: string, modal: boolean) {
  const grid = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<number | null>(null);
  useEffect(() => {
    const root = grid.current;
    if (!root || modal) return;
    const touch = matchMedia("(hover: none) and (pointer: coarse)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-preview]"));
    let pointer: { x: number; y: number } | null = null;
    function track(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      pointer = event.type === "pointerleave" ? null : { x: event.clientX, y: event.clientY };
      schedule();
    }
    let frame = 0;
    function update() {
      frame = 0;
      if (document.hidden || reduced.matches) return setPreview(null);
      if (!touch.matches) {
        const hovered = pointer && document.elementFromPoint(pointer.x, pointer.y)?.closest(".card")?.querySelector<HTMLElement>("[data-preview]");
        return setPreview(hovered ? Number(hovered.dataset.preview) : null);
      }
      let best = Infinity;
      let next: number | null = null;
      const bounds = grid.current?.getBoundingClientRect();
      if (!bounds) return;
      const start = Math.max(0, bounds.left);
      const end = Math.min(innerWidth, bounds.right);
      for (const card of cards) {
        const { top, bottom, height, left, right } = card.getBoundingClientRect();
        const visible = Math.min(bottom, innerHeight) - Math.max(top, 0);
        const width = right - left;
        const shown = Math.min(right, end) - Math.max(left, start);
        if (!height || !width || visible < Math.min(height, innerHeight) * 0.6 || shown < width * 0.75) continue;
        const distance = Math.hypot(left + right - start - end, top + bottom - innerHeight);
        if (distance < best) {
          best = distance;
          next = Number(card.dataset.preview);
        }
      }
      setPreview(next);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    schedule();
    root.addEventListener("scroll", schedule, { passive: true });
    root.addEventListener("pointermove", track);
    root.addEventListener("pointerleave", track);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("visibilitychange", schedule);
    touch.addEventListener("change", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", schedule);
      root.removeEventListener("pointermove", track);
      root.removeEventListener("pointerleave", track);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", schedule);
      touch.removeEventListener("change", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, [category, modal]);
  return { grid, preview: modal ? null : preview };
}

function Reel({
  items,
  select,
  modal,
}: {
  items: Example[];
  select: (item: Example) => void;
  modal: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [limited, setLimited] = useState(true);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const root = useRef<HTMLElement>(null);
  const touch = useRef([0, 0]);
  const count = items.length;
  const active = visible && !modal && !paused && !limited;
  const rotate = active && !hover && !focused && count > 1;
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & {
        connection?: EventTarget & {
          saveData?: boolean;
          effectiveType?: string;
        };
      }
    ).connection;
    const update = () =>
      setLimited(
        motion.matches ||
          !!connection?.saveData ||
          /2g/.test(connection?.effectiveType || ""),
      );
    let inView = true;
    const watch = () => setVisible(inView && !document.hidden);
    const observer =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.intersectionRatio >= 0.25;
              watch();
            },
            { threshold: [0, 0.25] },
          )
        : null;
    if (root.current) observer?.observe(root.current);
    if (!observer) watch();
    update();
    motion.addEventListener("change", update);
    connection?.addEventListener("change", update);
    document.addEventListener("visibilitychange", watch);
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", update);
      connection?.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", watch);
    };
  }, []);
  useEffect(() => {
    if (!rotate) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), 5400);
    return () => clearTimeout(timer);
  }, [index, rotate, count]);
  function move(by: number) {
    setIndex((i) => (i + by + count) % count);
  }
  const offsets = count === 1 ? [0] : count === 2 ? [1, 0] : [-1, 1, 0];
  return (
    <section
      id="reel"
      ref={root}
      aria-label="Featured work"
      aria-roledescription="carousel"
      data-playing={active}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      {!limited && (
        <button
          type="button"
          className="motion-shortcut"
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "Resume motion" : "Pause motion"}
        </button>
      )}
      <div
        className="fan"
        onPointerEnter={(e) => setHover(e.pointerType === "mouse")}
        onPointerLeave={() => setHover(false)}
        onTouchStart={(e) => {
          touch.current = [e.touches[0].clientX, e.touches[0].clientY];
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch.current[0],
            dy = e.changedTouches[0].clientY - touch.current[1];
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
            move(dx < 0 ? 1 : -1);
        }}
      >
        {offsets.map((offset) => {
          const key = (index + offset + count) % count,
            item = items[key];
          return (
            <button
              className={"film f" + (offset + 1)}
              data-ratio={item.ratio || undefined}
              key={key}
              onClick={() => (offset ? move(offset) : select(item))}
              aria-label={
                (offset
                  ? "Feature "
                  : item.video
                    ? "Watch full video "
                    : "View ") + item.title
              }
            >
              <Poster item={item} hero />
              {!offset && active && item.video && <Preview item={item} />}
              {!offset && (
                <span className="filmname">
                  <span>{item.title}</span>
                  <i>
                    {item.video ? <Play size={17} fill="currentColor" /> : <Maximize2 size={17} />}
                  </i>
                </span>
              )}
            </button>
          );
        })}
      </div>
      {count > 1 && (
        <div className="reel-controls" data-many={count > 6}>
          <button aria-label="Previous example" onClick={() => move(-1)}>
            <ArrowLeft size={18} />
          </button>
          <div className="dots">
            {items.map((item, i) => (
              <button
                key={i}
                aria-label={"Show " + item.title}
                aria-pressed={index === i}
                className={index === i ? "on" : ""}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
          <button aria-label="Next example" onClick={() => move(1)}>
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
export default function Cinematic({ items }: { items: Example[] }) {
  const [category, filter] = useState("All");
  const [selected, select] = useState<Example | null>(null);
  const { grid, preview } = useCampaignPreview(category, !!selected);
  const categories = [
    "All",
    ...new Set(items.map((x) => x.category).filter((x) => x !== "All")),
  ];
  return (
    <div className="fx-cine">
      <section className="fx-hero">
        <div className="wrap stage">
          <div className="pitch">
            <span className="fx-eyebrow">
              <i />
              AI CREATIVE STUDIO
            </span>
            <h1>
              Turn photos
              <br />
              into <em>ads.</em>
            </h1>
            <p>
              Create product shots and video prompts for your next campaign, all
              from one photo.
            </p>
            <div className="actions" data-hero-actions>
              <a className="primary" href="/start">
                Start creating <ArrowRight size={18} />
              </a>
              <a href="/tools" className="sub">
                <LayoutGrid size={17} />
                Browse tools
              </a>
            </div>
          </div>
          {items.length > 0 && <Reel items={items} select={select} modal={!!selected || preview !== null} />}
        </div>
      </section>
      {items.length > 0 && <section className="wrap examples" aria-label="Made with Fluxora">
        <div className="section-top">
          <h2>Made with Fluxora</h2>
          <div className="chips">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => filter(c)}
                aria-pressed={category === c}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div ref={grid} className="grid" key={category}>
          {items.map(
            (item, i) =>
              (category === "All" || item.category === category) && (
                <article key={i}>
                  <button className="card" onClick={() => select(item)}>
                    <span data-preview={item.video ? i : undefined} className="cover" style={{ aspectRatio: item.ratio?.replace(":", "/") || undefined }}>
                      <Poster item={item} />
                      {preview === i && item.video && <Preview item={item} />}
                      <span className="open">
                        {item.video ? <Play fill="currentColor" /> : <ArrowUpRight />}
                      </span>
                    </span>
                    <strong>{item.title}</strong>
                    <small>{item.category}</small>
                  </button>
                </article>
              ),
          )}
        </div>
      </section>}
      {selected && (
        <CampaignDialog item={selected} close={() => select(null)} />
      )}
    </div>
  );
}
