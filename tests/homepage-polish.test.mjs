import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("homepage removes hero chips and keeps sans-serif typography", () => {
  const page = read("app/page.tsx");
  const css = read("app/home.module.css");
  assert.equal(page.includes("heroChips"), false, "hero chips should be removed");
  assert.match(css, /\.destinationCard h2[^}]*var\(--font-inter\)/s);
  assert.match(css, /\.toolPreviewBody h2[^}]*var\(--font-inter\)/s);
  assert.match(css, /\.previewMeta h2[^}]*var\(--font-inter\)/s);
});

test("homepage search UI is removed", () => {
  const page = read("app/page.tsx");
  assert.equal(page.includes("search={{"), false, "header search should be removed");
  assert.equal(page.includes("heroSearch"), false, "hero search form should be removed");
  assert.equal(page.includes("Search Fluxora"), false, "homepage should not render a search control");
});

test("cinematic home offers the quiz and direct directory before the carousel", () => {
  const page = read("app/cinematic.tsx");
  const actions = page.slice(page.indexOf("data-hero-actions"), page.indexOf('id="reel"'));
  assert.match(actions, /href="\/start\?quiz=1"[^>]*>\s*Help me choose/);
  assert.match(actions, /href="\/tools"[^>]*>[\s\S]*Browse tools/);
  assert.equal(actions.match(/<a /g)?.length, 2);
  assert.match(page, /onTouchEnd/);
  assert.match(page, /aria-label="Next example"/);
  assert.match(read("app/start/start-guide.tsx"), /get\("quiz"\)===?"1"/);
});

test("only a selected campaign mounts a video and its configurable destination", () => {
  const page = read("app/cinematic.tsx");
  assert.match(page, /selected && \(\s*<CampaignDialog/);
  assert.match(page, /href=\{item.destination\}/);
  assert.match(page, /playsInline/);
  assert.match(read("app/admin/showcase-editor.tsx"), /Publish showcase/);
  assert.match(read("app/admin/homepage-content-admin.tsx"), /CTA label/);
});

test("homepage admin supports direct image upload", () => {
  const admin = read("app/admin/homepage-content-admin.tsx");
  assert.match(admin, /type="file"/);
  assert.match(admin, /uploadHomepageMedia/);
});

test("featured preview cards support direct image upload too", () => {
  const admin = read("app/admin/homepage-content-admin.tsx");
  assert.match(admin, /async function uploadToolImage/);
  assert.match(admin, /uploadToolImage\(row, file\)/);
  assert.match(admin, /Uploading featured preview image/);
});
