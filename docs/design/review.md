# Prototype brief and review checklist

## Three independent layouts

Use the same real footwear and beauty outputs, CTA destination, access rules and viewport sizes. Keep the approved colors fixed. The display font is a test variable. Build no new auth or payment flow for a layout experiment.

| Direction | First screen | Phone behavior | Tradeoff to check |
|---|---|---|---|
| Cinematic | One full-height campaign with a raw-photo inset and a direct studio action. | Show an uncropped vertical poster with the action below it. Play on request. | Does a visitor notice the controls and understand the input? |
| Creator Hub | Search, outcome filters and a media library. Select an example to see input, workflow and studio. | Show the first result immediately, with filter disclosure and a full-screen detail view. | Can a new creator choose without learning product names? |
| Experimental | Oversized editorial typography and a split original/result spread. A numbered sequence reveals the creation steps. | Stack the comparison with a manual toggle and a persistent, unobstructed action in the normal document flow. | Does the interaction stay discoverable with motion disabled? |

## Tasks and scoring

Give each participant the same three prompts in rotating concept order. Avoid hints. Record first click, completed task, time, backtracks and misunderstandings. Do not treat a prototype score as an actual conversion rate.

1. “Here is a shoe photo. Find a way to make a vertical product ad.” Ask what the user expects to receive before launch.
2. “You used Beauty Studio yesterday. Find it again.” Check whether the path takes two choices or fewer from home.
3. “You are signed out. Find out if you can try the tool and what it will cost.” Confirm whether the user can distinguish access from a charge.

Weight successful task completion 40%, correct expectation about output and cost 25%, mobile and keyboard usability 20%, and recognition of Fluxora after seeing another product 15%. Mark untested items as pending. Treat blocked navigation, inaccessible primary actions and misleading cost as release blockers regardless of score.

## Before implementation

- Use approved product media with verifiable origin. Show what was generated and what required an external renderer. Avoid decorative dashboards with fabricated usage, rankings or testimonials.
- Give each screen one clear next action. Remove competing lime badges, repeated card containers, ambient glow behind text, autoplay sound and long intro reveals.
- Preserve URLs, query parameters, native browser Back and filter state. Keep member and credit checks server-side. Verify referral, trial and redemption logic against existing rules. Never consume a real code or credit during a prototype test.
- For standalone Canvas, reuse the values in design-tokens.css in a scoped stylesheet. Keep ad playback separate from the output and generation status. Maintain automatic concept selection, safe retries and accessible copy/download controls. Match supported durations to the actual tool.
- Test 320, 390, 768 and 1440px widths, 200% zoom, keyboard-only traversal, visible focus, Escape and focus return, reduced motion, failed media, slow loading and long labels. Check 4.5:1 normal text, 3:1 large text and 3:1 necessary control boundaries in every state.
- For the primary path, test signed-out, free, trial, premium, creator, expired and insufficient-credit fixtures where available. Verify each handoff returns to the approved host. Use redacted fixtures for admin review.

## Local tools

Installed UI UX Pro Max with ui-ux-pro-max-cli 2.15.0 in Codex offline mode. Run from the repository root with Python 3. Use the search output to find options and check it against the agreed palette. The generic recommendation for this project suggested a rose-and-blue scheme and repeated cards, which were discarded.

    python -B .agents/skills/ui-ux-pro-max/scripts/search.py "video keyboard navigation" --domain ux -n 2
    python -B .agents/skills/ui-ux-pro-max/scripts/search.py "creator media product video ecommerce" --design-system -p Fluxora -f markdown

Impeccable 4.13.22 can flag issues for manual review. With the engine available, run the project wrapper on the affected files. Keep hooks optional.

    .agents/skills/impeccable/scripts/impeccable detect app --json

[Unslop](https://github.com/heydamir/unslop) by [Damir Sokolovsky](https://heydamir.design/unslop) is installed in `.agents/skills/unslop` under [CC BY 4.0](../../.agents/skills/unslop/LICENSE). The skill files are unchanged from [86c7e48](https://github.com/heydamir/unslop/tree/86c7e48a902b3ebab404a79489efdf16ae068773/skills/unslop). Use `$unslop` to review a screen for hierarchy, spacing, imagery and motion. Keep Fluxora's approved palette and check the mobile layout first.
