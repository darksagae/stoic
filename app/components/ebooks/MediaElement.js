"use client";
import TeachingPlayer from "./TeachingPlayer";
import LessonPlayer from "./LessonPlayer";
import { useState } from "react";
import { videoEmbed, safeEmbedUrl } from "@/lib/library/ebook-schema";
export default function MediaElement({
  item,
  bookId,
  draft = false,
  editing = false,
  onInteract,
  onOpenLesson,
}) {
  const [loaded, setLoaded] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(false);
  const src = item.assetId
    ? `/api/library/ebooks/${bookId}/assets/${item.assetId}${draft ? "?draft=1" : ""}`
    : item.url;
  if (editing)
    return (
      <div className="ebook-element-placeholder">
        <b>{item.kind.toUpperCase()}</b>
        <span>{item.kind === "text" ? item.text : item.label}</span>
      </div>
    );
  if(item.kind === "teaching") return <><button className="ebook-cell-mission" onClick={e=>{e.stopPropagation();setLessonOpen(true);onInteract?.();}}><span className="mission-play">▶</span><span><b>{item.teaching.title}</b><small>Listen, think & learn</small></span></button>{lessonOpen&&<TeachingPlayer lesson={item.teaching} bookId={bookId} draft={draft} onClose={()=>setLessonOpen(false)}/>}</>;
  if (item.kind === "lesson")
    return (
      <>
        <button
          className="ebook-cell-mission"
          onClick={(event) => {
            event.stopPropagation();
            if (onOpenLesson) onOpenLesson(item.lessonId);
            else setLessonOpen(true);
            onInteract?.();
          }}
        >
          <span className="mission-play">▶</span>
          <span>
            <b>{item.lessonId==="cell-membrane-video"?"Watch the teaching video":"Cell City"}</b>
            <small>{item.lessonId==="cell-membrane-video"?"Teacher + learner + quiz host":"Tap, explore & solve 3 challenges"}</small>
          </span>
          <span aria-hidden="true">↗</span>
        </button>
        <LessonPlayer lessonId={item.lessonId} open={lessonOpen} onClose={() => setLessonOpen(false)} />
      </>
    );
  if (item.kind === "text")
    return <div className="ebook-text">{item.text}</div>;
  if (item.kind === "link")
    return (
      <a
        className="ebook-link"
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {item.label} ↗
      </a>
    );
  if (!loaded)
    return (
      <button
        className="ebook-media-start"
        onClick={(e) => {
          e.stopPropagation();
          setLoaded(true);
          onInteract?.();
        }}
      >
        {item.kind === "image"
          ? "▧ Show image"
          : item.kind === "audio"
            ? "♫ Load audio"
            : item.kind === "embed"
              ? "▣ Load interactive embed"
              : "▶ Load video"}
        <small>{item.label}</small>
      </button>
    );
  if (item.kind === "image") {
    const image = (
      <img
        className="ebook-image"
        src={src}
        alt={item.label}
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    );
    return item.linkUrl ? (
      <a
        className="ebook-image-link"
        href={item.linkUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {image}
      </a>
    ) : (
      image
    );
  }
  if (item.kind === "audio")
    return <audio aria-label={item.label} src={src} controls preload="none" />;
  const embed =
    !item.assetId &&
    (item.kind === "embed" ? safeEmbedUrl(src) : videoEmbed(src));
  return embed ? (
    <iframe
      src={embed}
      title={item.label}
      sandbox="allow-scripts allow-same-origin allow-presentation allow-forms"
      allow="fullscreen; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  ) : (
    <video
      aria-label={item.label}
      src={src}
      controls
      playsInline
      preload="none"
    />
  );
}
