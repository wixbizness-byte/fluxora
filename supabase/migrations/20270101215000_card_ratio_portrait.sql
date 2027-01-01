-- Keep existing ratios and NULL defaults. No card data changes.
alter table public.gallery_images
  drop constraint gallery_images_card_ratio_check,
  add constraint gallery_images_card_ratio_check
    check (card_ratio in ('4:3', '3:4', '9:16'));

alter table public.homepage_tool_previews
  drop constraint homepage_tool_previews_card_ratio_check,
  add constraint homepage_tool_previews_card_ratio_check
    check (card_ratio in ('4:3', '3:4', '9:16'));

alter table public.tools
  drop constraint tools_card_ratio_check,
  add constraint tools_card_ratio_check
    check (card_ratio in ('4:3', '3:4', '9:16'));

alter table public.prompts
  drop constraint prompts_card_ratio_check,
  add constraint prompts_card_ratio_check
    check (card_ratio in ('4:3', '3:4', '9:16'));
