import * as THREE from 'three';
import { abortableResource, createAssetCache } from './asset-cache.ts';

export type PanoramaResolution = 3548 | 7096;
export type WorldAsset = 'alpine-panorama-hd.webp' | 'alpine-panorama-mobile.webp'
  | 'pine-tree.webp' | 'grass-texture.webp' | 'weathered-rock.webp' | 'alpine-rock-v2.webp' | 'alpine-snow.webp';

export function worldAssetNames(resolution: PanoramaResolution): WorldAsset[] {
  return [resolution === 7096 ? 'alpine-panorama-hd.webp' : 'alpine-panorama-mobile.webp',
    'pine-tree.webp', 'grass-texture.webp', 'weathered-rock.webp', 'alpine-rock-v2.webp', 'alpine-snow.webp'];
}

const images = createAssetCache<string, HTMLImageElement>(asset => new Promise((resolve, reject) => {
  const image = new Image();
  image.decoding = 'async';
  image.onload = () => {
    image.onload = image.onerror = null;
    // This is the exact decoded Image later assigned to Texture.image, avoiding a second decoder.
    void image.decode().then(() => resolve(image), () => reject(new Error(`地图纹理加载失败：${asset}`)));
  };
  image.onerror = () => {
    image.onload = image.onerror = null;
    reject(new Error(`地图纹理加载失败：${asset}`));
  };
  image.src = `${import.meta.env.BASE_URL}assets/${asset}`;
}));

export function preloadWorldAssets(resolution: PanoramaResolution, compact = false, maxAnisotropy = 8) {
  const abort = new AbortController();
  const selected = new Set<string>();
  const resources = new Map(worldAssetNames(resolution).map(asset => {
    const variant = compact && !asset.startsWith('alpine-panorama-') ? 'mobile/' + asset : asset;
    selected.add(variant);
    const resource = abortableResource(images.load(variant), abort.signal);
    void resource.catch(() => {});
    return [asset, resource] as const;
  }));
  images.retain(selected);
  const ready = Promise.all(resources.values()).then(() => {});
  void ready.catch(() => {});
  // The maps belong to one renderer. Share their actual GPU texture as well
  // as the decoded image, with a single owner for upload and disposal.
  const textures = new Map<WorldAsset, { texture: THREE.Texture; ready: Promise<void> }>();
  return {
    ready,
    texture(asset: WorldAsset) {
      const existing = textures.get(asset);
      if (existing) return existing;
      const image = resources.get(asset);
      if (!image) throw new Error(`Unselected world texture: ${asset}`);
      const texture = new THREE.Texture();
      texture.colorSpace = THREE.SRGBColorSpace;
      const panorama = asset.startsWith('alpine-panorama-');
      if (asset !== 'pine-tree.webp') {
        texture.wrapS = THREE.RepeatWrapping;
        if (!panorama) texture.wrapT = THREE.RepeatWrapping;
      }
      const limit = panorama || asset === 'grass-texture.webp' || asset === 'weathered-rock.webp' ? 8 : 4;
      texture.anisotropy = Math.max(1, Math.min(limit, maxAnisotropy));
      const loaded = image.then(decoded => {
        if (abort.signal.aborted) return;
        texture.image = decoded;
        texture.needsUpdate = true;
      });
      void loaded.catch(() => {});
      const entry = { texture, ready: loaded };
      textures.set(asset, entry);
      return entry;
    },
    dispose() {
      abort.abort();
      for (const entry of textures.values()) entry.texture.dispose();
      textures.clear();
    },
  };
}

export type WorldAssets = ReturnType<typeof preloadWorldAssets>;
