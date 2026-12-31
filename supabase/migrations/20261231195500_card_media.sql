-- Shared project used by the homepage, prompt gallery and tool directory.
-- NULL keeps the existing responsive layout on previously published cards.
alter table public.gallery_images
  add column card_ratio text check (card_ratio in ('4:3','9:16')),
  add column video_url text;
alter table public.homepage_tool_previews
  add column card_ratio text check (card_ratio in ('4:3','9:16')),
  add column video_url text;
alter table public.tools
  add column card_ratio text check (card_ratio in ('4:3','9:16')),
  add column video_url text;
alter table public.prompts
  add column card_ratio text check (card_ratio in ('4:3','9:16'));
