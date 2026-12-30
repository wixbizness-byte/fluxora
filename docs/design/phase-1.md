# Fluxora design audit · 30 December 2026

**Decision for the first prototype:** put a real product transformation and a direct route to its tool in the first screen. Preserve the current name and working access rules. Use the new charcoal, violet and lime system for the comparison. Keep the decision between three layouts open.

## Evidence and limits

Reviewed 43 Next.js page entry files identified from merged changes and navigation across [Fluxora](https://github.com/wixbizness-byte/fluxora), [Tools](https://github.com/wixbizness-byte/tool-directiory) and [Prompts](https://github.com/wixbizness-byte/fluxora-prompt-gallery). The main project forwards several routes through next.config.ts. Review each origin independently before implementation. This inventory may miss unlinked pages. It excludes API routes and separate Canvas HTML files.

Chromium checked 49 paths at 390×844 and 1440×900 while signed out, including alternate URLs and diagnostic probes. See [measurements](measurements.md) for final paths, viewport widths, document heights and heading counts. Measurements are snapshots after a short wait. Content and lazy loading can change. Login handoffs, protected dashboards, purchases, redemption, real claims and generation were not exercised. Dynamic invite and campaign states were reviewed from source. No production data was changed.

## Priorities

| Priority | Evidence | Design response and test |
|---|---|---|
| First | Home opens with a generic promise and two choices. Output gallery follows destinations and featured tools. Mobile document height was 4,939px. | Move a real example above the directory. Test whether a seller can name the result and choose a tool without scrolling. |
| First | A direct GET to /tools/open without a valid target landed on tool-directory-ochre.vercel.app/tools. The fallback in Tools app/open/route.ts constructs a URL relative to request.url. | Use the approved public origin for the internal fallback. Test missing, expired, member-only and valid external targets separately. This reproduces a fallback leak. It does not establish the cause of every Google login failure. |
| First | Home, Tools and Prompts use dark backgrounds with violet and gold. Member and Refer open on white. Header actions and logo treatments also change. | Define one header, account action, focus treatment and dark surface set. Test the complete Home → Tools → Member → return journey across all three projects. |
| First | Prompt admin and referral login rendered 414px wide in a 390px viewport. The shared five-link flex shortcut strip has no wrapping rule. | Wrap the shortcuts or use a disclosure. At 320, 360 and 390px require scrollWidth ≤ clientWidth and verify all actions remain reachable. |
| Next | The leaderboard measured 38,833px tall on mobile and 17,871px on desktop. | Start with top entries, the viewer’s rank if available and a paged list. Restore position when returning from a profile. |
| Next | Signed-out Member and Refer each rendered two h1 elements. The Tools admin gate still says Meimei. | Give the current task one primary heading, make sign-in subordinate and align visible branding after checking ownership. |
| Next | The shop explicitly says purchases are disabled. Membership checkout is separate. | Keep preview availability adjacent to the product and price. Never use an active Buy control for a disabled offer. |
| Later | Impeccable on the collected source reported four font warnings and one grid-background warning. The main global CSS still includes DM Sans, Fraunces and wine colors while layouts load Inter. | Trace computed styles before pruning. Keep Inter for working controls. Test distinct display typography and photographic composition before adding a new font. These warnings are suggestions, not confirmed defects. |

## Page inventory and review decisions

Each table covers page templates, including alternate public paths where relevant. Recommendations for gated screens describe checks to perform with authorized fixtures.

### Main project · 15 templates

| Path | Decision |
|---|---|
| / | Lead with an example and tool action. Move community, course and unrelated destinations below the creation path. |
| /start | Keep the optional quiz and skip path. Replace a disabled loading label with an announced state and retry on failure. |
| /pricing | Place payment total, installment count and timing together. Retain the selected offer into checkout. |
| /checkout | Summarize the exact plan above payment instructions. Keep redemption visible and distinguish proof submission from activation. |
| /member | Unify the theme, clarify sign-in and surface access, credits and expiry before secondary activity. |
| /members | Maintain the permanent redirect to /member. Avoid duplicate account navigation. |
| /refer | Explain eligibility before sharing. Keep the referral link, earned rewards and pending state distinct. |
| /ref/[code] | Preserve attribution through login. Separate invalid, already claimed and eligible states. |
| /shop | Show availability before search when there is a single listing. Avoid duplicate category labels. |
| /shop/[slug] | Keep the full preview and a clear catalog return path. Show the actual availability. |
| /admin | Use a consistent protected entry and a clear way out. |
| /admin/accounts | Label the selected account, tier and expiration before saving. |
| /admin/orders | Keep payment evidence, status and decision together. Require a visible pending state during updates. |
| /admin/shop | Separate saved drafts, preview and publish actions. |
| /admin/start | Preview the quiz and validate each tool destination before publishing changes. |

### Tools project · 5 templates

| Path | Decision |
|---|---|
| /tools | Put search and browse by outcome first. Keep Ask Fluxora available without competing with search. Supply a poster fallback for featured media. |
| /tools/welcome | Keep the original destination after the name step. Test existing and new members separately. |
| /trial | Show actual duration, access and eligibility beside the action. Keep sign-in separate from activation confirmation. |
| /trial/[slug] | Identify the exact tool, duration and limits of a restricted trial. Explain expired links and provide an exit. |
| /tools/admin | Resolve the Meimei label and use the shared admin entry pattern. Test edits at phone width. |

The /legacy archive and /tools/legacy both rendered an archive. Label archived items clearly and return visitors to active tools. A dedicated archive template was not confirmed in the source sample.

### Prompt gallery project · 23 templates

| Path | Decision |
|---|---|
| /prompts | Reduce the tall introduction. Expose the first actual examples and image/video filter earlier. |
| /prompts/prompt/[slug] | Keep the reference, access state and Copy action in one reading order. Restore grid position on return. |
| /prompts/saved | Distinguish a signed-out visitor from a signed-in empty collection. |
| /prompts/submit | Explain submission requirements and review status before upload. Preserve drafts on failure. |
| /prompts/u/[username] | Emphasize published work. Keep profile details compact and label verification accurately. |
| /prompts/leaderboard | Paginate, label the active period and keep ranks readable without color. |
| /prompts/welcome | Show an editable name and clear completion step. Return to the originating task. |
| /prompts/member-login | Preserve the approved return path. Offer recovery if login is interrupted. |
| /prompts/referrer-login | Explain why Google verification is needed and retain referral intent. |
| /prompts/redeem via /redeem | Keep the code field accessible. Preserve link-specific Gmail entry, eligibility and the existing membership comparison rules. |
| /prompts/redeem/admin via /redeem/admin | Separate uses allowed, uses consumed, tier and expiry. Confirm before issuing links. |
| /prompts/ads via /ads | Preserve full media aspect ratio, duration and a visible pause control in preview. Separate archive from edit. |
| /prompts/admin/ads | Keep its redirect to the ads manager and avoid a duplicate editor. |
| /prompts/admin | Fix the shared shortcut strip and give operations a predictable hierarchy. |
| /prompts/admin/member-access | Make the target account and current access unmistakable before a change. |
| /prompts/admin/configs | Group reward configuration by period and validate before saving. |
| /prompts/admin/harvester | Expose source, progress, failure and retry without obscuring live status. |
| /prompts/admin/tasks | Show task criteria and reward together with a member-facing preview. |
| /prompts/admin/analytics | Label date range, metric definition and empty periods. Provide a table alternative. |
| /prompts/admin/referral-login | Fix shortcut overflow and preserve the requested dashboard after authorization. |
| /prompts/admin/referrals via /refer/admin | Separate pending, credited and reviewed referrals. Keep filters when returning from detail. |
| /prompts/admin/referrals/tree via /refer/admin/tree | Provide a keyboard-accessible list alternative to the relationship view. |
| /prompts/admin/referral-risk via /refer/admin/risk | Show reasons and review status beside each flag. Separate inspection from enforcement. |

## Reference collection

Reviewed official pages on 30 December 2026. These are layout and interaction references. Use Fluxora-owned work in prototypes.

| Reference | Observed pattern | Fluxora experiment |
|---|---|---|
| [Runway](https://runway.com/) | Product routes sit alongside advertising, retail and other industry routes. | Test footwear and beauty examples as entry points alongside the tool name. Keep the industry list short. |
| [Magnific Creative Suite](https://www.magnific.com/ai) | Media types organize the catalog. Workflows are a separate route. | Let creators browse by image, video prompt or workflow before choosing a specific tool. Avoid a large model menu. |
| [CapCut AI Ad Generator](https://www.capcut.com/tools/ai-ad-generator) | Navigation separates editing existing content, finding inspiration and generating new work. | Start with the task a seller already understands. Compare “I have a product photo” with “Browse examples”. |

## Order of work

1. Establish the same sample inputs, true outputs and launch destinations for the three directions in the [review plan](review.md).
2. Compare phone and desktop versions side by side. Record completion and confusion for the same tasks.
3. After selection, implement the shared header, accessible controls and one complete creation path before spreading styles to account, billing, admin and Canvas surfaces. Track the redirect issue separately so it can be fixed independently.
