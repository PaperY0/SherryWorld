'use client';

import { useEffect, useRef } from 'react';
import type { CityAlbumData } from './city-albums';
import { useSiteContent } from './SiteContentProvider';
import './city-rose-garden.css';
import './city-train.css';

export function CityTrain({ onOpen, suspended }: {
  onOpen: (city: CityAlbumData) => void;
  suspended: boolean;
}) {
  const { cities } = useSiteContent();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;

    const updatePlayback = () => {
      if (!inView || suspended || reducedMotion.matches || document.hidden) {
        video.pause();
        return;
      }
      void video.play().catch(() => {
        // The poster remains available if the browser blocks autoplay.
      });
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    }, { threshold: 0.3 });

    observer.observe(video);
    reducedMotion.addEventListener('change', updatePlayback);
    document.addEventListener('visibilitychange', updatePlayback);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener('change', updatePlayback);
      document.removeEventListener('visibilitychange', updatePlayback);
      video.pause();
    };
  }, [suspended]);

  if (!cities.length) {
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
    <section className="city-train-display" aria-label="City train">
      <video
        ref={videoRef}
        className="city-train-film"
        src="/images/life/train/constellation-rose.mp4"
        poster="/images/life/train/constellation-poster.webp"
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
      />
      <div className="city-train-stations">
        {cities.map(city => (
          <button type="button" key={city.slug} onClick={() => onOpen(city)}>{city.title}</button>
        ))}
      </div>
    </section>
  </div>;
}
