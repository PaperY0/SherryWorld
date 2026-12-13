'use client';

import type { CityAlbumData } from './city-albums';
import { useSiteContent } from './SiteContentProvider';
import './city-rose-garden.css';
import './city-train.css';

const windows = ['guangzhou', 'shenzhen', 'qingdao', 'shanghai', 'beijing'];
export const railHeight = (x: number) => 365 - 345 * (Math.min(x, 1440) / 1440) + 210 * (Math.min(x, 1440) / 1440) ** 2;
export const railAngle = (x: number) => x > 1440 ? 0 : Math.atan((-345 + 420 * x / 1440) / 1440) * 180 / Math.PI;
const railPath = 'M0 365 C480 250 960 205 1440 230';

export function CityTrain({ onOpen }: { onOpen: (city: CityAlbumData) => void }) {
  const { cities } = useSiteContent();
  if (!cities.length) {
    return <div className="city-rose-garden city-train-empty">New horizons await.</div>;
  }

  const width = Math.max(1630, 890 + cities.length * 183);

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
    <section className="city-train-scroll" aria-label="City train" tabIndex={0}>
      <div className="city-train-track" style={{ '--track-width': width } as React.CSSProperties}>
        <svg className="train-rails" viewBox={`0 0 ${width} 400`} aria-hidden="true">
          <path d={`${railPath} H${width}`} className="train-track-bed" />
          <path d="M1260 226 C1540 231 1470 75 1140 74 Q1050 70 1040 36" className="train-distance" />
          {Array.from({ length: Math.ceil(width / 17) }, (_, index) => {
            const x = index * 17;
            const y = railHeight(Math.min(x, 1440));
            return <line key={x} x1={x - 7} x2={x + 7} y1={y - 10} y2={y + 23} className="train-sleeper" />;
          })}
          <path d={`${railPath} H${width}`} className="train-rail" />
          <path d={`${railPath} H${width}`} className="train-rail" transform="translate(0 15)" />
        </svg>
        {[137, 350 + cities.length * 183].map((x, index) => (
          <div className={`train-engine ${index === 0 ? 'train-engine-left' : 'train-engine-right'}`} key={x}
            data-train-x={x} aria-hidden="true" style={{
              '--car-x': `${x / width * 100}%`,
              '--car-y': `${railHeight(x) / 4}%`,
              '--car-angle': `${railAngle(x)}deg`,
            } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="train-engine-body">
              <img src="/images/life/train/model-engine.webp" alt="" />
              <i className="train-engine-smoke" />
              <i className="train-wheel train-drive-wheel train-drive-wheel-front" />
              <i className="train-wheel train-drive-wheel train-drive-wheel-rear" />
            </div>
          </div>
        ))}
        {cities.map((city, index) => {
          const x = 354 + index * 183;
          const landmark = windows.indexOf(city.slug);
          const scenery = city.photos.find(photo => photo.category === 'scenery');
          const style = {
            '--car-x': `${x / width * 100}%`,
            '--car-y': `${railHeight(x) / 4}%`,
            '--car-angle': `${railAngle(x)}deg`,
            '--car-model': `url("/images/life/train/model-${landmark >= 0 ? city.slug : "guangzhou"}.webp")`,
            '--city-window': landmark >= 0
              ? 'url("/images/life/train/city-windows.webp")'
              : scenery ? `url("${scenery.src}")` : 'none',
            '--city-window-position': landmark >= 0 ? `${landmark * 25}%` : '50%',
            '--city-window-size': landmark >= 0 ? '500% 110%' : 'cover',
          } as React.CSSProperties;

          return <button className="train-car" key={city.slug} data-train-x={x} style={style} onClick={() => onOpen(city)}>
            {landmark < 0 && scenery && <span className="train-car-window" aria-hidden="true" />}
            <span className="train-city-name">{city.title}</span>
            <span className="train-car-wheels" aria-hidden="true">
              <i className="train-wheel" /><i className="train-wheel" />
              <i className="train-wheel" /><i className="train-wheel" />
            </span>
          </button>;
        })}
      </div>
    </section>
    <p className="city-train-swipe">Swipe to explore the cities <span aria-hidden="true">→</span></p>
  </div>;
}
