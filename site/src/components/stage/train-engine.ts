import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const radius = 39;
const pitch = .72;
const baseSpeed = .85;

// Camera follows the train along a circular arc. Sleepers travel backwards
// through the camera frame, so there is no seam or end of the track.
function place(object: T.Object3D, s: number, y = 0) {
  const angle = s / radius;
  object.position.set(radius * Math.sin(angle), y, radius * (1 - Math.cos(angle)));
  object.rotation.y = -angle;
}

function runningGear(engine: T.Object3D) {
  return ['Left', 'Right'].map(side => {
    const coupling = engine.getObjectByName('CouplingRod_' + side)!;
    const rod = engine.getObjectByName('MainRod_' + side)!;
    const slider = engine.getObjectByName('Crosshead_' + side)!;
    const phase = Math.atan2(rod.position.y - .62, rod.position.x - 1.25);
    return (distance: number) => {
      const a = phase - distance / .62;
      const x = 1.25 + .3 * Math.cos(a);
      const dy = .3 * Math.sin(a);
      const dx = Math.sqrt(.25 - dy * dy);
      coupling.position.x = rod.position.x = x;
      coupling.position.y = rod.position.y = .62 + dy;
      rod.rotation.z = Math.atan2(-dy, dx);
      slider.position.x = x + dx;
    };
  });
}

function softLight() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(.32, '#ffffff70');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}

export async function createTrain(display: HTMLElement, buttons: HTMLButtonElement[]) {
  const [model, atlas] = await Promise.all([
    new GLTFLoader().loadAsync('/images/life/train/rose.glb'),
    new T.TextureLoader().loadAsync('/images/life/train/city-windows.webp'),
  ]);
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, .5, 120);
  const engine = model.scene.getObjectByName('Locomotive')!;
  const rear = engine.clone();
  const cars = model.scene.children.filter(o => o.name.startsWith('Car_')).sort((a,b) => a.name.localeCompare(b.name));
  const vehicles = [engine, ...cars, rear];
  scene.add(...vehicles);
  const gears = [...runningGear(engine), ...runningGear(rear)];
  const wheels: T.Object3D[] = [];
  const textures = [atlas, softLight()];
  scene.traverse(o => {
    if (o.userData.radius) wheels.push(o);
    if (!(o instanceof T.Mesh)) return;
    const material = o.material as T.MeshStandardMaterial;
    if (material.metalness > .55) material.metalness = .48;
  });

  const windows = cars.map((car, index) => {
    const city = car.name.split('_')[2];
    const pane = car.getObjectByName('Panorama_' + city) as T.Mesh;
    const map = atlas.clone();
    map.colorSpace = T.SRGBColorSpace;
    map.flipY = false;
    map.repeat.set(.198, .59);
    map.offset.set(index / 5 + .001, .2);
    textures.push(map);
    for (const material of [pane.material].flat()) material.dispose();
    pane.material = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
    const button = buttons.find(b => b.dataset.windowCity === city.toLowerCase());
    return { car, button };
  });
  scene.add(new T.HemisphereLight(0xfff1ea, 0x926679, 1.45));
  for (const [x,y,z,color,power] of [[8,12,-14,0xffe4c2,2.4],[-5,8,6,0xffbbad,2.4]]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x,y,z);
    scene.add(light);
  }
  for (const loco of [engine, rear]) {
    const lamp = new T.Sprite(new T.SpriteMaterial({ map: textures[1], color: 0xffc37d,
      blending: T.AdditiveBlending, depthWrite: false }));
    lamp.position.set(3.85, 2.55, 0);
    lamp.scale.setScalar(2.4);
    loco.add(lamp);
  }
  const steam = Array.from({ length: 24 }, () => {
    const puff = new T.Sprite(new T.SpriteMaterial({ map: textures[1], color: 0xe9b8cb, depthWrite: false }));
    engine.add(puff);
    return puff;
  });

  const ties = new T.InstancedMesh(new T.BoxGeometry(.24, .12, 2.5),
    new T.MeshStandardMaterial({color: 0x523442}), 124);
  ties.frustumCulled = false;
  scene.add(ties);
  const marker = new T.Object3D();
  for (const side of [-1,1]) {
    const points = Array.from({length: 161}, (_, i) => {
      const a = (i - 80) * .015;
      const r = radius + side * .75;
      return new T.Vector3(r * Math.sin(a), -.075, radius - r * Math.cos(a));
    });
    scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 160, .075, 8),
      new T.MeshStandardMaterial({ color: 0xb78279, metalness: .48, roughness: .32 })));
  }

  let width = 1, height = 1;
  function resize() {
    width = display.clientWidth || 1;
    height = display.clientHeight || 1;
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, 2560 / width));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(display);
  const point = new T.Vector3();
  let distance = 0, speed = baseSpeed, boost = 0;
  function draw(dt: number) {
    speed = T.MathUtils.damp(speed, baseSpeed + boost, 7, dt);
    boost *= Math.exp(-1.3 * dt);
    distance += speed * dt;
    const approach = 1 - Math.exp(-distance / 5);
    const lead = 14 + 4.2 * approach;
    vehicles.forEach((v, i) => place(v, lead - i * 6 - (i ? .2 : 0) - (v === rear ? .2 : 0)));
    rear.rotation.y += Math.PI;
    for (const wheel of wheels) {
      wheel.rotation.z = (wheel.parent === rear ? distance : -distance) / wheel.userData.radius;
    }
    gears.forEach((move, i) => move(i < 2 ? distance : -distance));
    steam.forEach((puff, i) => {
      const age = (distance / 6 + i / steam.length) % 1;
      puff.position.set(2.95 - 6 * age, 3.64 + 2 * Math.sqrt(age), .12 * Math.sin(age * 14));
      puff.scale.setScalar(.48 + age * 2.2);
      puff.material.opacity = .48 * (1 - age) ** 2;
    });
    for (let i = 0; i < ties.count; i++) {
      place(marker, (i - ties.count / 2) * pitch - (distance - lead) % pitch, -.2);
      marker.updateMatrix();
      ties.setMatrixAt(i, marker.matrix);
    }
    ties.instanceMatrix.needsUpdate = true;

    const span = Math.max(46 - approach * 4, camera.aspect * 10.5);
    camera.position.set(8 - 5 * approach, 12, -38 + 8 * approach);
    camera.lookAt(lead - 14.8 - 2.5 * approach, 1.65, 2);
    camera.fov = 2 * Math.atan(span / (2 * camera.aspect * camera.position.length())) * 180 / Math.PI;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    for (const {car, button} of windows) {
      if (!button) continue;
      let x0 = width, y0 = height, x1 = 0, y1 = 0;
      for (const x of [-2.48, 2.48]) for (const y of [1.22, 2.25]) {
        point.set(x, y, -1.037).applyMatrix4(car.matrixWorld).project(camera);
        const px = (1 + point.x) * width / 2, py = (1 - point.y) * height / 2;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px);
        y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      button.style.transform = `translate3d(${x0}px,${y0}px,0)`;
      button.style.width = (x1 - x0) + 'px';
      button.style.height = (y1 - y0) + 'px';
    }
    display.dataset.distance = distance.toFixed(3);
    display.dataset.speed = speed.toFixed(3);
  }

  display.prepend(renderer.domElement);
  return {
    draw,
    accelerate(delta: number) { boost = Math.min(5, boost + delta * .009); },
    dispose() {
      observer.disconnect();
      renderer.domElement.remove();
      scene.traverse(o => {
        if (o instanceof T.Mesh || o instanceof T.Sprite) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        }
      });
      ties.dispose();
      textures.forEach(t => t.dispose());
      renderer.dispose();
    },
  };
}
