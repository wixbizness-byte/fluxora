# Working on Fluxora

For interface work, read [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md) and the [route audit](docs/design/phase-1.md). The redesign is at the foundation stage. Keep proposed tokens isolated from live CSS until the owner selects a direction. Build comparison prototypes separately. Do not treat a design review as permission to ship UI.

- Check route ownership in next.config.ts first. Changes here do not automatically update Tools, Prompts or standalone Gemini Canvas HTML. Use canonical Fluxora paths and preserve return destinations across sign-in. Check the originating repository before proposing a shared component change.
- Use the project copies of Impeccable and UI UX Pro Max for relevant design reviews. Read their SKILL.md files. Treat generated suggestions as candidates. The user brief, verified product behavior and accessibility checks govern decisions. Avoid automatic hooks, uploads of private code or new runtime dependencies for design tooling.
- Reuse the existing controls and Lucide icons where suitable. Keep member access, referral eligibility, credit checks, payment handling and private prompts intact. Never publish a private prompt, test credential or real user record in a fixture.
- For UI changes, exercise keyboard, reduced motion, narrow and wide layouts, media failure, and relevant signed-out, loading, empty, success and error states. Verify the changed flow with screenshots and report what remained untested. Use the repository scripts for lint and build when app code changes. See the [review checklist](docs/design/review.md).
- Update the design notes when the owner chooses a direction. Distinguish what is already implemented from what is proposed.
