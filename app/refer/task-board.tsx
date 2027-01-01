"use client";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Inbox,
  RefreshCw,
  ImagePlus,
} from "lucide-react";
import {
  type Task,
  type Entry,
  request,
  signIn,
  labels,
  when,
  reward,
} from "./task-api";
import s from "./tasks.module.css";

type Board = {
  access: "free" | "login" | "setup" | "admin" | "ineligible";
  tasks: Task[];
  entries: Entry[];
};
async function screenshot(file: File) {
  if (!file.size) return null;
  if (
    file.size > 10 * 1024 * 1024 ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw new Error("Choose a PNG, JPEG or WebP image up to 10 MB.");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap)
    throw new Error("Couldn’t read this image. Try a different screenshot.");
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx)
      throw new Error("Image processing unavailable. Try another browser.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const q of [0.85, 0.68, 0.5]) {
      const data = canvas.toDataURL("image/jpeg", q).split(",")[1];
      if (data && data.length <= 700000) return data;
    }
    throw new Error("Crop the screenshot and try again.");
  } finally {
    bitmap.close();
  }
}

function ResponseForm({ task, onSent }: { task: Task; onSent: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const photo = await screenshot(data.get("photo") as File);
      await request("submit", {
        id: task.id,
        note: data.get("note"),
        photo,
        consent: data.has("consent"),
      });
      onSent();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={send} className={s.stack}>
      <label>
        Your {task.kind === "Prompt" ? "prompt" : "response"}
        <textarea
          name="note"
          required
          minLength={20}
          maxLength={4000}
          rows={5}
          placeholder={
            task.kind === "Product video"
              ? "Describe your video and include a private viewing link."
              : "Enter 20 to 4,000 characters."
          }
        />
      </label>
      <label>
        <span className={s.row}>
          <ImagePlus size={18} />
          Screenshot {task.photo_required ? "(required)" : "(optional)"}
        </span>
        <input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          required={task.photo_required}
        />
        <small>
          PNG, JPEG or WebP up to 10 MB. Crop out personal details, codes and
          notifications.
        </small>
      </label>
      <label className={s.check}>
        <input type="checkbox" name="consent" required />
        <span>
          I agree to share my response and any image with Groq for AI screening
          and Fluxora admins for review. Fluxora clears the files and text after
          review or after 30 days.
        </span>
      </label>
      <small>
        One entry per task. You must still be on Free when approved. Premium
        starts immediately on approval.
      </small>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className={s.primary}>
        {busy ? "Sending for review…" : "Submit for review"}
      </button>
    </form>
  );
}

export default function TaskBoard() {
  const [data, setData] = useState<Board>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState("");
  function refresh() {
    setData(undefined);
    setError("");
    setOpen("");
    setVersion((v) => v + 1);
  }
  useEffect(() => {
    let alive = true;
    request<Board>("board")
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((err) => {
        if (alive) setError(err.message);
      });
    return () => {
      alive = false;
    };
  }, [version]);
  const available =
    data?.tasks.filter((t) => !data.entries.some((e) => e.task_id === t.id)) ||
    [];
  return (
    <div className={s.root}>
      <div className={s.head}>
        <h2>Community tasks</h2>
        <button
          onClick={refresh}
          className={s.icon}
          aria-label="Refresh tasks"
          disabled={!data && !error}
        >
          <RefreshCw size={18} />
        </button>
      </div>
      <p className={s.muted}>
        Earn Premium for original work or feedback. No social posts, likes or
        shares required.
      </p>
      {notice && (
        <p role="status" className={s.success}>
          {notice}
        </p>
      )}
      {error ? (
        <p role="alert">
          {error} <button onClick={refresh}>Retry</button>
        </p>
      ) : !data ? (
        <p role="status">Checking tasks…</p>
      ) : (
        <div className={s.columns}>
          <section className={s.stack} aria-label="Open tasks">
            {data.access === "login" && (
              <a href={signIn("/refer?tab=task")} className={s.primary}>
                Sign in to participate <ArrowUpRight size={18} />
              </a>
            )}
            {data.access === "setup" && (
              <a href="/start" className={s.primary}>
                Set up your Free account
              </a>
            )}
            {data.access === "admin" && (
              <a href="/admin/tasks">Manage tasks ↗</a>
            )}
            {data.access === "ineligible" && (
              <p>
                Only eligible Free accounts can enter.{" "}
                <a href="/member">Check your plan</a>
              </p>
            )}
            {!available.length && (
              <div className={s.empty}>
                <Inbox size={32} />
                <h3>No open tasks right now</h3>
                <p>New briefs will appear here when they’re published.</p>
              </div>
            )}
            {available.map((t) => (
              <article key={t.id} className={s.card}>
                <div className={s.head}>
                  <strong className={s.kind}>{t.kind}</strong>
                  <strong className={s.prize}>{reward(t.days)}</strong>
                </div>
                <h3>{t.title}</h3>
                <p className={s.copy}>{t.brief}</p>
                <small>
                  <Clock3 size={15} /> Ends {when(t.ends_at)}
                </small>
                <small>
                  {t.award_limit - t.awarded} of {t.award_limit} awards left ·
                  Screenshot {t.photo_required ? "required" : "optional"}
                </small>
                {data.access === "free" && (
                  <>
                    <button
                      className={open === t.id ? s.secondary : s.primary}
                      aria-expanded={open === t.id}
                      onClick={() => setOpen(open === t.id ? "" : t.id)}
                    >
                      {open === t.id ? "Cancel" : "Enter task"}
                    </button>
                    {open === t.id && (
                      <ResponseForm
                        task={t}
                        onSent={() => {
                          setNotice(
                            "Entry received. Track its review under My entries.",
                          );
                          refresh();
                        }}
                      />
                    )}
                  </>
                )}
              </article>
            ))}
          </section>
          <aside className={s.side}>
            <h3>{data.entries.length ? "My entries" : "How it works"}</h3>
            {data.entries.length ? (
              data.entries.map((e) => (
                <div className={s.item} key={e.id}>
                  <strong>{e.task.title}</strong>
                  <span className={e.state === "approved" ? s.success : s.kind}>
                    {e.state === "approved" && <CheckCircle2 size={16} />}{" "}
                    {labels[e.state]} · {reward(e.task.days)}
                  </span>
                  <small>
                    {e.expires_at
                      ? "Reward ends " + when(e.expires_at)
                      : "Submitted " + when(e.submitted_at)}
                  </small>
                </div>
              ))
            ) : (
              <ol>
                <li>Choose a brief while on Free.</li>
                <li>Send one entry before the deadline.</li>
                <li>After approval, Premium activates on your Free account.</li>
              </ol>
            )}
            <a href="/member">
              View membership <ArrowUpRight size={16} />
            </a>
          </aside>
        </div>
      )}
    </div>
  );
}
