// Setup saves an inactive Member row for the personal code. The server
// still decides access, including any live paid or promotional overlay.
export function isFreeAccount(member?: {
  tier?: string;
  status?: string;
  effective_access?: string;
  access_origin?: string | null;
  expires_at?: string | null;
}) {
  return member?.tier === "Member" && member.status === "inactive" &&
    !member.access_origin && !member.expires_at && member.effective_access === "Public";
}
