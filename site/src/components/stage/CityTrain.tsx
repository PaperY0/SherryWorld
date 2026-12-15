'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { CityAlbumData } from './city-albums';
import { useSiteContent } from './SiteContentProvider';
import './city-rose-garden.css';
import './city-train.css';

const assetPath = '/images/life/train/weaver-arrival-4k';
const referenceOrder = ['guangzhou', 'shanghai', 'beijing', 'shenzhen', 'qingdao'] as const;
const citiesOnTrack = {
  guangzhou: [0, '广州'],
  shenzhen: [1, '深圳'],
  qingdao: [2, '青岛'],
  shanghai: [3, '上海'],
  beijing: [4, '北京'],
} as const;

function isTrainCity(slug: string): slug is keyof typeof citiesOnTrack {
  return Object.hasOwn(citiesOnTrack, slug);
}

export function CityTrain({ onOpen, suspended }: {
  onOpen: (city: CityAlbumData) => void;
  suspended: boolean;
}) {
  const { cities } = useSiteContent();
  const displayRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const selectedCarriage = useRef<number | null>(null);
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const suspendedRef = useRef(suspended);
  const hasCities = cities.length > 0;
  const [activeCity, setActiveCity] = useState(0);

  function showCarriage(index: number) {
    const viewport = viewportRef.current;
    const carriages = viewport?.querySelectorAll<HTMLElement>('.city-train-carriage');
    const carriage = carriages?.[index];
    if (!viewport || !carriage) return;
    selectedCarriage.current = index;
    setActiveCity(index);
    viewport.scrollTo({
      left: carriage.offsetLeft,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  function updateActiveCarriage() {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const max = viewport.scrollWidth - viewport.clientWidth;
    let closest = Infinity;
    let closestIndex = 0;
    const carriages = viewport.querySelectorAll<HTMLElement>('.city-train-carriage');
    if (selectedCarriage.current !== null) {
      const target = carriages[selectedCarriage.current];
      if (target && Math.abs(viewport.scrollLeft - Math.min(max, target.offsetLeft)) < 2) {
        setActiveCity(selectedCarriage.current);
        selectedCarriage.current = null;
      }
      return;
    }
    carriages.forEach((carriage, index) => {
      const distance = Math.abs(carriage.offsetLeft - viewport.scrollLeft);
      if (distance < closest) {
        closest = distance;
        closestIndex = index;
      }
    });
    const atEnd = max > 0 && viewport.scrollLeft >= max - 2;
    setActiveCity(current => atEnd && (carriages[current]?.offsetLeft ?? 0) >= max ? current : closestIndex);
  }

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

        video.pause();
        return;
      }
      if (!hasStarted) {
        hasStarted = true;
        setStarted(true);
        video.src = assetPath + '.mp4';
      }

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

    let lastWheel = -Infinity;
    const wheel = (event: WheelEvent) => {
      if (!readyRef.current || event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const carriages = Array.from(viewport.querySelectorAll<HTMLElement>('.city-train-carriage'));
      const current = carriages.findIndex(carriage => carriage.hasAttribute('data-current'));
      const next = current + Math.sign(event.deltaY);
      if (next < 0 || next >= carriages.length) return;
      event.preventDefault();
      if (event.timeStamp - lastWheel < 430) return;
      lastWheel = event.timeStamp;
      showCarriage(next);
    };
    viewport.addEventListener('wheel', wheel, { passive: false });
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {

      observer.disconnect();
      changes.disconnect();
      viewport.removeEventListener('wheel', wheel);
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, [hasCities]);

  useEffect(() => {
    if (!ready) return;
    videoRef.current?.pause();
  }, [ready]);

  const stationCities = referenceOrder.flatMap(slug => cities.filter(city => city.slug === slug));

  if (!hasCities) return <div className="city-rose-garden city-train-empty">New horizons await.</div>;

  return <div className="city-rose-garden city-train-scene">
    <div className="city-ambient-layers constellation-stage-bg" aria-hidden="true">
      <div className="pink-nebula-sky" />
      <div className="starfield-layer" />
      <div className="city-film-grain" />
      <div className="vignette-mask" />
    </div>
    {ready && <header className="city-train-heading">
      <p>WEAVER / THE PLACES I KEEP</p>
      <h3>A constellation of <em>horizons.</em></h3>
    </header>}
    <section ref={displayRef} className="city-train-display" aria-label="City train"
      data-arrived={ready || undefined} data-suspended={suspended || undefined}>
      <div className="city-train-frame">
        <video className="city-train-film city-train-arrival" ref={videoRef}
          poster="/images/life/train/weaver-arrival-poster.webp" muted playsInline preload="none"
          aria-hidden="true" onEnded={arrive} onError={arrive} />
      </div>
      <div className="city-train-viewport" ref={viewportRef} onScroll={updateActiveCarriage}
        onPointerDown={() => { selectedCarriage.current = null; }} hidden={!ready}>
        {ready && <div className="city-train-track">
          {stationCities.map((city, index) => {
            if (!isTrainCity(city.slug)) return null;
            const [landmark, chineseName] = citiesOnTrack[city.slug];
            return <div className="city-train-carriage" key={city.slug}
              data-current={index === activeCity || undefined}
              style={{ '--car-index': index, '--landmark': landmark * 25 + '%' } as CSSProperties}>
              {index > 0 && <div className="city-train-gangway" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>}
              <div className="city-train-shell">
                <div className="city-train-roof" aria-hidden="true"><i /><i /><i /><i /><i /></div>
                <div className="city-train-body">
                  <div className="city-train-lamp city-train-lamp-left" aria-hidden="true" />
                  <button type="button" className="city-train-window" data-window-city={city.slug}
                    aria-label={city.title} onClick={() => onOpen(city)}>
                    <span className="city-train-city"><em>{city.title}</em><small lang="zh-CN">{chineseName}</small></span>
                    <span className="city-train-enter" aria-hidden="true">ENTER ↗</span>
                  </button>
                  <div className="city-train-lamp city-train-lamp-right" aria-hidden="true" />
                </div>
                <div className="city-train-bogie" aria-hidden="true"><i /><i /></div>
              </div>
            </div>;
          })}
        </div>}
      </div>
      {ready ? <>
        <nav className="city-train-navigation" aria-label="Browse carriages">
          {stationCities.map((city, index) => <button type="button" key={city.slug}
            aria-label={`Show ${city.title} carriage`} aria-current={index === activeCity ? 'true' : undefined}
            onClick={() => showCarriage(index)} />)}
        </nav>
        {cities.some(city => !isTrainCity(city.slug)) && <div className="city-train-stations">
          {cities.filter(city => !isTrainCity(city.slug)).map(city => (
            <button type="button" key={city.slug} onClick={() => onOpen(city)}>{city.title}</button>
          ))}
        </div>}
      </> : <button type="button" className="city-train-skip" onClick={arrive}>
        {started ? 'Skip arrival' : 'Explore the cities'}
      </button>}
    </section>
  </div>;
}
