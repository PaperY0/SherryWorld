'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { CityAlbumData } from './city-albums';
import { useSiteContent } from './SiteContentProvider';
import './city-rose-garden.css';
import './city-train.css';

const assetPath = '/images/life/train/rose-arrival';
// Pixel bounds on the 960 × 540 reference of the decoded final frame.
const windows: Record<string, [number, number, number, number]> = {
  guangzhou: [361, 282, 491, 393],
  shenzhen: [507, 254, 619, 351],
  qingdao: [630, 236, 726, 321],
  shanghai: [738, 221, 822, 296],
  beijing: [832, 209, 904, 276],
};

export function CityTrain({ onOpen, suspended }: {
  onOpen: (city: CityAlbumData) => void;
  suspended: boolean;
}) {
  const { cities } = useSiteContent();
  const displayRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const suspendedRef = useRef(suspended);
  const hasCities = cities.length > 0;

  function arrive() {
    readyRef.current = true;
    setReady(true);
  }

  useEffect(() => {
    suspendedRef.current = suspended;
    if (suspended) videoRef.current?.pause();
  }, [suspended]);

  useEffect(() => {
    const display = displayRef.current;
    const viewport = viewportRef.current;
    const video = videoRef.current;
    if (!display || !viewport || !video) return;

    const weaver = display.closest<HTMLElement>('.stage-weaver');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let hasStarted = false;
    let active = false;
    let frame = 0;

    const followArrival = () => {
      if (!active || readyRef.current) return;
      if (Number.isFinite(video.duration)) {
        const max = viewport.scrollWidth - viewport.clientWidth;
        const progress = Math.min(1, video.currentTime / (video.duration * .92));
        viewport.scrollLeft = max * (1 - progress * .5);
      }
      frame = requestAnimationFrame(followArrival);
    };

    const sync = () => {
      if (readyRef.current) return;
      if (motion.matches) {
        arrive();
        return;
      }

      const progress = Number(weaver?.dataset.doorProgress ?? 0);
      const shouldPlay = visible && !document.hidden && !suspendedRef.current &&
        progress >= .26 && progress <= .74;
      if (shouldPlay === active) return;
      active = shouldPlay;
      if (!active) {
        cancelAnimationFrame(frame);
        video.pause();
        return;
      }
      if (!hasStarted) {
        hasStarted = true;
        setStarted(true);
        video.src = assetPath + '.mp4';
      }
      followArrival();
      void video.play().catch(error => {
        if (active && !(error instanceof DOMException && error.name === 'AbortError')) arrive();
      });
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(display);

    const changes = new MutationObserver(sync);
    if (weaver) changes.observe(weaver, { attributeFilter: ['data-door-progress'] });
    changes.observe(display, { attributeFilter: ['data-suspended'] });

    const wheel = (event: WheelEvent) => {
      if (!readyRef.current || event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientWidth : 1;
      const previous = viewport.scrollLeft;
      viewport.scrollLeft += event.deltaY * unit;
      if (viewport.scrollLeft !== previous) event.preventDefault();
    };
    viewport.addEventListener('wheel', wheel, { passive: false });
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      changes.disconnect();
      viewport.removeEventListener('wheel', wheel);
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, [hasCities]);

  useEffect(() => {
    if (ready) videoRef.current?.pause();
  }, [ready]);

  if (!hasCities) return <div className="city-rose-garden city-train-empty">New horizons await.</div>;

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
    <section ref={displayRef} className="city-train-display" aria-label="City train"
      data-arrived={ready || undefined} data-suspended={suspended || undefined}>
      <div className="city-train-viewport" ref={viewportRef}>
        <div className="city-train-frame">
          <img className="city-train-film city-train-platform" src={assetPath + '-platform.webp'} alt="" />
          <video className="city-train-film city-train-arrival" ref={videoRef}
            poster={assetPath + '-preview.webp'} muted playsInline preload="none" aria-hidden="true"
            onEnded={arrive} onError={arrive} />
          {ready && cities.filter(city => Object.hasOwn(windows, city.slug)).map(city => {
            const [x0, y0, x1, y1] = windows[city.slug];
            const style: CSSProperties = {
              left: x0 / 9.6 + '%', top: y0 / 5.4 + '%',
              width: (x1 - x0) / 9.6 + '%', height: (y1 - y0) / 5.4 + '%',
            };
            return <button type="button" className="city-train-window" data-window-city={city.slug}
              style={style} key={city.slug} onClick={() => onOpen(city)}>
              <span>{city.title}</span>
            </button>;
          })}
        </div>
      </div>
      {ready ? <>
        <p className="city-train-hint">Scroll to explore · Select a window</p>
        {cities.some(city => !Object.hasOwn(windows, city.slug)) && <div className="city-train-stations">
          {cities.filter(city => !Object.hasOwn(windows, city.slug)).map(city => (
            <button type="button" key={city.slug} onClick={() => onOpen(city)}>{city.title}</button>
          ))}
        </div>}
      </> : <button type="button" className="city-train-skip" onClick={arrive}>
        {started ? 'Skip arrival' : 'Explore the cities'}
      </button>}
    </section>
  </div>;
}
