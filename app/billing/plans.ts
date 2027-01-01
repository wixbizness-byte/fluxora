import type { AccessPlan, PricingResource } from "../content";

export type Payments = 1 | 2 | 3;
export type Plan = AccessPlan & { price_php: number };
export type Query = Record<string, string | string[] | undefined>;
export const contact = "https://t.me/meimeiwix";
export const daysBetween = 30;

export function planId(value: Query[string]) {
  if (value === undefined) return "";
  const id = typeof value === "string" ? value.trim().toLowerCase() : "";
  return id === "tools-monthly" ? "tool" : id || "!";
}

export function payments(value: Query[string]): Payments {
  return value === "2" ? 2 : value === "3" ? 3 : 1;
}

export function validPlan(plan: AccessPlan): plan is Plan {
  return plan.is_active && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(plan.id)
    && typeof plan.price_php === "number" && Number.isSafeInteger(plan.price_php)
    && plan.price_php > 0;
}

export function tier(plan: Plan) {
  return plan.member_tier ?? (plan.id === "tool" ? "Tool" : plan.id === "creator" ? "Creator" : "Premium");
}

export function title(plan: Plan) {
  return plan.title.replace(/\s*\(₱?[\d,]+\)\s*$/i, "").trim() || tier(plan);
}

export function peso(amount: number) {
  return "₱" + amount.toLocaleString("en-PH");
}

export function duration(plan: Plan) {
  return plan.duration_days ? plan.duration_days + " days" : tier(plan) === "Tool" ? "30 days" : "One-time purchase";
}

export function schedule(plan: Plan, requested: Payments) {
  const count = tier(plan) === "Tool" || requested > plan.price_php ? 1 : requested;
  const base = Math.floor(plan.price_php / count);
  return Array.from({ length: count }, (_, i) => ({
    due: i === 0 ? "Today" : "Day " + (i * daysBetween),
    amount: base + (i === 0 ? plan.price_php % count : 0),
  }));
}

export function planUrl(page: "pricing" | "checkout", plan: Plan, count: Payments) {
  const id = plan.id === "tool" ? "tools-monthly" : plan.id;
  const n = schedule(plan, count).length;
  return "/" + page + "?plan=" + encodeURIComponent(id) + (n > 1 ? "&installments=" + n : "");
}

export function included(resource: PricingResource, plan: Plan) {
  if (tier(plan) === "Creator") return true;
  if (tier(plan) === "Tool") return resource.tool_type === "Tool" && resource.access_level === "All";
  return resource.tool_type !== "Workflow" && ["All", "Premium"].includes(resource.access_level);
}

export function catalogText(text: string) {
  return text.replace(/\b(?:custom\s*)?gpts?\b/gi, word => /s$/i.test(word) ? "Plugins" : "Plugin");
}
