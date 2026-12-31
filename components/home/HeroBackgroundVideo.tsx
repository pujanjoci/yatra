"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Pause, Play } from "@phosphor-icons/react";
import { HERO_VIDEOS } from "@/lib/config/media";

const FALLBACK_SLIDE_MS = 7500;

function forceMute(video: HTMLVideoElement) {
  video.defaultMuted = true;
  video.muted = true;
  video.volume = 0;
}

export function HeroBackgroundVideo() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const blobUrlCacheRef = useRef<Record<string, string>>({});
  const loadingIdsRef = useRef<Set<string>>(new Set());

  const activeClip = HERO_VIDEOS[activeIndex] ?? HERO_VIDEOS[0];
  const activeVideoFailed = Boolean(failedIds[activeClip.id]);

  const advance = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % HERO_VIDEOS.length);
  }, []);

  const playVideo = useCallback((video: HTMLVideoElement) => {
    forceMute(video);
    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => {
        // Autoplay blocked by browser policy; poster remains visible
      });
    }
  }, []);

  // Load each hero video as a Blob via the extensionless endpoint so download
  // managers (e.g. IDM) do not intercept direct .mp4 requests with a prompt.
  const ensureBlobLoaded = useCallback((clipId: string) => {
    if (blobUrlCacheRef.current[clipId] || loadingIdsRef.current.has(clipId)) {
      return;
    }
    loadingIdsRef.current.add(clipId);

    fetch(`/api/media/hero/${clipId}`, { credentials: "same-origin" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch hero clip");
        return res.arrayBuffer();
      })
      .then((buffer) => {
        const videoBlob = new Blob([buffer], { type: "video/mp4" });
        const objectUrl = URL.createObjectURL(videoBlob);
        blobUrlCacheRef.current[clipId] = objectUrl;
        setBlobUrls((prev) =>
          prev[clipId] === objectUrl ? prev : { ...prev, [clipId]: objectUrl }
        );
      })
      .catch(() => {
        setFailedIds((prev) =>
          prev[clipId] ? prev : { ...prev, [clipId]: true }
        );
      })
      .finally(() => {
        loadingIdsRef.current.delete(clipId);
      });
  }, []);

  // Revoke all object URLs on unmount
  useEffect(() => {
    const cache = blobUrlCacheRef.current;
    return () => {
      Object.values(cache).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Load the active clip first; only preload the next clip after the active
  // clip has finished downloading so it never competes for initial bandwidth.
  useEffect(() => {
    ensureBlobLoaded(activeClip.id);
  }, [activeClip.id, ensureBlobLoaded]);

  useEffect(() => {
    if (!blobUrls[activeClip.id]) return;
    const nextClip = HERO_VIDEOS[(activeIndex + 1) % HERO_VIDEOS.length];
    if (!nextClip || blobUrls[nextClip.id]) return;

    const timer = window.setTimeout(() => ensureBlobLoaded(nextClip.id), 400);
    return () => window.clearTimeout(timer);
  }, [activeIndex, activeClip.id, blobUrls, ensureBlobLoaded]);

  // Control playback of the active video and pause inactive ones
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      const clip = HERO_VIDEOS[idx];
      if (!blobUrls[clip.id] || failedIds[clip.id]) return;

      forceMute(video);

      if (idx === activeIndex && !isPaused) {
        if (video.ended || video.currentTime > 0.25) {
          video.currentTime = 0;
        }
        playVideo(video);
      } else {
        video.pause();
      }
    });
  }, [activeIndex, isPaused, blobUrls, failedIds, playVideo]);

  // If the active clip fails to load, gently cycle through poster scenes
  useEffect(() => {
    if (isPaused || !activeVideoFailed) return;
    const timer = window.setTimeout(advance, FALLBACK_SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPaused, activeVideoFailed, advance]);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-black select-none"
      >
        {HERO_VIDEOS.map((clip, idx) => {
          const isActive = idx === activeIndex;
          const hasFailed = Boolean(failedIds[clip.id]);
          const objectUrl = blobUrls[clip.id];

          return (
            <div
              key={clip.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
                isActive ? "opacity-100" : "opacity-0"
              }`}
            >
              {/* Crisp high-res poster underneath so there is never a blank frame */}
              <Image
                src={clip.poster}
                alt=""
                fill
                priority={idx === 0}
                sizes="100vw"
                className="object-cover object-center scale-[1.01]"
              />

              {!hasFailed && objectUrl && (
                <video
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                    if (el) forceMute(el);
                  }}
                  src={objectUrl}
                  poster={clip.poster}
                  autoPlay={idx === 0}
                  muted
                  playsInline
                  controlsList="nodownload noplaybackrate"
                  disablePictureInPicture
                  disableRemotePlayback
                  onContextMenu={(e) => e.preventDefault()}
                  onCanPlay={(e) => {
                    if (idx === activeIndex && !isPaused) {
                      playVideo(e.currentTarget);
                    }
                  }}
                  onVolumeChange={(e) => {
                    const v = e.currentTarget;
                    if (!v.muted || v.volume !== 0) {
                      forceMute(v);
                    }
                  }}
                  onEnded={() => {
                    if (idx === activeIndex) advance();
                  }}
                  onError={() => {
                    setFailedIds((prev) =>
                      prev[clip.id] ? prev : { ...prev, [clip.id]: true }
                    );
                  }}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
              )}
            </div>
          );
        })}

        {/* Atmospheric scrim tuned for crisp headline & search-sheet contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/52 via-black/28 to-black/68" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/38 via-black/10 to-transparent" />
      </div>

      {/* Subtle scene indicator & play/pause control */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-8 lg:right-12 z-20 flex items-center gap-2">
        <div
          className="hidden sm:flex items-center gap-1.5 rounded-full bg-black/50 border border-white/15 px-2.5 py-1 backdrop-blur-sm"
          aria-label="Background video scene"
        >
          {HERO_VIDEOS.map((clip, idx) => (
            <button
              key={clip.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show ${clip.label}`}
              aria-current={idx === activeIndex ? "true" : undefined}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeIndex
                  ? "w-5 bg-white"
                  : "w-1.5 bg-white/45 hover:bg-white/75"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-label={
            isPaused ? "Play background video" : "Pause background video"
          }
          className="h-8 w-8 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-white/90 flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
        >
          {isPaused ? (
            <Play size={13} weight="fill" />
          ) : (
            <Pause size={13} weight="fill" />
          )}
        </button>
      </div>
    </>
  );
}
