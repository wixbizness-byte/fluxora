"use client";
import { useEffect, useState } from "react";
import { queryOne, updateRow, uploadPublicFile } from "../../lib/supabase";
import s from "./start-admin.module.css";

type Clip = { filename: string | null };
function checkSquare(file: File) {
  return new Promise<void>((resolve, reject) => {
    const player = document.createElement("video");
    const url = URL.createObjectURL(file);
    const timeout = setTimeout(() => finish(false), 12000);
    function finish(ok: boolean) {
      clearTimeout(timeout);
      player.onerror = player.onloadedmetadata = null;
      player.removeAttribute("src");
      URL.revokeObjectURL(url);
      if (ok) resolve();
      else
        reject(new Error("Choose a playable square MP4, such as 1080 × 1080."));
    }
    player.preload = "metadata";
    player.onloadedmetadata = () =>
      finish(player.videoWidth > 0 && player.videoWidth === player.videoHeight);
    player.onerror = () => finish(false);
    player.src = url;
  });
}
export default function IntroVideo() {
  const [clip, setClip] = useState<Clip>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("Checking video…");
  useEffect(() => {
    let live = true;
    queryOne<Clip>("onboarding_video", "select=filename&id=eq.main", true)
      .then(({ data }) => {
        if (!live) return;
        if (!data) throw Error();
        setClip(data);
        setNotice("");
      })
      .catch(() => {
        if (live)
          setNotice("Unable to load the current video. Refresh to retry.");
      });
    return () => {
      live = false;
    };
  }, []);
  async function publish(file: File | null) {
    if (!clip || busy) return;
    setBusy(true);
    try {
      let filename: string | null = null;
      if (file) {
        if (file.type !== "video/mp4" || file.size > 30 * 1024 * 1024)
          throw Error("Choose an MP4 up to 30 MB.");
        setNotice("Checking dimensions…");
        await checkSquare(file);
        filename = crypto.randomUUID() + ".mp4";
        setNotice("Uploading video…");
        const result = await uploadPublicFile(
          "onboarding-video",
          filename,
          file,
        );
        if (!result.data)
          throw Error(result.error?.message || "Upload failed.");
      }
      const result = await updateRow<Clip>("onboarding_video", "main", {
        filename,
      });
      if (!result.data || result.data.filename !== filename)
        throw Error("Could not publish. Refresh and try again.");
      setClip(result.data);
      setNotice(
        filename ? "Published on the welcome screen." : "Video hidden.",
      );
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not update video.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={s.section}>
      <div className={s.sectionHeader}>
        <div>
          <h2>Welcome video</h2>
          <p>
            Shown before Google sign-in. Upload a square MP4 up to 30 MB.
            Include captions for viewers watching without sound.
          </p>
        </div>
      </div>
      {clip?.filename && (
        <video
          style={{
            width: "min(100%, 300px)",
            aspectRatio: "1",
            borderRadius: 12,
          }}
          controls
          playsInline
          preload="metadata"
          src={
            process.env.NEXT_PUBLIC_SUPABASE_URL +
            "/storage/v1/object/public/onboarding-video/" +
            clip.filename
          }
        />
      )}
      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <label>
          Upload and publish{" "}
          <input
            type="file"
            accept="video/mp4"
            style={{ maxWidth: "100%" }}
            disabled={!clip || busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void publish(file);
            }}
          />
        </label>
        {clip?.filename && (
          <button
            className={s.secondaryButton}
            type="button"
            disabled={busy}
            onClick={() => void publish(null)}
          >
            Hide video
          </button>
        )}
      </div>
      <p role="status">
        {notice ||
          (clip?.filename
            ? "Published"
            : "No video published. The player is hidden.")}
      </p>
    </section>
  );
}
