# Fluxora design foundation

Selected for Phase 3. Cinematic for home, Creator Hub for browsing. Keep Start creating and Browse tools visible on mobile. Start with [product intent](PRODUCT.md), the [audit](docs/design/phase-1.md) and [preview tokens](docs/design/design-tokens.css).

## Visual hierarchy

The work should catch the eye first. Place a real product output, the name of what it is and a next step together. Keep raw products and their transformations in the same crop whenever practical. Preserve product colors and labels. Use a plain charcoal field under mixed footage. Keep instructional copy outside busy pixels. Reserve the DNA motif for a quiet brand detail when it helps recognition.

## Color

| Role | Pairing | Contrast | Use |
|---|---|---:|---|
| Base | #F7F7FA on #18181C | 16.6:1 | Body and headings |
| Brand | White on #723BFA | 5.64:1 | Selected view, active tool, brand mark |
| Action | #18181C on #B9F500 | 13.59:1 | One main action in the current task |
| Avoid | #723BFA on #18181C | 3.14:1 | Too little contrast for normal text |
| Avoid | White on #B9F500 | 1.30:1 | Unreadable label |

Treat 75% charcoal, 20% violet and 5% lime as a rough upper guide to accent coverage, excluding media. A working screen may use much less color. Use light lavender for inline links and underline them. Pair state colors with text and an icon. Use a 2px pale focus outline with a 3px charcoal gap. Keep the quiet rule color decorative. Give input boundaries the stronger control edge. Do not rely on the violet fill alone to signal selection on a raised panel.

## Typography and layout

- Start with Inter for controls and reading, already available in the main app. Test Space Grotesk 600 as an optional headline face. Compare it with the existing Inter headings using the same copy. Do not request extra fonts in production during exploration.
- Set hero type at 36–72px, line height 1.05, tracking −0.035em. Use 24–36px section headings at 1.15. Keep body and form inputs at 16px or more, body line height 1.5. Use 14px labels. Align prices and credits with tabular figures. Limit paragraphs to 65 characters per line where feasible.
- Work in 4px increments. Use 8px between related actions, 16px between fields and 24–32px between control groups. Allow 48–96px between marketing sections. Use one column at phone widths, two panes only when both remain useful. Collapse secondary controls before reducing tap targets. At 1280px content width, align the header, heading and media edges.
- Use Lucide outline icons at 20px with 1.75px strokes, 16px inline and 24px for major navigation. Pair unfamiliar symbols with labels. Give icon-only buttons accessible names and at least 44×44px targets. Keep corner radii at 8px for controls and 12px for media. Reserve pills for actual chips or filters.

## Motion and media

Use 120ms for hover and press, 200ms for menus and disclosure. Animate opacity or a small transform. Avoid long hero reveals, autoplay sound, continuous background effects and hover-only information. Respect reduced motion with static posters, instant changes and manual playback. Provide pause controls for looping motion. Keep one preview playing at a time, pause offscreen, load posters before video and reserve aspect ratios. Show full 9:16 video on mobile. Avoid cutting labels or captions. Never depend on video loading to expose the action.

## Shared controls and states

| Element | Behavior |
|---|---|
| Header | Consistent logo, Tools, Prompts and Member. Keep Shop and guide accessible from More. Retain the current page and keyboard focus when a menu closes. |
| Example | Poster, outcome, tool, accessible play and a direct action. If the mapping is unavailable, offer a category search. |
| Directory entry | Tool name, expected result, access and destination. Distinguish opening Canvas from downloading a plugin. |
| Form | Persistent label, one clear submit, inline validation, announced progress and safe retry. Preserve prior input after failure. |
| Access gate | Explain the restriction before sign-in. Show the intended destination and a way back. Preserve the task through login. |
| Generation | Upload → automatic concept choice → generation → image and prompt. Show the actual stage, preserve aspect ratio and separate Copy from Download. Do not cover controls with ads or charge twice on retry. |
| Admin | Compact rows, filters and explicit action labels. Wrap shortcut navigation. Keep destructive actions away from routine edits. |

## Creator onboarding

Both Start creating actions enter /start. Google sign-in happens in Tools so creators can continue there with their session. Keep /start?quiz=1 available as the optional tool finder. Omit the welcome player until a square MP4 is published in /admin/start. Never expose a personal code in navigation, analytics, profile fields or URL parameters.

## Desktop landing page

On landscape screens at least 1024px wide, size the header and opening campaign together to fill the available browser height. Align the navigation, campaign, lower sections and footer to the same edges. Keep the centered preview at 9:16 with its controls visible. Give each main section a screen on 16:9 displays, allowing longer content and open questions to grow naturally. The closing action shares the final view with the footer. Preserve the compact phone layout and normal page scrolling.

## Admin workspace

The /admin content dashboard uses a collapsible charcoal sidebar, a light editing surface and violet actions. On smaller screens, the menu opens as a modal drawer. Overview counts and search results use loaded homepage content. Editing a record opens one form at a time. Showcase changes publish together, while other homepage changes save per record. Orders, Shop, Membership links, Onboarding and Accounts retain their separate pages.

## Pricing and checkout

Show the full cost alongside the amount due today. Premium and Creator share the one, two and three payment options. Tools only stays monthly. Place any remainder in the first payment and space later payments 30 days apart. Use published plan prices on both pages. Keep Free setup separate from purchases. If the selected offer or payment recipient cannot be verified, hide transfer instructions until the buyer can review a valid choice. GCash confirmation is manual through Telegram.

## Community tasks

On /refer, Task sits between Rewards and Ranks. Put the Premium duration, deadline in Philippine time and available awards beside the brief. Keep a member’s submission status visible after a task closes. Community contributions stay private for review. Social engagement is never a condition for receiving a reward.
