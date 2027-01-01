export type Example = {
  title: string;
  category: string;
  poster: string;
  ratio?: string;
  video: string;
  destination: string;
};
export type Showcase = { items: Example[] };
export const defaults: Example[] = [
  {
    title: "Footwear Studio",
    category: "Footwear",
    poster: "/showcase/flat.webp",
    video: "/showcase/shoes.mp4",
    destination: "/tools",
  },
  {
    title: "Street layers",
    category: "Fashion",
    poster: "/showcase/4.jpg",
    video: "",
    destination: "/prompts",
  },
  {
    title: "Citrus drop",
    category: "Beauty",
    poster: "/showcase/fruit.jpg",
    video: "/showcase/citrus.mp4",
    destination: "/tools",
  },
  {
    title: "The red pair",
    category: "Footwear",
    poster: "/showcase/pair.jpg",
    video: "/showcase/red.mp4",
    destination: "/tools",
  },
  {
    title: "Beauty Studio",
    category: "Beauty",
    poster: "/showcase/splash.jpg",
    video: "/showcase/beauty.mp4",
    destination: "/tools",
  },
];
export function validURL(path: unknown): path is string {
  if (typeof path !== "string" || !path.trim() || path !== path.trim())
    return false;
  try {
    const u = new URL(path, "https://www.fluxora.wiki");
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      (path.startsWith("https://") ||
        (/^\/(?!\/)/.test(path) && u.origin === "https://www.fluxora.wiki"))
    );
  } catch {
    return false;
  }
}
export function validItem(x: Example) {
  return (
    !!x &&
    typeof x.title === "string" &&
    !!x.title.trim() &&
    typeof x.category === "string" &&
    !!x.category.trim() &&
    validURL(x.poster) &&
    !/\.(mp4|webm|mov)(?:[?#]|$)/i.test(x.poster) &&
    x.poster !== x.video &&
    (!x.ratio || ["4:3", "3:4", "9:16"].includes(x.ratio)) &&
    (x.video === "" || validURL(x.video)) &&
    validURL(x.destination)
  );
}
