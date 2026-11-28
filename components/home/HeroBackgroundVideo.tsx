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
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  const activeClip = HERO_VIDEOS[activeIndex] ?? HERO_VIDEOS[0];
  const activeVideoFailed = Boolean(failedSrcs[activeClip.src]);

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

  // Control playback of the active video and pause inactive ones
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      const clip = HERO_VIDEOS[idx];
      if (failedSrcs[clip.src]) return;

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
  }, [activeIndex, isPaused, failedSrcs, playVideo]);

  // If the active clip's MP4 fails to load, gently cycle through poster scenes
  useEffect(() => {
    if (isPaused || !activeVideoFailed) return;
    const timer = window.setTimeout(advance, FALLBACK_SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPaused, activeVideoFailed, advance]);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-slate-950 select-none"
      >
        {HERO_VIDEOS.map((clip, idx) => {
          const isActive = idx === activeIndex;
          const hasFailed = Boolean(failedSrcs[clip.src]);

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

              {!hasFailed && (
                <video
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                    if (el) forceMute(el);
                  }}
                  src={clip.src}
                  poster={clip.poster}
                  autoPlay={idx === 0}
                  muted
                  playsInline
                  preload={idx === 0 ? "auto" : "metadata"}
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
                    setFailedSrcs((prev) =>
                      prev[clip.src] ? prev : { ...prev, [clip.src]: true }
                    );
                  }}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                />
              )}
            </div>
          );
        })}

        {/* Atmospheric scrim for reliable headline & search-bar contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/50 to-slate-950/80" />
      </div>

      {/* Subtle scene indicator & play/pause control */}
      <div className="absolute bottom-3.5 right-4 sm:bottom-5 sm:right-6 z-20 flex items-center gap-2">
        <div
          className="hidden sm:flex items-center gap-1.5 rounded-full bg-slate-950/45 border border-white/15 px-2.5 py-1 backdrop-blur-sm"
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
          className="h-8 w-8 rounded-full bg-slate-950/45 hover:bg-slate-950/70 border border-white/15 text-white/90 flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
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
