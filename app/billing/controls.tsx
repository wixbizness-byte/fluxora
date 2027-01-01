import { type Payments, type Plan, tier, schedule, peso } from "./plans";
import s from "./billing.module.css";

export function PaymentOptions({ count, onChange, label }: {
  count: Payments; onChange: (count: Payments) => void; label: string;
}) {
  return <fieldset className={s.terms}>
    <legend>{label}</legend>
    <div>{([1, 2, 3] as const).map(n => (
      <label key={n}>
        <input type="radio" name="payments" value={n} checked={count === n} onChange={() => onChange(n)}/>
        <span>{n === 1 ? "Pay in full" : n + " payments"}</span>
      </label>
    ))}</div>
  </fieldset>;
}

export function Timeline({ plan, count }: {plan: Plan; count: Payments}) {
  return <ol className={s.timeline} aria-label={plan.title + " payment schedule"}>
    {schedule(plan, count).map(p => <li key={p.due}><span>{p.due}</span><b>{peso(p.amount)}</b></li>)}
  </ol>;
}

// A sheet stack, a continuous loop and a folded fan share the same line weight.
export function PlanMark({ plan }: {plan: Plan}) {
  const kind = tier(plan);
  return <svg viewBox="-60 -60 120 120" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true" focusable="false">
    {kind === "Tool" ? Array.from({length:10}, (_,i) =>
      <rect key={i} x="-33" y="-33" width="66" height="66" rx="6"
        transform={`translate(0 ${i*4.7-21}) scale(1 .56) rotate(45)`}/>)
    : kind === "Premium" ? Array.from({length:30}, (_,i) =>
      <ellipse key={i} cx="26" cy="0" rx="21" ry="14"
        transform={`rotate(${i*12}) rotate(45 26 0)`}/>)
    : Array.from({length:20}, (_,i) =>
      <rect key={i} x="-33" y="-33" width="66" height="66" rx="5"
        transform={`translate(${i*1.15-11} ${10-i}) rotate(${i*4-28}) scale(.83 1)`}/>)}
  </svg>;
}
