"use client";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Image as Photo,
  LayoutGrid,
  Maximize2,
  Play,
  Video,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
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
      src={item.poster}
      onError={() => setBroken(true)}
    />
  );
}
export default function Cinematic({ items }: { items: Example[] }) {
  const [index, setIndex] = useState(0);
  const [category, filter] = useState("All");
  const [selected, select] = useState<Example | null>(null);
  const touch = useRef([0, 0]);
  const count = items.length;
  function move(by: number) {
    setIndex((old) => (old + by + count) % count);
  }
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
          <section id="reel" aria-label="Featured work">
            <div
              className="fan"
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
              {(count === 1 ? [0] : count === 2 ? [1, 0] : [-1, 1, 0]).map(
                (offset) => {
                  const item = items[(index + offset + count) % count];
                  return (
                    <button
                      className={"film f" + (offset + 1)}
                      key={offset}
                      onClick={() => (offset ? move(offset) : select(item))}
                      aria-label={
                        (offset ? "Feature " : item.video ? "Play " : "View ") +
                        item.title
                      }
                    >
                      <Poster item={item} hero key={item.poster} />
                      {!offset && (
                        <>
                          <span className="media-tag">
                            {item.video ? (
                              <>
                                <Video size={15} /> Video
                              </>
                            ) : (
                              <>
                                <Photo size={15} /> Photo
                              </>
                            )}
                          </span>
                          <span className="filmname" aria-live="polite">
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
                },
              )}
            </div>
            {count > 1 && (
              <div className="reel-controls">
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
        </div>
      </section>
      <section className="wrap examples">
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
        <div className="grid">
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
