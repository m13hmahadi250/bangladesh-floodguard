/**
 * Loads local models, textures and materials asynchronously. Reports progress while the scene can already display procedural geometry.
 * Referenced by: App.tsx, GameMenus.tsx, proceduralAssets.ts, sceneManager.ts.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export interface PbrTextureSet {
  map?: THREE.Texture;
  normalMap?: THREE.Texture;
  roughnessMap?: THREE.Texture;
}

export interface LoadedPbrMaterialMaps {
  corrugatedTin: PbrTextureSet;
  bambooWall: PbrTextureSet;
  clayPlaster: PbrTextureSet;
  woodPlanks: PbrTextureSet;
  treeBark: PbrTextureSet;
  concrete: PbrTextureSet;
  waterNormals?: THREE.Texture;
  skyEnvMap?: THREE.Texture;
  sky?: THREE.Texture;
  fernModelTemplate?: THREE.Group;
  shrubModelTemplate?: THREE.Group;
  humanCharacterTemplate?: THREE.Group;
  humanCharacterAnimations?: THREE.AnimationClip[];
}

export interface AssetLoadingProgress {
  loaded: number;
  total: number;
  percent: number;
  currentItem: string;
  ready: boolean;
  failedItems: string[];
}

/**
 * Loads locally bundled CC0/MIT PBR texture sets, 1K HDRI sky environment,
 * water normal map, glTF 3D botanical models (fern_02, shrub_02), and
 * other village surfaces from /public/assets/
 * with real progress reporting and graceful fallback if any file fails.
 */
export async function loadBundledGameAssets(
  renderer: THREE.WebGLRenderer,
  maxAnisotropy: number,
  onProgress?: (progress: AssetLoadingProgress) => void,
): Promise<LoadedPbrMaterialMaps> {
  const result: LoadedPbrMaterialMaps = {
    corrugatedTin: {},
    bambooWall: {},
    clayPlaster: {},
    woodPlanks: {},
    treeBark: {},
    concrete: {},
  };

  const failedItems: string[] = [];
  const totalSteps = 22;
  let loadedSteps = 0;

  const report = (item: string, ready = false) => {
    if (onProgress) {
      onProgress({
        loaded: loadedSteps,
        total: totalSteps,
        percent: Math.min(100, Math.round((loadedSteps / totalSteps) * 100)),
        currentItem: item,
        ready,
        failedItems: [...failedItems],
      });
    }
  };

  const texLoader = new THREE.TextureLoader();

  const loadTex = (
    url: string,
    isColor: boolean,
    repeatX: number,
    repeatY: number,
  ): Promise<THREE.Texture | undefined> => {
    return new Promise((resolve) => {
      texLoader.load(
        url,
        (tex) => {
          tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeatX, repeatY);
          tex.anisotropy = maxAnisotropy;
          loadedSteps++;
          report(url);
          resolve(tex);
        },
        undefined,
        () => {
          failedItems.push(url);
          loadedSteps++;
          report(url);
          resolve(undefined);
        },
      );
    });
  };

  // Load all 1K PBR Texture Maps in parallel
  const [
    waterNorm,
    tinDiff,
    tinNor,
    tinRough,
    bamDiff,
    bamNor,
    bamRough,
    plasDiff,
    plasNor,
    plasRough,
    woodDiff,
    woodNor,
    woodRough,
    barkDiff,
    barkNor,
    barkRough,
    concDiff,
    concNor,
    concRough,
  ] = await Promise.all([
    loadTex('/assets/textures/waternormals.jpg', false, 16, 16),
    loadTex('/assets/textures/corrugated_iron_02_diff_1k.jpg', true, 2.5, 1.5),
    loadTex('/assets/textures/corrugated_iron_02_nor_gl_1k.jpg', false, 2.5, 1.5),
    loadTex('/assets/textures/corrugated_iron_02_rough_1k.jpg', false, 2.5, 1.5),
    loadTex('/assets/textures/bamboo_wall_diff_1k.jpg', true, 2, 1.2),
    loadTex('/assets/textures/bamboo_wall_nor_gl_1k.jpg', false, 2, 1.2),
    loadTex('/assets/textures/bamboo_wall_rough_1k.jpg', false, 2, 1.2),
    loadTex('/assets/textures/clay_plaster_diff_1k.jpg', true, 2, 1.2),
    loadTex('/assets/textures/clay_plaster_nor_gl_1k.jpg', false, 2, 1.2),
    loadTex('/assets/textures/clay_plaster_rough_1k.jpg', false, 2, 1.2),
    loadTex('/assets/textures/wood_planks_diff_1k.jpg', true, 2, 2),
    loadTex('/assets/textures/wood_planks_nor_gl_1k.jpg', false, 2, 2),
    loadTex('/assets/textures/wood_planks_rough_1k.jpg', false, 2, 2),
    loadTex('/assets/textures/bark_brown_02_diff_1k.jpg', true, 1.5, 3),
    loadTex('/assets/textures/bark_brown_02_nor_gl_1k.jpg', false, 1.5, 3),
    loadTex('/assets/textures/bark_brown_02_rough_1k.jpg', false, 1.5, 3),
    loadTex('/assets/textures/concrete_floor_worn_001_diff_1k.jpg', true, 2, 2),
    loadTex('/assets/textures/concrete_floor_worn_001_nor_gl_1k.jpg', false, 2, 2),
    loadTex('/assets/textures/concrete_floor_worn_001_rough_1k.jpg', false, 2, 2),
  ]);

  result.waterNormals = waterNorm;
  result.corrugatedTin = {
    map: tinDiff,
    normalMap: tinNor,
    roughnessMap: tinRough,
  };
  result.bambooWall = {
    map: bamDiff,
    normalMap: bamNor,
    roughnessMap: bamRough,
  };
  result.clayPlaster = {
    map: plasDiff,
    normalMap: plasNor,
    roughnessMap: plasRough,
  };
  result.woodPlanks = {
    map: woodDiff,
    normalMap: woodNor,
    roughnessMap: woodRough,
  };
  result.treeBark = {
    map: barkDiff,
    normalMap: barkNor,
    roughnessMap: barkRough,
  };
  result.concrete = {
    map: concDiff,
    normalMap: concNor,
    roughnessMap: concRough,
  };

  // Load 1K HDRI Sky Environment Map via RGBELoader
  await new Promise<void>((resolve) => {
    const rgbeLoader = new RGBELoader();
    rgbeLoader.load(
      '/assets/environment/kloppenheim_06_puresky_1k.hdr',
      (hdrTex) => {
        try {
          const pmrem = new THREE.PMREMGenerator(renderer);
          pmrem.compileEquirectangularShader();
          result.skyEnvMap = pmrem.fromEquirectangular(hdrTex).texture;
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          result.sky = hdrTex;
          pmrem.dispose();
        } catch {
          failedItems.push('/assets/environment/kloppenheim_06_puresky_1k.hdr');
        }
        loadedSteps++;
        report('kloppenheim_06_puresky_1k.hdr');
        resolve();
      },
      undefined,
      () => {
        failedItems.push('/assets/environment/kloppenheim_06_puresky_1k.hdr');
        loadedSteps++;
        report('kloppenheim_06_puresky_1k.hdr');
        resolve();
      },
    );
  });

  const gltfLoader = new GLTFLoader();

  // Load CC0 glTF 3D Botanical Model 1: fern_02_1k.gltf
  await new Promise<void>((resolve) => {
    gltfLoader.load(
      '/assets/models/fern_02/fern_02_1k.gltf',
      (gltf) => {
        const root = gltf.scene;
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.castShadow = true;
            m.receiveShadow = true;
          }
        });
        result.fernModelTemplate = root;
        loadedSteps++;
        report('fern_02_1k.gltf');
        resolve();
      },
      undefined,
      () => {
        failedItems.push('/assets/models/fern_02/fern_02_1k.gltf');
        loadedSteps++;
        report('fern_02_1k.gltf');
        resolve();
      },
    );
  });

  // Load CC0 glTF 3D Botanical Model 2: shrub_02_1k.gltf
  await new Promise<void>((resolve) => {
    gltfLoader.load(
      '/assets/models/shrub_02/shrub_02_1k.gltf',
      (gltf) => {
        const root = gltf.scene;
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.castShadow = true;
            m.receiveShadow = true;
          }
        });
        result.shrubModelTemplate = root;
        loadedSteps++;
        report('shrub_02_1k.gltf');
        resolve();
      },
      undefined,
      () => {
        failedItems.push('/assets/models/shrub_02/shrub_02_1k.gltf');
        loadedSteps++;
        report('shrub_02_1k.gltf');
        resolve();
      },
    );
  });

  report('Village ready', true);
  return result;
}
