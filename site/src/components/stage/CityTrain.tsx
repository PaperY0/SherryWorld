'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import type { CityAlbumData } from './city-albums';
import { useSiteContent } from './SiteContentProvider';
import projections from './train-window-projections.json';
import './city-rose-garden.css';
import './city-train.css';

const windows: Record<string, number[][]> = projections.cities;
const approachTime = 1.6;
const endTime = 31 * projections.step / projections.fps;

// Window bounds come from the Blender camera used to render the film.
function windowStyle(slug: string, time: number): CSSProperties {
  const frames = windows[slug];
  const position = Math.min(frames.length - 1, time * projections.fps / projections.step);
  const index = Math.floor(position);
  const [left, top, right, bottom] = frames[index].map((value, axis) =>
    value + ((frames[index + 1]?.[axis] ?? value) - value) * (position - index));
  return {
    left: `${left * 100}%`,
    top: `${top * 100}%`,
    width: `${(right - left) * 100}%`,
    height: `${(bottom - top) * 100}%`,
  };
}

export function CityTrain({ onOpen, suspended }: {
  onOpen: (city: CityAlbumData) => void;
  suspended: boolean;
}) {
  const { cities } = useSiteContent();
  const videoRef = useRef<HTMLVideoElement>(null);
  const displayRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const controlled = useRef(false);
  const hasCities = cities.length > 0;

  useEffect(() => {
    const video = videoRef.current;
    const display = displayRef.current;
    const frame = frameRef.current;
    if (!video || !display || !frame) return;

    const buttons = Array.from(frame.querySelectorAll<HTMLButtonElement>('[data-window-city]'));
    const weaver = display.closest<HTMLElement>('.stage-weaver');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    let requestedTime = video.currentTime;
    let renderFrame = 0;

    const syncWindows = () => {
      const time = video.currentTime;
      for (const button of buttons) Object.assign(button.style, windowStyle(button.dataset.windowCity!, time));
      frame.style.setProperty('--approach', String(Math.min(1, time / approachTime)));
    };

    const followPlayback = () => {
      if (!controlled.current && video.currentTime >= approachTime) video.pause();
      syncWindows();
      renderFrame = video.paused ? 0 : requestAnimationFrame(followPlayback);
    };

    const updatePlayback = () => {
      const doorProgress = Number(weaver?.dataset.doorProgress ?? 0);
      if (!inView || doorProgress < .26 || doorProgress > .76 ||
          suspended || reducedMotion.matches || document.hidden ||
          controlled.current || video.currentTime >= approachTime) {
        video.pause();
        return;
      }
      video.playbackRate = .55;
      void video.play().then(() => {
        if (!renderFrame) renderFrame = requestAnimationFrame(followPlayback);
      }).catch(() => {});
    };

    const onWheel = (event: WheelEvent) => {
      if (reducedMotion.matches || suspended || event.ctrlKey || !video.readyState || !event.deltaY) return;
      const current = controlled.current ? requestedTime : video.currentTime;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? display.clientHeight : 1);
      const next = Math.max(0, Math.min(endTime, current + delta * .004));
      if (Math.abs(next - current) < .001) return;
      event.preventDefault();
      controlled.current = true;
      requestedTime = next;
      video.pause();
      video.currentTime = next;
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    }, { threshold: 0.3 });
    observer.observe(display);
    const doors = new MutationObserver(updatePlayback);
    if (weaver) doors.observe(weaver, { attributeFilter: ['data-door-progress'] });
    display.addEventListener('wheel', onWheel, { passive: false });
    video.addEventListener('seeked', syncWindows);
    reducedMotion.addEventListener('change', updatePlayback);
    document.addEventListener('visibilitychange', updatePlayback);
    syncWindows();

    return () => {
      observer.disconnect();
      doors.disconnect();
      cancelAnimationFrame(renderFrame);
      display.removeEventListener('wheel', onWheel);
      video.removeEventListener('seeked', syncWindows);
      reducedMotion.removeEventListener('change', updatePlayback);
      document.removeEventListener('visibilitychange', updatePlayback);
      video.pause();
    };
  }, [suspended, cities, hasCities]);

  if (!hasCities) {
    return <div className="city-rose-garden city-train-empty">New horizons await.</div>;
  }

  return <div className="city-rose-garden city-train-scene">
    <div className="city-ambient-layers constellation-stage-bg" aria-hidden="true">
      <div className="pink-nebula-sky" />
      <div className="starfield-layer" />
      <div className="city-film-grain" />
      <div className="vignette-mask" />
    </div>
    <header className="city-garden-heading">
      <p>WEAVER / THE PLACES I KEEP</p>
      <h3>A constellation of <em>horizons.</em></h3>
    </header>
    <section ref={displayRef} className="city-train-display" aria-label="City train">
      <div ref={frameRef} className="city-train-frame">
        <video
          ref={videoRef}
          className="city-train-film"
          src="/images/life/train/constellation-rose.mp4"
          poster="/images/life/train/constellation-poster.webp"
          muted
          playsInline
          preload="none"
          aria-hidden="true"
        />
        {cities.filter(city => windows[city.slug]).map(city => (
          <button type="button" className="city-train-window" data-window-city={city.slug}
            style={windowStyle(city.slug, 0)} key={city.slug} onClick={() => onOpen(city)}>
            <span>{city.title}</span>
          </button>
        ))}
      </div>
      {cities.some(city => !windows[city.slug]) && <div className="city-train-stations">
        {cities.filter(city => !windows[city.slug]).map(city => (
          <button type="button" key={city.slug} onClick={() => onOpen(city)}>{city.title}</button>
        ))}
      </div>}
    </section>
  </div>;
}
