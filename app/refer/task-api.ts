export const kinds = [
  "Prompt",
  "Product video",
  "Bug report",
  "Canvas test",
  "Creative challenge",
] as const;
export type Task = {
  kind: (typeof kinds)[number];
  id: string;
  title: string;
  brief: string;
  days: number;
  ends_at: string;
  award_limit: number;
  awarded: number;
  photo_required: boolean;
  active: boolean;
};
export type Entry = {
  id: string;
  task_id: string;
  submitted_at: string;
  state: "pending" | "approved" | "declined" | "expired" | "closed";
  expires_at: string | null;
  task: Pick<Task, "days" | "title">;
};
export const labels = {
  pending: "In review",
  approved: "Approved",
  declined: "Declined",
  expired: "Review expired",
  closed: "All awards claimed",
};
export const reward = (days: number) =>
  days + " Premium day" + (days === 1 ? "" : "s");
export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  }) + " PHT";
export const signIn = (returnTo: string) =>
  "/prompts/member-login?auto=1&returnTo=" + encodeURIComponent(returnTo);
export async function request<T>(
  action: string,
  args: object = {},
): Promise<T> {
  const res = await fetch("/prompts/api/community-tasks", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...args, action }),
  });
  const data = await res.json().catch(() => null);
  if (action === "manage" && ["login", "forbidden"].includes(data?.access))
    return data;
  if (!res.ok || !data)
    throw new Error(
      data?.error ||
        (res.status === 401
          ? "Sign in again and refresh."
          : "Couldn’t reach the task service. Refresh to check status."),
    );
  return data;
}
