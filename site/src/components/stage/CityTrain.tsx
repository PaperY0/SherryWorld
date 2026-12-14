'use client';

import { useEffect, useRef } from 'react';
import type { CityAlbumData } from './city-albums';
import { useSiteContent } from './SiteContentProvider';

import './city-rose-garden.css';
import './city-train.css';

// Normalized bounds on the static fallback poster.
const windows: Record<string, number[]> = {
  "guangzhou": [0.4092, 0.489, 0.5067, 0.573],
  "shenzhen": [0.5232, 0.4649, 0.6067, 0.5306],
  "qingdao": [0.6212, 0.4473, 0.693, 0.5023],
  "shanghai": [0.7055, 0.4333, 0.7671, 0.4814],
  "beijing": [0.7776, 0.4217, 0.8302, 0.4647]
};
type Train = Awaited<ReturnType<typeof import('./train-engine').createTrain>>;

export function CityTrain({ onOpen, suspended }: {
  onOpen: (city: CityAlbumData) => void;
  suspended: boolean;
}) {
  const { cities } = useSiteContent();
  const displayRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const display = displayRef.current;
    if (!display) return;
    const buttons = Array.from(display.querySelectorAll<HTMLButtonElement>('[data-window-city]'));
    const initialStyles = buttons.map(button => button.style.cssText);
    const weaver = display.closest<HTMLElement>('.stage-weaver');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let train: Train | undefined;
    let inView = false, loading = false, disposed = false;
    let frame = 0, previous = 0;

    function tick(now: number) {
      train!.draw(previous ? Math.min(.1, (now - previous) / 1000) : 0);
      previous = now;
      if (!display!.dataset.live) display!.dataset.live = 'true';
      frame = requestAnimationFrame(tick);
    }

    function update() {
      const progress = Number(weaver?.dataset.doorProgress ?? 0);
      const active = inView && !document.hidden && !reducedMotion.matches &&
        progress > .18 && progress < .81 && !display!.hasAttribute('data-suspended');
      if (!active) {
        cancelAnimationFrame(frame);
        previous = frame = 0;
        return;
      }
      if (train) {
        if (!frame) frame = requestAnimationFrame(tick);
      } else if (!loading) {
        loading = true;
        void import('./train-engine').then(module => module.createTrain(display!, buttons)).then(scene => {
          if (disposed) return scene.dispose();
          train = scene;
          update();
        }).catch(() => { /* Keep the clickable poster if WebGL is unavailable. */ });
      }
    }

    function onWheel(event: WheelEvent) {
      if (!frame || !train || event.ctrlKey || !event.deltaY) return;
      const progress = Number(weaver?.dataset.doorProgress);
      if (progress < .27 || progress > .69) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? display!.clientHeight : 1;
      train.accelerate(Math.abs(event.deltaY) * unit);
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(display);
    const changes = new MutationObserver(update);
    if (weaver) changes.observe(weaver, { attributeFilter: ['data-door-progress'] });
    changes.observe(display, { attributeFilter: ['data-suspended'] });
    display.addEventListener('wheel', onWheel, { passive: false });
    reducedMotion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      disposed = true;
      observer.disconnect();
      changes.disconnect();
      cancelAnimationFrame(frame);
      display.removeEventListener('wheel', onWheel);
      reducedMotion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      train?.dispose();
      delete display.dataset.live;
      buttons.forEach((button, i) => { button.style.cssText = initialStyles[i]; });
    };
  }, [cities]);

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
    <section ref={displayRef} className="city-train-display" aria-label="City train" data-suspended={suspended || undefined}>
      <div className="city-train-frame">
        <img className="city-train-film" src="/images/life/train/constellation-poster.webp" alt="" />
        {cities.filter(city => windows[city.slug]).map(city => {
          const [x, y, right, bottom] = windows[city.slug];
          return <button type="button" className="city-train-window" data-window-city={city.slug}
            style={{ left: x * 100 + '%', top: y * 100 + '%', width: (right-x) * 100 + '%', height: (bottom-y) * 100 + '%' }}
            key={city.slug} onClick={() => onOpen(city)}>
            <span>{city.title}</span>
          </button>;
        })}
      </div>
      {cities.some(city => !windows[city.slug]) && <div className="city-train-stations">
        {cities.filter(city => !windows[city.slug]).map(city => (
          <button type="button" key={city.slug} onClick={() => onOpen(city)}>{city.title}</button>
        ))}
      </div>}
    </section>
  </div>;
}
