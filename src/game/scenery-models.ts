import * as THREE from 'three';

type Point = [number, number, number];
const tau = Math.PI * 2;

// Bake small painted parts into one vertex-coloured mesh per model. Flat normals
// keep the folds of cloth and facets of the stone legible in side lighting.
class Model {
  private vertices: number[] = [];
  private colors: number[] = [];
  private color = new THREE.Color();

  triangle(a: Point, b: Point, c: Point, paint: string) {
    this.vertices.push(...a, ...b, ...c);
    const { r, g, b: blue } = this.color.set(paint);
    for (let i = 0; i < 3; i++) this.colors.push(r, g, blue);
  }
  panel(a: Point, b: Point, c: Point, d: Point, paint: string) {
    this.triangle(a, b, c, paint);
    this.triangle(a, c, d, paint);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, paint: string) {
    const corner = (i: number): Point => [x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2];
    for (const [a, b, c, e] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5], [2, 6, 7, 3], [0, 1, 5, 4]]) {
      this.panel(corner(a), corner(b), corner(c), corner(e), paint);
    }
  }
  geometry() {
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3));
    result.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    result.computeVertexNormals();
    return result;
  }
}

export function balloon(fabric: string, stripe: string) {
  const model = new Model();
  const profile = [[-12, 1.7], [-10, 3.1], [-6.4, 6.8], [-3, 9], [0, 10], [3, 9.8], [6, 8.5], [8.5, 6.1], [10, 3.8], [10.6, 0]];
  const point = (i: number, row: number): Point => {
    const angle = i * tau / 48;
    const [y, radius] = profile[row], r = radius * (i % 3 ? 1 : 0.974);
    return [r * Math.cos(angle), y, r * Math.sin(angle)];
  };
  for (let i = 0; i < 48; i++) for (let j = 0; j < profile.length - 1; j++) {
    const gore = Math.floor(i / 3);
    const paint = j === 0 ? stripe : j === 8 ? fabric : (j === 4 || (gore + (j === 3 || j === 5 ? 1 : 0)) % 4 === 0)
      ? '#ffebbf' : gore % 2 ? fabric : stripe;
    model.panel(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), paint);
  }
  model.box(0, -15.4, 0, 2.7, 1.7, 2.2, '#9a572a');
  model.box(0, -14.6, 0, 2.9, 0.28, 2.4, '#4b392c');
  for (const x of [-1, 1]) for (const z of [-1, 1]) model.box(1.15 * x, -13.2, z, 0.09, 3, 0.09, '#433e36');
  model.box(0, -12.4, 0, 1.3, 1, 1.3, '#ff9c30');
  return model.geometry();
}

export function sailboat(paint: string) {
  const model = new Model();
  const steel = '#374959';
  // The hull narrows below the waterline and comes to a point at the bow.
  const sections = [[-6, 0.07], [-3, 1.5], [1, 1.95], [4.5, 1.55]];
  for (const side of [-1, 1]) for (let i = 1; i < sections.length; i++) {
    const [a, w] = sections[i - 1], [b, v] = sections[i];
    model.panel([side * w, 1.4, a], [side * v, 1.4, b], [side * v * .58, -.7, b], [side * w * .58, -.7, a], steel);
    model.panel([side * w, 1.4, a], [side * v, 1.4, b], [0, 1.4, b], [0, 1.4, a], '#f2ecde');
    model.panel([side * w, 1.42, a], [side * v, 1.42, b], [side * v * .92, 1, b], [side * w * .92, 1, a], paint);
  }
  model.box(0, .53, 4.48, 2.85, 1.7, .1, steel);
  model.box(0, 1.8, 1, 2.5, .85, 3.8, '#ece4d1');
  model.box(0, 2, 1, 2.56, .3, 3.4, steel);
  model.box(0, 8, -.9, .13, 14, .13, steel);
  for (const side of [-1, 1]) {
    const sail = (i: number, j: number): Point => {
      const t = j / 10, u = i / 5;
      return [(Math.sin(u * Math.PI) * .75 + u * .6) * (1 - t), 2.5 + t * (side > 0 ? 12 : 10), -.9 + side * (.15 + u * (1 - t) * 4.6)];
    };
    for (let j = 0; j < 10; j++) for (let i = 0; i < 5; i++) {
      model.panel(sail(i, j), sail(i + 1, j), sail(i + 1, j + 1), sail(i, j + 1), j === 2 || j >= 7 || i === 4 ? paint : '#fff4d7');
    }
  }
  return model.geometry();
}

export function cityCar(paint: string, taxi: boolean) {
  const m = new Model();
  m.box(0, .59, 0, 1.92, .78, 4.5, paint);
  m.box(0, 1.23, .12, 1.68, .6, 2.53, '#273d47');
  m.box(0, 1.56, .1, 1.72, .13, 2.25, paint);
  if (taxi) m.box(0, 1.74, .1, .95, .25, .38, '#fff3c4');
  for (const side of [-1, 1]) {
    m.box(side * .85, 1.2, .1, .06, .64, .12, paint);
    for (const z of [-1.46, 1.46]) m.box(side * .89, .32, z, .27, .62, .71, '#22272b');
    m.box(side * .65, .76, -2.27, .48, .23, .07, '#fff9cf');
    m.box(side * .65, .76, 2.27, .51, .23, .07, '#ed3521');
  }
  return m.geometry();
}

export function glider(paint: string) {
  const m = new Model();
  const point = (i: number, t: number): Point => {
    const a = (i / 20 - .5) * 2.45;
    return [Math.sin(a) * 7, Math.cos(a) * 7 + Math.sin(t * Math.PI) * .62 + (i % 2) * .08, t * 3.7 + 2 * a * a - 2];
  };
  for (let i = 0; i < 20; i++) for (let k = 0; k < 4; k++) {
    m.panel(point(i, k / 4), point(i + 1, k / 4), point(i + 1, (k + 1) / 4), point(i, (k + 1) / 4),
      k === 0 || i === 3 || i === 16 ? '#ffedbb' : k === 3 ? '#224059' : paint);
    if (k === 0 && i % 3 === 1) {
      const [x, y, z] = point(i, .45);
      m.triangle([x, y, z], [x + .055, y, z], [0, -.8, .5], '#3c464a');
    }
  }
  m.box(0, -1, .5, .75, 1.38, .85, '#253944');
  m.box(0, -.2, .55, .45, .45, .45, '#ffda65');
  return m.geometry();
}

// Unit mesa, scaled by the same dimensions used for the map and contact volume.
export function sandstoneMesa(variant: number) {
  const model = new Model();
  const layers = [
    [[0, .5], [.22, .42], [.29, .35], [.37, .38], [.4, .34], [.62, .33], [.72, .28], [.87, .29], [.89, .3], [.97, .29], [1, .25]],
    [[0, .5], [.28, .37], [.32, .33], [.48, .28], [.56, .25], [.62, .24], [.69, .24], [.78, .2], [.8, .18], [.94, .17], [1, .08]],
    [[0, .5], [.1, .46], [.19, .45], [.37, .39], [.42, .37], [.5, .36], [.61, .32], [.68, .34], [.71, .32], [.96, .32], [1, .27]],
  ][variant];
  const colors = ['#c1895e', '#b5704d', '#c78760', '#a36342', '#ae6045', '#bd7650', '#a35e47', '#8e543d', '#bb7050', '#d48d62'];
  const section = (i: number, j: number): Point => {
    const a = tau * i / 32, [h, r] = layers[j];
    const ridge = .10 * Math.sin(a * 5 + variant) + .065 * Math.cos(a * 13) + .04 * Math.sin(a * 9 + h * 6);
    const radial = r * (.79 + ridge);
    const ledge = .96 - .04 * Math.cos(a * 4) - variant * .05 * (1 + Math.sin(a));
    const face = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), .58);
    return [face(Math.cos(a)) * radial - .04 * h, h * ledge, face(Math.sin(a)) * radial];
  };
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < colors.length; j++) model.panel(section(i, j), section(i, j + 1), section(i + 1, j + 1), section(i + 1, j), colors[j]);
    model.triangle(section(i, 10), [0, 1 - variant * .04, 0], section(i + 1, 10), '#c78559');
  }
  return model.geometry();
}

export function windsock() {
  const model = new Model();
  const section = (row: number, side: number): Point => {
    const r = .72 - row * .075, a = tau * side / 14;
    return [row * .92, Math.cos(a) * r - row * row * .018, Math.sin(a) * r];
  };
  for (let row = 0; row < 7; row++) for (let side = 0; side < 14; side++) {
    model.panel(section(row, side), section(row + 1, side), section(row + 1, side + 1), section(row, side + 1),
      row % 2 ? '#fff2dc' : '#ff4810');
  }
  return model.geometry();
}
