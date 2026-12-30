"use client";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Image as Photo,
  LayoutGrid,
  Maximize2,
  Play,
  Pause,
  Video,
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
        if (el && !el.open) el.showModal();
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
            muted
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
const clips: Record<string, string> = {
  "/showcase/shoes.mp4": "shoes",
  "/showcase/citrus.mp4": "citrus",
  "/showcase/beauty.mp4": "beauty",
  "/showcase/red.mp4": "red",
};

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
  const video = useRef<HTMLVideoElement>(null);
  const touch = useRef([0, 0]);
  const count = items.length;
  const active = visible && !modal && !paused && !limited;
  // Keep a paused frame in place. Never start a full campaign in the carousel.
  const showClip = visible && !modal && !limited;
  useEffect(() => {
    const player = video.current;
    if (!player) return;
    if (!active) player.pause();
    else
      void player.play().catch(() => {
        /* The poster stays visible if autoplay is blocked. */
      });
  }, [active, index, showClip]);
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
            item = items[key],
            clip = clips[item.video];
          return (
            <button
              className={"film f" + (offset + 1)}
              key={key}
              onClick={() => (offset ? move(offset) : select(item))}
              aria-label={
                (offset ? "Feature " : item.video ? "Play " : "View ") +
                item.title
              }
            >
              <Poster item={item} hero />
              {!offset && showClip && clip && (
                <video
                  ref={video}
                  aria-hidden="true"
                  tabIndex={-1}
                  muted
                  playsInline
                  preload="none"
                  loop
                  disablePictureInPicture
                  src={"/showcase/mini/" + clip + ".mp4"}
                  onPlaying={(e) => (e.currentTarget.dataset.ready = "true")}
                  onError={(e) => e.currentTarget.removeAttribute("data-ready")}
                />
              )}
              {!offset && (
                <>
                  <span className="media-tag">
                    {item.video ? (
                      <>
                        <Video size={15} />
                        Video
                      </>
                    ) : (
                      <>
                        <Photo size={15} />
                        Photo
                      </>
                    )}
                  </span>
                  <span className="filmname">
                    <span>{item.title}</span>
                    <i>
                      {item.video ? (
                        <Play fill="currentColor" size={17} />
                      ) : (
                        <Maximize2 size={17} />
                      )}
                    </i>
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <div className="reel-controls" data-many={count > 6}>
        {count > 1 && (
          <>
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
          </>
        )}
        {!limited && (
          <button
            className="pause"
            aria-label={paused ? "Resume previews" : "Pause previews"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        )}
      </div>
    </section>
  );
}
export default function Cinematic({ items }: { items: Example[] }) {
  const [category, filter] = useState("All");
  const [selected, select] = useState<Example | null>(null);
  const categories = [
    "All",
    ...new Set(items.map((x) => x.category).filter((x) => x !== "All")),
  ];
  return (
    <div className="fx-cine">
      <section className="fx-hero">
        <svg
          className="waves"
          aria-hidden="true"
          viewBox="0 0 1500 640"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="wire">
              <stop stopColor="#723bfa" stopOpacity="0" />
              <stop offset=".41" stopColor="#723bfa" />
              <stop offset=".68" stopColor="#ae91ff" />
              <stop offset="1" stopColor="#723bfa" />
            </linearGradient>
          </defs>
          {Array.from({ length: 42 }, (_, i) => (
            <path
              key={i}
              d={`M-20 ${430 + 6 * i} C410 ${910 - 5 * i} 715 ${212 + i * 9} 984 ${348 + i * 3} S1360 ${435 - i * 7} 1570 ${60 + i * 5}`}
              fill="none"
              stroke="url(#wire)"
              strokeWidth=".85"
            />
          ))}
        </svg>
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
              <a className="primary" href="/start?quiz=1">
                Help me choose <ArrowRight size={18} />
              </a>
              <a href="/tools" className="sub">
                <LayoutGrid size={17} />
                Browse tools
              </a>
            </div>
          </div>
          <Reel items={items} select={select} modal={!!selected} />
        </div>
      </section>
      <section className="wrap examples" aria-label="Made with Fluxora">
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
        <div className="grid" key={category}>
          {items.map(
            (item, i) =>
              (category === "All" || item.category === category) && (
                <article key={i}>
                  <button className="card" onClick={() => select(item)}>
                    <span className="cover">
                      <Poster item={item} />
                      <span className="media-tag">
                        {item.video ? (
                          <>
                            <Play size={13} /> Play
                          </>
                        ) : (
                          <Photo size={15} />
                        )}
                      </span>
                      <span className="open">
                        <ArrowUpRight />
                      </span>
                    </span>
                    <strong>{item.title}</strong>
                    <small>{item.category}</small>
                  </button>
                </article>
              ),
          )}
        </div>
      </section>
      {selected && (
        <CampaignDialog item={selected} close={() => select(null)} />
      )}
    </div>
  );
}
