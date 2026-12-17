'use client';
import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CityAlbum } from './CityAlbum';
import { cityAlbums, type CityAlbumData } from './city-albums';
import { useSiteContent } from './SiteContentProvider';
import './stage-weaver.css';
export function StageWeaver({ enabled }: { enabled: boolean }) {
  const root = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const celestialTrain = useRef<HTMLIFrameElement>(null);
  const albumFromTrain = useRef(false);
  const { cities } = useSiteContent();
  const [city, setCity] = useState<CityAlbumData | null>(null);
  const stationAlbums = cityAlbums.filter(station => cities.some(city => city.slug === station.slug));
  const extraCities = cities.filter(city => !cityAlbums.some(station => station.slug === city.slug));
  const trainUrl = `/weaver/celestial-train.html?embedded=1&albums=${stationAlbums.map(station => station.slug).join(',')}`;
  const doorCopy = <div className="weaver-door-copy"><p className="weaver-eyebrow">03 / THE LIFE BETWEEN CREATIONS</p><div className="weaver-door-title"><em>Weaver</em><span>LIFE IN TAPESTRY</span></div><p className="weaver-door-note">Footsteps across cities, flavors on the palate, and an endless curiosity for the world.<br />Interlacing together to weave a full, textured life of my own.</p></div>;
  useEffect(() => {
    if (!enabled || !root.current || !scene.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const host = root.current;
    const trainScene = scene.current;
    const setTrainVisible = (visible: boolean) => {
      if (trainScene.dataset.visible === String(visible)) return;
      trainScene.dataset.visible = String(visible);
      celestialTrain.current?.contentWindow?.postMessage({ type: 'weaver:train-visibility', visible }, '*');
    };
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: reduce)', () => {
      trainScene.inert = false;
      setTrainVisible(true);
    }, host);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const opening = .15;
      const closing = 3;
      trainScene.inert = true;
      setTrainVisible(false);
      const timeline = gsap.timeline({
        onUpdate: () => {
          const time = timeline.time();
          host.dataset.doorProgress = String(timeline.progress());
          trainScene.inert = time < opening + 1 || time > closing;
          setTrainVisible(time > opening && time < closing + 1);
        },
        scrollTrigger: { trigger: host, start: 'top top', end: 'bottom bottom', scrub: .4, invalidateOnRefresh: true, onUpdate: trigger => { host.dataset.scrollProgress = String(trigger.progress); } },
      });
      timeline.fromTo(host.querySelector('.weaver-door-left'), { xPercent: 0 }, { xPercent: -100, duration: 1, ease: 'none' }, opening)
        .fromTo(host.querySelector('.weaver-door-right'), { xPercent: 0 }, { xPercent: 100, duration: 1, ease: 'none' }, opening)
        .to(host.querySelector('.weaver-door-left'), { xPercent: 0, duration: 1, ease: 'none' }, closing)
        .to(host.querySelector('.weaver-door-right'), { xPercent: 0, duration: 1, ease: 'none' }, closing)
        .to({}, { duration: .3 }, 4);
      host.dataset.doorProgress = '0';
      host.dataset.scrollProgress = '0';
      host.dataset.motionReady = 'true';
      return () => { delete host.dataset.motionReady; };
    }, host);
    return () => media.revert();
  }, [enabled]);
  useEffect(() => {
    const receiveTrainMessage = (event: MessageEvent) => {
      const train = celestialTrain.current?.contentWindow;
      if (!train || event.source !== train) return;
      if (event.data?.type === 'weaver:train-ready') {
        train.postMessage({ type: 'weaver:train-visibility', visible: scene.current?.dataset.visible === 'true' }, '*');
      } else if (event.data?.type === 'weaver:open-album') {
        const match = cities.find(item => item.slug === event.data.slug);
        if (match) {
          albumFromTrain.current = true;
          setCity(match);
        }
      }
    };
    window.addEventListener('message', receiveTrainMessage);
    return () => window.removeEventListener('message', receiveTrainMessage);
  }, [cities]);
  const closeAlbum = () => {
    setCity(null);
    if (albumFromTrain.current) {
      albumFromTrain.current = false;
      requestAnimationFrame(() => {
        celestialTrain.current?.contentWindow?.postMessage({ type: 'weaver:focus-window' }, '*');
      });
    }
  };
  return <section ref={root} id="stage-weaver" className="stage-weaver" aria-labelledby="weaver-title">
    <div className="weaver-viewport">
      <h2 className="weaver-accessible-title" id="weaver-title">Weaver — Life in tapestry</h2>
      <div ref={scene} className="weaver-scene">
        {enabled && <iframe ref={celestialTrain} src={trainUrl} title="Interactive 3D Celestial Train" sandbox="allow-scripts" loading="lazy" />}
        {enabled && extraCities.length > 0 && <nav className="weaver-extra-cities" aria-label="More city albums">
          {extraCities.map(city => <button type="button" key={city.slug} onClick={() => setCity(city)}>{city.title}</button>)}
        </nav>}
      </div>
      <div className="weaver-doors" aria-hidden="true">
        <div className="weaver-door weaver-door-left">{doorCopy}</div>
        <div className="weaver-door weaver-door-right">{doorCopy}</div>
      </div>
    </div>
    <CityAlbum city={city} onClose={closeAlbum} />
  </section>;
}
