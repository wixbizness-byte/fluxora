"use client";

import Image from "next/image";
import { useState } from "react";

export default function Thumbnail({
  src,
  sizes,
}: {
  src: string;
  sizes: string;
}) {
  const [failed, setFailed] = useState(false);
  const supported =
    /^https:\/\/(media\.fluxora\.wiki\/(homepage\/(tools|hero)|community)\/|fluxora-tool-directory-media\.ppopsoda3\.workers\.dev\/media\/directory\/cards\/)/.test(
      src,
    );
  if (!src) return null;
  if (!supported || failed)
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        fetchPriority="low"
      />
    );
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      loading="lazy"
      fetchPriority="low"
      onError={() => setFailed(true)}
    />
  );
}
