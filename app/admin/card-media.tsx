"use client";

import { useState } from "react";
import { getSession, uploadPublicFile } from "../lib/supabase";
import { uploadHomepageMedia } from "../lib/homepage-media-upload";
import { validURL } from "../showcase";
import styles from "./homepage-content-admin.module.css";

type Field = "poster" | "video" | "ratio";

export default function CardMedia({
  poster,
  video,
  ratio,
  kind,
  busy,
  setBusy,
  onChange,
}: {
  poster: string;
  video: string;
  ratio: string;
  kind: "hero" | "tools";
  busy: boolean;
  setBusy: (value: boolean) => void;
  onChange: (field: Field, url: string) => void;
}) {
  const [message, setMessage] = useState("");
  async function upload(field: "poster" | "video", file: File) {
    setBusy(true);
    setMessage("Uploading…");
    try {
      if (field === "video") {
        if (
          file.type !== "video/mp4" ||
          !file.size ||
          file.size > 30 * 1024 * 1024
        )
          throw Error("Choose an MP4 up to 30 MB.");
        const result = await uploadPublicFile(
          "onboarding-video",
          `cards/${crypto.randomUUID()}.mp4`,
          file,
        );
        if (!result.data)
          throw Error(result.error?.message || "Upload failed.");
        onChange(field, result.data);
      } else {
        if (
          !file.type.startsWith("image/") ||
          !file.size ||
          file.size > 10 * 1024 * 1024
        )
          throw Error("Choose an image up to 10 MB.");
        const session = await getSession();
        if (!session) throw Error("Sign in again to upload.");
        onChange(
          field,
          await uploadHomepageMedia(file, kind, session.access_token),
        );
      }
      setMessage("Uploaded. Save to publish.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Upload failed. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div
        className={styles.preview}
        style={{
          aspectRatio:
            ratio.replace(":", "/") || (kind === "hero" ? "9/16" : "4/3"),
          width: ratio === "4:3" ? 160 : 90,
        }}
      >
        {validURL(poster) && !/\.(mp4|webm|mov)(?:[?#]|$)/i.test(poster) ? (
          <img src={poster} loading="lazy" alt="" />
        ) : (
          <span>No image</span>
        )}
      </div>
      <label>
        Card ratio
        <select
          value={ratio}
          onChange={(e) => onChange("ratio", e.target.value)}
          disabled={busy}
        >
          <option value="">Default layout</option>
          <option value="4:3">4:3 · Landscape</option>
          <option value="9:16">9:16 · Portrait</option>
        </select>
      </label>
      {(["poster", "video"] as const).map((field) => (
        <div key={field}>
          <label>
            {field === "poster"
              ? "Image or thumbnail (up to 10 MB)"
              : "Optional MP4 (up to 30 MB)"}
            <input
              type="file"
              disabled={busy}
              accept={
                field === "poster"
                  ? "image/png,image/jpeg,image/webp,image/gif"
                  : "video/mp4"
              }
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void upload(field, file);
              }}
            />
          </label>
          <label>
            {field === "poster" ? "Image or thumbnail URL" : "Video URL"}
            <input
              value={field === "poster" ? poster : video}
              disabled={busy}
              onChange={(e) => onChange(field, e.target.value)}
            />
          </label>
        </div>
      ))}
      <small role="status">{message}</small>
    </>
  );
}
