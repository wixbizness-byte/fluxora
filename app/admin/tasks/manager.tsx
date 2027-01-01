"use client";
import Image from "next/image";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowLeft, RefreshCw, Plus } from "lucide-react";
import {
  kinds,
  when,
  reward,
  request,
  signIn,
  labels,
  type Task,
  type Entry,
} from "../../refer/task-api";
import s from "../../refer/tasks.module.css";

type Submission = Pick<Entry, "id" | "task_id" | "submitted_at"> & {
  screening: string | null;
};
type Proof = Submission & { note: string; photo: string | null };
type Dashboard =
  | {
      access: "admin";
      serverTime: number;
      tasks: Task[];
      queue: Submission[];
      total: number;
      recent: Entry[];
    }
  | { access: "login" | "forbidden" };
const defaults = {
  Prompt: [
    1,
    "Write a prompt for an overhead product shot. Include lighting, framing and what should stay unchanged.",
  ],
  "Product video": [
    1,
    "Create a short product demo using Fluxora. Describe your process and include a private viewing link in your response.",
  ],
  "Bug report": [
    2,
    "Tell us how to reproduce a bug. Include your device, expected result and what happened. Remove personal details.",
  ],
  "Canvas test": [
    1,
    "Test a Canvas and tell us which settings you tried, what worked and what could improve.",
  ],
  "Creative challenge": [
    7,
    "Create an original product visual. Include a screenshot and explain your choices. We’ll select the strongest entry after the deadline.",
  ],
} as const;
function Builder({
  busy,
  save,
}: {
  busy: boolean;
  save: (fields: object) => void;
}) {
  const [kind, setKind] = useState<Task["kind"]>("Prompt");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    save({
      title: data.get("title"),
      kind,
      brief: data.get("brief"),
      days: Number(data.get("days")),
      award_limit: Number(data.get("limit")),
      ends_at: new Date(data.get("ends") + "+08:00").toISOString(),
      photo_required: data.has("photo"),
      communityOnly: data.has("community"),
    });
  }
  return (
    <form onSubmit={submit} className={s.card}>
      <h2>New task</h2>
      <label>
        Contribution
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value as Task["kind"])}
        >
          {kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <label>
        Task title
        <input
          name="title"
          placeholder="Give the brief a clear title"
          minLength={3}
          maxLength={90}
          required
        />
      </label>
      <div className={s.stack} key={kind}>
        <label>
          Brief
          <textarea
            name="brief"
            rows={5}
            defaultValue={defaults[kind][1]}
            minLength={12}
            maxLength={1500}
            required
          />
        </label>
        <div className={s.pair}>
          <label>
            Premium days
            <input
              name="days"
              type="number"
              min={1}
              max={30}
              defaultValue={defaults[kind][0]}
              required
            />
          </label>
          <label>
            Max awards
            <input
              name="limit"
              type="number"
              min={1}
              max={500}
              defaultValue={kind === "Creative challenge" ? 1 : 10}
              required
            />
          </label>
        </div>
        <label className={s.check}>
          <input
            type="checkbox"
            name="photo"
            defaultChecked={kind === "Creative challenge"}
          />
          Require a screenshot
        </label>
      </div>
      <label>
        Closes in Manila time
        <input type="datetime-local" required name="ends" />
      </label>
      <label className={s.check}>
        <input name="community" type="checkbox" required />
        This rewards a contribution to Fluxora. No social engagement or public
        posting is required.
      </label>
      <small>
        Review the terms before saving. Publish separately when ready. The last
        award closes remaining entries.
      </small>
      <button disabled={busy} className={s.primary}>
        Save draft
      </button>
    </form>
  );
}
export default function TaskManager() {
  const [data, setData] = useState<Dashboard>();
  const [proof, setProof] = useState<Proof>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [offset, setOffset] = useState(0);
  const [view, setView] = useState<"tasks" | "review" | "new">("tasks");
  const [version, setVersion] = useState(0);
  function refresh(start = 0) {
    setOffset(start);
    setError("");
    setData(undefined);
    setProof(undefined);
    setVersion((v) => v + 1);
  }
  useEffect(() => {
    let alive = true;
    request<Dashboard>("manage", { offset })
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((err) => {
        if (alive) setError(err.message);
      });
    return () => {
      alive = false;
    };
  }, [version, offset]);
  function change(next: typeof view) {
    setView(next);
    setMessage("");
    setProof(undefined);
    setError("");
  }
  async function act(action: string, fields: object) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (action === "inspect") {
        setProof(await request<Proof>("inspect", fields));
        return;
      }
      const result = await request<{ expires_at?: string }>(action, fields);
      if (action === "create") setView("tasks");
      setMessage(
        result.expires_at
          ? "Approved. Premium is active until " + when(result.expires_at)
          : action === "create"
            ? "Draft saved. Publish it when you’re ready."
            : action === "publish"
              ? "Published on the Task tab."
              : action === "pause"
                ? "Entries paused. Existing submissions can still be reviewed."
                : "Entry declined.",
      );
      refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={s.admin}>
      <div className={s.root}>
        <div className={s.head}>
          <a href="/admin">
            <ArrowLeft size={16} /> Admin
          </a>
          <a href="/refer?tab=task">View Task tab ↗</a>
        </div>
        <div className={s.head}>
          <h1>Community tasks</h1>
          <button
            className={s.icon}
            disabled={busy}
            aria-label="Refresh"
            onClick={() => refresh()}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        {!data && !error && <p role="status">Checking access…</p>}
        {data?.access === "login" && (
          <a className={s.primary} href={signIn("/admin/tasks")}>
            Sign in with Google
          </a>
        )}
        {data?.access === "forbidden" && (
          <form action="/prompts/logout?returnTo=/admin/tasks" method="post">
            <p>Sign in with a Fluxora admin account.</p>
            <button>Switch account</button>
          </form>
        )}
        {data?.access === "admin" && (
          <nav className={s.row} aria-label="Task manager">
            <button
              disabled={busy}
              aria-pressed={view === "tasks"}
              onClick={() => change("tasks")}
            >
              Tasks
            </button>
            <button
              disabled={busy}
              aria-pressed={view === "review"}
              onClick={() => change("review")}
            >
              Review ({data.total})
            </button>
            <button
              disabled={busy}
              aria-pressed={view === "new"}
              onClick={() => change("new")}
            >
              <Plus size={16} /> New task
            </button>
          </nav>
        )}
        {message && (
          <p role="status" className={s.success}>
            {message}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {data?.access === "admin" && (
          <>
            {view === "new" && (
              <div className={s.editor}>
                <Builder busy={busy} save={(fields) => act("create", fields)} />
              </div>
            )}
            {view === "tasks" && (
              <section className={s.stack}>
                {!data.tasks.length && (
                  <div className={s.empty}>
                    <h2>No tasks yet</h2>
                    <p>
                      Create a private draft, then publish it to open
                      submissions.
                    </p>
                    <button className={s.primary} onClick={() => change("new")}>
                      Create first task
                    </button>
                  </div>
                )}
                {data.tasks.map((t) => {
                  const closed =
                    t.awarded >= t.award_limit ||
                    Date.parse(t.ends_at) <= data.serverTime;
                  return (
                    <article key={t.id} className={s.card}>
                      <div className={s.head}>
                        <strong className={s.kind}>
                          {t.kind} ·{" "}
                          {closed
                            ? "Closed"
                            : t.active
                              ? "Open"
                              : "Unpublished"}
                        </strong>
                        <strong>
                          {t.awarded} / {t.award_limit} awarded
                        </strong>
                      </div>
                      <h3>{t.title}</h3>
                      <p className={s.copy}>{t.brief}</p>
                      <small>
                        {reward(t.days)} · Ends {when(t.ends_at)} · Screenshot{" "}
                        {t.photo_required ? "required" : "optional"}
                      </small>
                      {!closed && (
                        <button
                          disabled={busy}
                          className={t.active ? s.secondary : s.primary}
                          onClick={() =>
                            act(t.active ? "pause" : "publish", { id: t.id })
                          }
                        >
                          {t.active ? "Pause entries" : "Publish task"}
                        </button>
                      )}
                    </article>
                  );
                })}
              </section>
            )}
            {view === "review" && (
              <div className={s.columns}>
                <section className={s.stack}>
                  {!data.queue.length && <h3>No entries waiting here</h3>}
                  {data.queue.map((e) => {
                    const t = data.tasks.find((t) => t.id === e.task_id);
                    const selected = proof?.id === e.id;
                    return (
                      <article className={s.card} key={e.id}>
                        <strong className={s.kind}>
                          Entry {e.id.slice(0, 8)} · {when(e.submitted_at)}
                        </strong>
                        <h3>{t?.title}</h3>
                        {selected && (
                          <>
                            <p className={s.copy}>{t?.brief}</p>
                            <h4>Member response</h4>
                            <p className={s.copy}>{proof.note}</p>
                            {proof.photo && (
                              <Image
                                unoptimized
                                width={1200}
                                height={1200}
                                className={s.proof}
                                src={"data:image/jpeg;base64," + proof.photo}
                                alt="Private submission screenshot"
                              />
                            )}
                          </>
                        )}
                        <p>
                          AI screening ·{" "}
                          {(selected ? proof.screening : e.screening) ||
                            "No result yet. Review manually."}
                        </p>
                        {!selected ? (
                          <button
                            disabled={busy}
                            onClick={() => act("inspect", { id: e.id })}
                          >
                            Review entry
                          </button>
                        ) : (
                          t && (
                            <>
                              <small>
                                {t.award_limit - t.awarded} awards left.
                                Approval activates Premium immediately. The last
                                award closes all other entries. Decisions are
                                final.
                              </small>
                              <div className={s.row}>
                                <button
                                  className={s.primary}
                                  disabled={busy}
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        "Activate " +
                                          reward(t.days) +
                                          " for this member now?",
                                      )
                                    )
                                      void act("approve", { id: e.id });
                                  }}
                                >
                                  Approve · {reward(t.days)}
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        "Decline this entry and clear its evidence?",
                                      )
                                    )
                                      void act("decline", { id: e.id });
                                  }}
                                >
                                  Decline
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => setProof(undefined)}
                                >
                                  Close
                                </button>
                              </div>
                            </>
                          )
                        )}
                      </article>
                    );
                  })}
                  <div className={s.row}>
                    {offset > 0 && (
                      <button
                        disabled={busy}
                        onClick={() => refresh(offset - 20)}
                      >
                        Previous
                      </button>
                    )}
                    {data.total > offset + 20 && (
                      <button
                        disabled={busy}
                        onClick={() => refresh(offset + 20)}
                      >
                        Next
                      </button>
                    )}
                  </div>
                </section>
                <aside className={s.side}>
                  <h3>Recent decisions</h3>
                  {!data.recent.length && <p>No decisions yet.</p>}
                  {data.recent.map((e) => (
                    <div className={s.item} key={e.id}>
                      <strong>
                        {data.tasks.find((t) => t.id === e.task_id)?.title}
                      </strong>
                      <small>
                        {e.id.slice(0, 8)} · {labels[e.state]}
                      </small>
                      {e.expires_at && (
                        <small>Until {when(e.expires_at)}</small>
                      )}
                    </div>
                  ))}
                </aside>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
