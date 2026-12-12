import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import * as THREE from 'three';
import { MAPS, getMapSpec } from '../src/game/map-catalog.ts';
import { getExplorationLayout } from '../src/game/exploration-layout.ts';
import { createMapLife, streetProgress } from '../src/game/map-life.ts';
import { createRustRuntime } from '../src/game/rust-runtime.ts';
import { createWorldKernel } from '../src/game/world-kernel.ts';

const module = await WebAssembly.compile(await readFile(new URL('../src/game/generated/flight_core.wasm', import.meta.url)));
const wind = { x: 2, y: 0, z: -3 };

for (const map of MAPS) {
  test(`${map.id} animates on the scene clock and releases all scenery exactly once`, () => {
    const scene = new THREE.Scene();
    const life = createMapLife(map.id, true);
    scene.add(life.group);
    const resources = new Map<THREE.EventDispatcher<{ dispose: object }>, number>();
    function track(object: THREE.EventDispatcher<{ dispose: object }>) {
      if (resources.has(object)) return;
      resources.set(object, 0);
      object.addEventListener('dispose', () => resources.set(object, resources.get(object)! + 1));
    }
    const snapshot = (time: number) => {
      life.update(time, map.spawn, wind);
      life.group.updateMatrixWorld();
      const values: number[] = [];
      life.group.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          track(object.material);
          track(object.geometry);
          if (object.material.map) track(object.material.map);
          values.push(...object.matrixWorld.elements);
          if (object instanceof THREE.InstancedMesh) {
            track(object);
            assert.ok(object.count <= object.instanceMatrix.count);
            values.push(...object.instanceMatrix.array.slice(0, object.count * 16));
          } else values.push(...object.geometry.attributes.position.array);
        }
      });
      assert.ok(values.length && values.every(Number.isFinite));
      return values;
    };
    try {
      life.setNight(false);
      const initial = snapshot(0);
      assert.deepEqual(snapshot(0), initial);
      const later = snapshot(2);
      assert.notDeepEqual(later, initial);
      assert.deepEqual(snapshot(2), later, 'pausing must stop motion');
      life.setNight(true);
      snapshot(30);
      const kernel = createWorldKernel(createRustRuntime(module), map.id);
      try {
        kernel.setObstacles(life.poles);
        for (const gate of map.checkpoints) assert.equal(kernel.intersectsObstacle(gate.position), false);
        for (const pole of life.poles) assert.equal(kernel.intersectsObstacle({ x: pole.x, y: 5, z: pole.z }), true);
        for (const item of life.group.children) if (item.name === 'Moored sailboat') {
          assert.equal(kernel.isWater(item.position.x, item.position.z), true);
        }
      } finally { kernel.dispose(); }
    } finally { life.dispose(); life.dispose(); }
    assert.equal(scene.children.length, 0);
    for (const n of resources.values()) assert.equal(n, 1);
  });
}

test('perpendicular traffic waits for the intersection to clear', () => {
  for (let i = 0; i < 480; i++) {
    const x = streetProgress(i / 10, true), z = streetProgress(i / 10, false);
    assert.ok(x === 400 || z === 400);
    assert.ok(x >= 0 && z >= 0 && x <= 400 && z <= 400);
  }
});

test('the sandstone formations share collision volumes and stay clear of every race leg', () => {
  const map = getMapSpec('desert');
  const legs = [map.spawn, ...map.checkpoints.map(gate => gate.position)];
  const kernel = createWorldKernel(createRustRuntime(module), 'desert');
  try {
    const mesas = getExplorationLayout('desert').rocks.filter(rock => rock.mesa);
    assert.equal(mesas.length, 18);
    for (const m of mesas) {
      assert.equal(kernel.intersectsObstacle({ x: m.x, y: m.base + m.height * .75, z: m.z }), true);
      for (let i = 1; i < legs.length; i++) for (let j = 0; j <= 100; j++) {
        const a = legs[i - 1], b = legs[i];
        const dx = Math.abs(a.x + (b.x - a.x) * j / 100 - m.x) - m.width / 2;
        const dz = Math.abs(a.z + (b.z - a.z) * j / 100 - m.z) - m.depth / 2;
        assert.ok(Math.hypot(Math.max(0, dx), Math.max(0, dz)) > 30, `outcrop near leg ${i}`);
      }
    }
  } finally { kernel.dispose(); }
});
