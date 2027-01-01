import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("homepage removes hero chips and keeps sans-serif typography", () => {
  const page = read("app/page.tsx");
  const css = read("app/home.module.css");
  assert.equal(page.includes("heroChips"), false, "hero chips should be removed");
  assert.match(css, /\.destinationCard h3[^}]*var\(--font-inter\)/s);
  assert.match(css, /\.toolPreviewBody h3[^}]*var\(--font-inter\)/s);
  assert.match(css, /\.previewMeta h2[^}]*var\(--font-inter\)/s);
});

test("homepage search UI is removed", () => {
  const page = read("app/page.tsx");
  assert.equal(page.includes("search={{"), false, "header search should be removed");
  assert.equal(page.includes("heroSearch"), false, "hero search form should be removed");
  assert.equal(page.includes("Search Fluxora"), false, "homepage should not render a search control");
});

test("cinematic home offers onboarding and direct directory before the carousel", () => {
  const page = read("app/cinematic.tsx");
  const actions = page.slice(page.indexOf("data-hero-actions"), page.indexOf("<Reel "));
  assert.match(actions, /href="\/start"[^>]*>\s*Start creating/);
  assert.match(actions, /href="\/tools"[^>]*>[\s\S]*Browse tools/);
  assert.equal(actions.match(/<a /g)?.length, 2);
  assert.match(page, /onTouchEnd/);
  assert.match(page, /aria-label="Next example"/);
  assert.match(read("app/start/start-guide.tsx"), /get\("quiz"\)===?"1"/);
});

test("selected campaigns open full media and previews use the light clips", () => {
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

test("the homepage limits automatic video to compact, silent-ready center previews", () => {
  const source = read("app/cinematic.tsx");
  assert.match(source, /!offset\s*&&\s*showClip\s*&&\s*clip/);
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /saveData/);
  assert.match(source, /document.hidden/);
  assert.match(source, /Pause motion/);
  assert.match(source, /autoPlay=\{active\}/);
  assert.match(source, /src=\{clip\}/);
  assert.match(source, /:\s*item.video;/);
  assert.match(source, /player\.pause\(\)/);
  const dir = new URL("../public/showcase/mini/", import.meta.url);
  const files = fs.readdirSync(dir);
  assert.equal(files.filter(f => f.endsWith(".mp4")).length, 4);
  for (const name of files) {
    const bytes = fs.statSync(new URL(name, dir)).size;
    assert.ok(bytes > 0 && bytes <= 100 * 1024, name);
  }
});

test("the gallery mounts one collection at a time and keeps keyboard navigation", () => {
  const gallery = read("app/home-output-gallery.tsx");
  assert.match(gallery, /groups\[group\]\.map/);
  assert.match(gallery, /aria-label="Previous collection"/);
  assert.match(gallery, /aria-label="Next collection"/);
  assert.match(gallery, /dialog\.showModal\(\)/);
});

test("the public site uses the same phone navigation and footer beyond the hero", () => {
  for (const route of ["page","pricing/pricing-client","member/page","shop/page","shop/[slug]/page","refer/page","ref/[code]/page","checkout/checkout-client"]) {
    const page = read("app/"+route+".tsx");
    assert.match(page, /<FxNav /, route);
    assert.match(page, /<StudioFooter\s*\/>/, route);
  }
});

test("the reel keeps arrows and dots without overlays or background waves", () => {
  const source = read("app/cinematic.tsx");
  const controls = source.slice(source.indexOf('className="reel-controls"'), source.indexOf("export default function Cinematic"));
  assert.match(controls, /Previous example/);
  assert.match(controls, /Next example/);
  assert.match(controls, /className="dots"/);
  assert.doesNotMatch(controls, /[Pp]ause|[Pp]lay/);
  assert.doesNotMatch(source, /media-tag|className="waves"|Help me choose/);
  assert.match(read("app/page.tsx"), /Start creating/);
});

test("both start actions lead to setup, and the existing quiz stays separate", () => {
  assert.ok(read("app/page.tsx").includes('href="/start"'));
  const start = read("app/start/page.tsx");
  assert.ok(start.includes('quiz !== "1"'));
  assert.ok(start.includes('redirect("/tools/welcome?setup=1")'));
  assert.ok(read("app/admin/start/start-admin.tsx").includes("<IntroVideo />"));
});
