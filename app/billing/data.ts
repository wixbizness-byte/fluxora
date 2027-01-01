import type { AccessPlan, PaymentSettings, PricingResource } from "../content";
import { queryRows, isSupabaseConfigured } from "../lib/supabase";
import { validPlan } from "./plans";

// Payment instructions must come from the currently published offer.
async function rows<T>(table: string, query: string): Promise<T[] | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await queryRows<T>(table, query);
    return !error && Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export async function offers() {
  const data = await rows<AccessPlan>("access_plans",
    "select=id,title,price_php,member_tier,duration_days,features,is_active,checkout_enabled,sort_order&is_active=eq.true&order=sort_order.asc");
  return data?.filter(validPlan) ?? [];
}

export function catalog() {
  return rows<PricingResource>("pricing_resources_public",
    "select=slug,title,short_description,image_url,access_level,tool_type,sort_order&order=sort_order.asc,title.asc");
}

export async function recipient() {
  const settings = await rows<PaymentSettings>("payment_settings",
    "select=payment_label,payment_number,qr_image_url,qr_alt_text,is_active&is_active=eq.true&id=eq.main&limit=1");
  const payment = settings?.[0];
  return payment?.is_active && payment.payment_number?.trim() ? payment : null;
}
