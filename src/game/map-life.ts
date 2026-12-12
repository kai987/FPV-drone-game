import * as THREE from 'three';
import type { MapId } from './map-catalog.ts';
import type { Vec3 } from './flight.ts';
import { WATER_LEVEL } from './landscape.ts';
import { getMapLayout } from './map-layout.ts';
import { DOWNTOWN_STREETS, explorationGroundHeight } from './exploration-layout.ts';
import { balloon, cityCar, glider, sailboat, windsock } from './scenery-models.ts';

type Animate = (time: number, camera: Vec3, wind: Vec3) => void;
type Lighting = (night: boolean) => void;
const tau = Math.PI * 2;
const sides = [-1, 1];
const axes = [false, true];
const queue = [0, 13];
const wrap = (value: number, span: number) => value - Math.floor(value / span) * span;

// One small, soft mask for the entire particle field. No network requests or
// per-sprite sorting. Distant columns can share the same buffer and draw call.
function softMask() {
  const side = 32;
  const data = new Uint8Array(side * side * 4).fill(255);
  for (let i = 0; i < side * side; i++) {
    const r = Math.hypot((i % side) - 15.5, Math.floor(i / side) - 15.5) / 16;
    data[i * 4 + 3] = 255 * Math.max(0, 1 - r * r) ** 2;
  }
  const map = new THREE.DataTexture(data, side, side);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function mist(group: THREE.Group, id: 'factory' | 'desert' | 'mountains', light: Lighting[], compact: boolean): Animate {
  const snow = id === 'mountains', dust = id === 'desert';
  const sources = dust
    ? [[-75, -66], [275, -336], [-521, -645], [365, -990], [903, 235], [-950, 610]].map(([x, z]) => ({
      x, z, y: explorationGroundHeight('desert', x, z), radius: 3,
    }))
    : getMapLayout(id).chimneys.map(c => ({ ...c, y: c.height + 2 }));
  const perSource = compact ? 24 : 46;
  const count = snow ? (compact ? 450 : 980) : perSource * sources.length;
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  const material = new THREE.PointsMaterial({
    size: snow ? .13 : dust ? 13 : 38, transparent: true, depthWrite: false, map: softMask(),
    opacity: snow ? .79 : dust ? .105 : .14, toneMapped: false,
  });
  light.push(night => material.color.set(snow ? (night ? '#bad9ff' : '#ffffff')
    : dust ? (night ? '#695948' : '#b26731') : (night ? '#465267' : '#ffffff')));
  const cloud = new THREE.Points(geometry, material);
  cloud.name = snow ? 'Alpine flurries' : dust ? 'Dune dust devils' : 'Steam plumes';
  cloud.frustumCulled = false;
  group.add(cloud);

  if (snow) {
    // Wrap world-space flakes around the current view. Integrate wind rather
    // than multiplying changing gusts by total flight time.
    let previous = 0, driftX = 0, driftZ = 0;
    return (time, camera, wind) => {
      const dt = THREE.MathUtils.clamp(time - previous, 0, .25);
      previous = time;
      driftX += wind.x * dt; driftZ += wind.z * dt;
      for (let i = 0; i < count; i++) {
        const x = wrap(i * 37.317 + driftX - camera.x + 24, 48) - 24;
        const z = wrap(i * 14.7123 + driftZ - camera.z + 24, 48) - 24;
        const y = wrap(i * 19.985 - time * (1.6 + i % 5 * .16) - camera.y + 14, 28) - 14;
        positions.setXYZ(i, camera.x + x, camera.y + y, camera.z + z);
      }
      positions.needsUpdate = true;
    };
  }

  return (time, camera, wind) => {
    let n = 0;
    for (const source of sources) {
      const dx = source.x - camera.x, dz = source.z - camera.z;
      if (dx * dx + dz * dz > 2000 * 2000) continue;
      for (let j = 0; j < perSource; j++) {
        const t = wrap(j / perSource + time / (dust ? 7 : 16) + source.z * .13, 1);
        const angle = t * tau * (dust ? 3 : .4) - time * (dust ? 1.8 : .25) + j * 2.4;
        const turbulence = Math.sin(source.x + t * 8 + time * .35) * t;
        const r = source.radius * (dust ? .46 + 2.3 * t : .5 + 6 * t * t);
        const drift = t * t * (dust ? 1.6 : 23);
        positions.setXYZ(n++, source.x + turbulence * 9 + r * Math.cos(angle) + drift * wind.x,
          source.y + t * (dust ? 45 : 105), source.z + turbulence * 5 + r * Math.sin(angle) + drift * wind.z);
      }
    }
    geometry.setDrawRange(0, n);
    positions.needsUpdate = true;
  };
}

function flock(group: THREE.Group, coastal: boolean, light: Lighting[], compact: boolean): Animate {
  const count = compact ? 9 : 16;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 12 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
  const birds = new THREE.Mesh(geometry, material);
  birds.frustumCulled = false;
  birds.name = coastal ? 'Gulls' : 'Valley swifts';
  group.add(birds);
  light.push(night => material.color.set(night ? '#8594ad' : coastal ? '#fff9e4' : '#253740'));
  return time => {
    let n = 0;
    for (let i = 0; i < count; i++) {
      const a = time * .084 + i * .061 - (coastal ? 1.02 : 0);
      const x = (coastal ? 91 : -20) + 104 * Math.sin(a) + 4 * Math.sin(i * 8);
      const z = (coastal ? -110 : -74) + 70 * Math.cos(a) + 4 * Math.cos(i * 9);
      const y = 31 + 6 * Math.sin(i * 2.9 + time * .53) + (i % 3) * 1.6;
      const flap = .48 * Math.sin(time * 6 + i * 3.7) * Math.max(0, Math.cos(time * .8 + i * .56));
      const s = Math.sin(a), c = Math.cos(a);
      for (const side of sides) {
        const mx = x + s * .59 * side, mz = z + c * .59 * side;
        positions.setXYZ(n++, x + c * .39, y, z - s * .39);
        positions.setXYZ(n++, mx, y + .22 + flap * .25, mz);
        positions.setXYZ(n++, x - c * .34, y, z + s * .34);
        positions.setXYZ(n++, x - c * .34, y, z + s * .34);
        positions.setXYZ(n++, mx, y + .22 + flap * .25, mz);
        positions.setXYZ(n++, x + s * 1.21 * side - c * .43, y + flap, z + c * 1.21 * side + s * .43);
      }
    }
    positions.needsUpdate = true;
  };
}

// Opposing lanes share a green phase, with a full stop before the crosswalk.
// The perpendicular direction starts only once the intersection is clear.
const phase = (time: number, across: boolean) => wrap(time + (across ? 29 : 5), 48);
export function streetProgress(time: number, across: boolean) {
  const t = Math.min(1, phase(time, across) / 24);
  return t * t * (3 - 2 * t) * 400;
}

function traffic(group: THREE.Group, material: THREE.Material, light: Lighting[], compact: boolean): Animate {
  const count = DOWNTOWN_STREETS.length ** 2 * 4 * queue.length;
  const cars = ['#e59721', '#578798', '#dbddd5', '#a33930'].map((color, i) => {
    const mesh = new THREE.InstancedMesh(cityCar(color, i === 0), material, count);
    mesh.name = 'Avenue traffic';
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  });
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .19, .1),
    new THREE.MeshBasicMaterial({ toneMapped: false }), count * 2);
  lamps.name = 'City running lights';
  lamps.frustumCulled = false;
  lamps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const headlights = new THREE.Color('#fff5c6'), tailLights = new THREE.Color('#ff3921');
  for (let i = 0; i < count * 2; i++) lamps.setColorAt(i, i % 2 ? tailLights : headlights);
  group.add(lamps);
  light.push(night => { lamps.visible = night; });
  const transform = new THREE.Object3D();
  const radius = compact ? 530 : 880;
  const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.16, 4.74).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#10171c', transparent: true, opacity: .36, depthWrite: false }), count);
  shadows.frustumCulled = false;
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shadows.name = 'Vehicle contact shadows';
  group.add(shadows);
  return (time, camera) => {
    for (const car of cars) car.count = 0;
    lamps.count = shadows.count = 0;
    let i = 0;
    for (const across of axes) {
      const distance = streetProgress(time, across);
      for (const street of DOWNTOWN_STREETS) for (const block of DOWNTOWN_STREETS) {
        for (const direction of sides) for (const gap of queue) {
          const mesh = cars[(i++ + Math.abs(block / 400) + (across ? 1 : 0)) % cars.length];
          const along = block + direction * (distance - 36 - gap);
          const lane = street + (across ? -1 : 1) * 5.45 * direction;
          const x = across ? along : lane, z = across ? lane : along;
          if (Math.abs(x) > 2340 || Math.abs(z) > 2340 || (x - camera.x) ** 2 + (z - camera.z) ** 2 > radius ** 2) continue;
          transform.position.set(x, 2.12, z);
          transform.rotation.y = across ? -direction * Math.PI / 2 : direction > 0 ? Math.PI : 0;
          transform.updateMatrix();
          mesh.setMatrixAt(mesh.count++, transform.matrix);
          shadows.setMatrixAt(shadows.count++, transform.matrix);
          if (lamps.visible) for (const side of [1, -1]) {
            transform.position.set(x + (across ? side * direction * 2.32 : 0), 2.88, z + (across ? 0 : side * direction * 2.32));
            transform.updateMatrix();
            lamps.setMatrixAt(lamps.count++, transform.matrix);
          }
        }
      }
    }
    for (const car of cars) car.instanceMatrix.needsUpdate = true;
    shadows.instanceMatrix.needsUpdate = true;
    if (lamps.visible) lamps.instanceMatrix.needsUpdate = true;
  };
}

// Each approach has its own mast just outside the 32 m intersection. Lamp
// colors change at phase boundaries without rebuilding the street geometry.
function intersections(group: THREE.Group, poles: Mast[]): Animate {
  const count = DOWNTOWN_STREETS.length ** 2 * 4;
  const steel = new THREE.MeshStandardMaterial({ color: '#344044' });
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.13, .18, 6, 6), steel, count);
  const signs = new THREE.InstancedMesh(new THREE.BoxGeometry(.92, 2.1, .72), steel, count);
  const lights = new THREE.InstancedMesh(new THREE.CircleGeometry(.24, 8),
    new THREE.MeshBasicMaterial({ toneMapped: false }), count * 3);
  lights.name = 'Intersection signals';
  group.add(posts, signs, lights);
  const object = new THREE.Object3D();
  let index = 0;
  for (const x of DOWNTOWN_STREETS) for (const z of DOWNTOWN_STREETS) {
    for (let i = 0; i < 4; i++) {
      const yaw = i * Math.PI / 2, dx = Math.sin(yaw), dz = Math.cos(yaw);
      const px = x + (dx + dz) * 17.8, pz = z + (dz - dx) * 17.8;
      poles.push({ x: px, z: pz, radius: .46, height: 7.6 });
      object.position.set(px, 5, pz);
      object.rotation.y = yaw;
      object.updateMatrix();
      posts.setMatrixAt(index, object.matrix);
      object.position.y = 8.5;
      object.updateMatrix();
      signs.setMatrixAt(index, object.matrix);
      for (let k = 0; k < 3; k++) {
        object.position.set(px + .4 * dx, 9.12 - .62 * k, pz + .4 * dz);
        object.updateMatrix();
        lights.setMatrixAt(index * 3 + k, object.matrix);
      }
      index++;
    }
  }
  const active = ['#ff4433', '#ffb53d', '#54ffb2'].map(color => new THREE.Color(color));
  const unlit = new THREE.Color('#282f30');
  const last = [-1, -1];
  return time => {
    for (let axis = 0; axis < 2; axis++) {
      const elapsed = phase(time, axis === 1);
      const color = elapsed < 20 ? 2 : elapsed < 24 ? 1 : 0;
      if (last[axis] === color) continue;
      last[axis] = color;
      for (let i = axis; i < count; i += 2) for (let k = 0; k < 3; k++) lights.setColorAt(i * 3 + k, k === color ? active[k] : unlit);
      lights.instanceColor!.needsUpdate = true;
    }
  };
}

interface Mast { x: number; z: number; height: number; radius: number }

/** Ambient animation only. It never changes the route, timer or simulation. */
export function createMapLife(id: MapId, compact: boolean) {
  const group = new THREE.Group();
  group.name = 'Ambient scenery';
  const updates: Animate[] = [];
  const lighting: Lighting[] = [];
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .87 });
  function model(geometry: THREE.BufferGeometry, name: string) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    group.add(mesh);
    return mesh;
  }
  const poles: Mast[] = [];
  if (id === 'factory' || id === 'harbor') {
    const sites = id === 'harbor' ? [[29, -19], [129, -243], [129, -503], [129, -808]]
      : [[-29, 13], [29, -49], [-29, -278], [29, -669]];
    const cloth = windsock();
    const post = new THREE.CylinderGeometry(.11, .16, 13, 8);
    const metal = new THREE.MeshStandardMaterial({ color: '#545d62', metalness: .32 });
    for (const [x, z] of sites) {
      poles.push({ x, z, height: 13, radius: .16 });
      const mast = new THREE.Mesh(post, metal);
      mast.position.set(x, 8.5, z);
      group.add(mast);
      const sock = model(cloth, 'Wind indicator');
      sock.position.set(x, 14.8, z);
      updates.push((time, _camera, wind) => {
        const strength = Math.min(1, Math.hypot(wind.x, wind.z) / 5);
        const flutter = Math.sin(time * 4 + x) * .085 * strength;
        sock.rotation.set(0, -Math.atan2(wind.z, wind.x) + flutter, -1.3 + 1.28 * Math.sqrt(strength) + flutter, 'YXZ');
      });
    }
  }
  if (id === 'valley') {
    const colors = [['#ed592d', '#a63127'], ['#178f98', '#196383'], ['#efaa32', '#d36b23']];
    [[106, 71, -180], [-185, 118, -430], [296, 148, -670]].forEach(([x, y, z], i) => {
      const mesh = model(balloon(colors[i][0], colors[i][1]), 'Striped balloon');
      updates.push(time => {
        mesh.position.set(x + 16 * Math.sin(time * .04 + i), y + 4 * Math.sin(time * .23 + i), z + 14 * Math.cos(time * .04 + i));
        mesh.rotation.set(.02 * Math.sin(time * .35), time * .036, .025 * Math.cos(time * .48 + i));
      });
    });
    lighting.push(night => { material.emissive.set(night ? '#482109' : 0); });
    updates.push(flock(group, false, lighting, compact));
  } else if (id === 'factory' || id === 'desert') {
    updates.push(mist(group, id, lighting, compact));
  } else if (id === 'harbor') {
    const fleet = ['#de592d', '#16738a', '#e3ab2e'].map(sailboat);
    // Unobstructed moorings between the piers and beyond the cargo berths.
    [[195, -41], [212, -60], [304, -248], [285, -224], [240, -572], [218, -610], [172, -843], [655, -315], [742, -622]].forEach(([x, z], i) => {
      const mesh = model(fleet[i % fleet.length], 'Moored sailboat');
      mesh.scale.setScalar(1.2 + (i % 3) * .24);
      updates.push((time, _camera, wind) => {
        mesh.position.set(x, WATER_LEVEL + .22 * Math.sin(time * 1.6 + i), z);
        mesh.rotation.set(.035 * Math.sin(time * 1.5 + i), .86 + i * .91 + wind.x * .016, .048 * Math.cos(time * 1.35 + i));
      });
    });
    updates.push(flock(group, true, lighting, compact));
  } else if (id === 'downtown') {
    updates.push(traffic(group, material, lighting, compact), intersections(group, poles));
  } else {
    updates.push(mist(group, 'mountains', lighting, compact));
    [[-115, 87, -122], [110, 105, -191], [205, 150, -460]].forEach(([x, y, z], i) => {
      const mesh = model(glider(['#ff6834', '#1a92aa', '#f2b133'][i]), 'Ridge paraglider');
      updates.push(time => {
        const a = time * .11 + i * 2;
        mesh.position.set(x + 43 * Math.cos(a), y + 9 * Math.sin(a * .9), z + 58 * Math.sin(a));
        mesh.rotation.set(.04 * Math.sin(a * 2), -a, .18);
      });
    });
  }
  let disposed = false;
  return {
    group, poles,
    setNight(night: boolean) { for (const change of lighting) change(night); },
    update(time: number, camera: Vec3, wind: Vec3) {
      for (const move of updates) move(time, camera, wind);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.removeFromParent();
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>([material]);
      group.traverse(object => {
        if (object instanceof THREE.InstancedMesh) object.dispose();
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          geometries.add(object.geometry);
          materials.add(object.material);
        }
      });
      for (const geometry of geometries) geometry.dispose();
      for (const paint of materials) {
        if (paint instanceof THREE.PointsMaterial) paint.map?.dispose();
        paint.dispose();
      }
      group.clear();
    },
  };
}
