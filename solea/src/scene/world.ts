/* Soléa world: renderer, camera, sun and sky over one Phoenix day, image-based light from a Poly Haven sky,
   soft sun shadows, ground-contact AO (GTAO) and multisampling.

   const w = await mountSolea({ canvas, assets, quality })
     w.setTime(t)      0 sunrise · .5 noon · 1 sunset · 1.15+ night
     w.setPanels(n)    how many modules sit on the roofs (others drop in/out)
     w.render()        draws a frame (the page's loop calls it) */
import {
  WebGLRenderer, Scene, PerspectiveCamera, DirectionalLight, HemisphereLight, Mesh, BufferGeometry, Float32BufferAttribute,
  ShaderMaterial, Vector2, Vector3, Color, PMREMGenerator, AgXToneMapping, NeutralToneMapping, ACESFilmicToneMapping, PCFShadowMap,
  LoadingManager, WebGLRenderTarget, HalfFloatType, MathUtils, Texture, EquirectangularReflectionMapping, PointLight, MeshBasicMaterial
} from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildHouse } from './house';
import { panelArray, panelMaterials } from './panels';
import { loadProps } from './props';

const hex = (h: string) => new Color(h);
const ss = (a: number, b: number, x: number) => { const t = MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export type Quality = 'high' | 'mid' | 'low';
export type World = Awaited<ReturnType<typeof mountSolea>>;

export async function mountSolea(o: { canvas: HTMLCanvasElement; assets: string; quality?: Quality; dpr?: number; props?: boolean }) {
  const q: Quality = o.quality || 'high';
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(o.dpr ?? Math.min(devicePixelRatio || 1, q === 'high' ? 2 : 1.5));
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = .82;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 1, 400);
  const manager = new LoadingManager();

  /* ---------- sky: gradient + sun disc + stars, coloured by the hour ---------- */
  const skyU = {
    uTop: { value: hex('#2f6fc0') }, uMid: { value: hex('#7fb3e3') }, uBot: { value: hex('#f3dcc0') },
    uSun: { value: new Vector2(.7, .8) }, uSunCol: { value: hex('#fff3d6') }, uSunAmt: { value: 1 }, uNight: { value: 0 },
    uAspect: { value: 1 }, uTime: { value: 0 }
  };
  const triGeo = new BufferGeometry(); triGeo.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const sky = new Mesh(triGeo, new ShaderMaterial({
    uniforms: skyU, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 vUv;uniform vec3 uTop,uMid,uBot,uSunCol;uniform vec2 uSun;uniform float uSunAmt,uNight,uAspect,uTime;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec3 c=mix(uBot,uMid,smoothstep(.0,.45,vUv.y));c=mix(c,uTop,smoothstep(.4,1.,vUv.y));
        vec2 d=(vUv-uSun)*vec2(uAspect,1.);float r=length(d);
        c+=uSunCol*(smoothstep(.028,.022,r)*1.6+exp(-r*r*60.)*.45+exp(-r*4.)*.18)*uSunAmt;
        vec2 g=floor(vUv*vec2(uAspect,1.)*420.);float s=h(g);
        c+=step(.9975,s)*uNight*smoothstep(.25,.8,vUv.y)*(.6+.4*sin(uTime*1.3+s*90.));
        c+=(h(vUv*977.+uTime)-.5)/255.;gl_FragColor=vec4(c,1.);}`
  }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  /* ---------- light ---------- */
  const sun = new DirectionalLight('#fff4e0', 3.2);
  sun.castShadow = true;
  const sm = q === 'high' ? 4096 : q === 'mid' ? 2048 : 1024;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 });
  sun.shadow.bias = -.00025; sun.shadow.normalBias = .025; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const hemi = new HemisphereLight('#bcd6f0', '#c9a27a', .35); scene.add(hemi);
  const porch = new PointLight('#ffb878', 0, 9, 2); porch.position.set(-2, 2.4, 3.6); scene.add(porch);

  const pm = new PMREMGenerator(renderer);
  const envs: Record<string, Texture> = {};
  const hdr = new HDRLoader(manager);
  await Promise.all([['day', 'qwantani_noon_puresky'], ['dusk', 'qwantani_dusk_2_puresky'], ['night', 'qwantani_night_puresky']].map(([k, f]) =>
    hdr.loadAsync(`${o.assets}/hdri/${f}.hdr`).then(t => { t.mapping = EquirectangularReflectionMapping; envs[k] = pm.fromEquirectangular(t).texture; t.dispose(); })));
  scene.environment = envs.day;

  /* ---------- the build ---------- */
  const house = buildHouse(o.assets);
  scene.add(house.root);
  const mats = panelMaterials();
  const arr = panelArray(house.slots, mats);
  house.root.add(arr.group);
  if (o.props !== false) loadProps(o.assets, manager).then(g => { house.root.add(g); });

  /* ---------- post: MSAA target → GTAO (contact shadows) → tone map ---------- */
  const rt = new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: q === 'low' ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  let ao: GTAOPass | null = null;
  if (q !== 'low') {
    ao = new GTAOPass(scene, camera, 2, 2);
    ao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: q === 'high' ? 16 : 10 });
    ao.blendIntensity = .9;
    composer.addPass(ao);
  }
  composer.addPass(new OutputPass());

  /* ---------- camera rig: a slow orbit around the target ---------- */
  const rig = { target: new Vector3(-.4, 2.4, .9), yaw: .6, pitch: .3, dist: 36, fov: 24 };
  function place() {
    camera.fov = rig.fov;
    const d = new Vector3(Math.sin(rig.yaw) * Math.cos(rig.pitch), Math.sin(rig.pitch), Math.cos(rig.yaw) * Math.cos(rig.pitch));
    camera.position.copy(rig.target).addScaledVector(d, rig.dist); camera.lookAt(rig.target); camera.updateProjectionMatrix();
  }

  function size() {
    const w = o.canvas.clientWidth || innerWidth, h = o.canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h; skyU.uAspect.value = w / h;
    place();
  }

  /* ---------- time of day ---------- */
  const P = {
    noon: [hex('#2a63b0'), hex('#8dbbe3'), hex('#f6e2c6')],
    gold: [hex('#2c3f7a'), hex('#d08a6a'), hex('#ffc47d')],
    night: [hex('#04081a'), hex('#0c1434'), hex('#22274d')]
  };
  let tNow = .5;
  function setTime(t: number) {
    tNow = t;
    const day = MathUtils.clamp(t, 0, 1), night = ss(1.0, 1.15, t) + ss(0, -.15, t);
    const a = Math.PI * day;
    const dir = new Vector3(Math.cos(a), Math.sin(a) * .9 + .06, Math.sin(a) * .45 + .3).normalize();
    sun.position.copy(dir).multiplyScalar(45); sun.target.position.set(0, 0, 0);
    const low = 1 - ss(.12, .4, Math.sin(a));
    sun.color.copy(hex('#fff4e0')).lerp(hex('#ff9a4d'), low);
    sun.intensity = MathUtils.lerp(5.2, 2.6, low) * (1 - night);
    hemi.intensity = MathUtils.lerp(.18, .12, low) * (1 - night) + night * .08;
    hemi.color.copy(hex('#bcd6f0')).lerp(hex('#ffc9a0'), low).lerp(hex('#2a3566'), night);
    scene.environment = night > .5 ? envs.night : low > .5 ? envs.dusk : envs.day;
    scene.environmentIntensity = MathUtils.lerp(.55, .45, low) * (1 - night * .7);
    for (let i = 0; i < 3; i++) {
      const u = [skyU.uTop, skyU.uMid, skyU.uBot][i].value;
      u.copy(P.noon[i]).lerp(P.gold[i], low).lerp(P.night[i], night);
    }
    // sun on screen: project its direction
    const sp = camera.position.clone().addScaledVector(dir, 120).project(camera);
    skyU.uSun.value.set(sp.x * .5 + .5, sp.y * .5 + .5); skyU.uSunAmt.value = (1 - night) * (sp.z < 1 ? 1 : 0);
    skyU.uSunCol.value.copy(hex('#fff3d6')).lerp(hex('#ffb070'), low);
    skyU.uNight.value = night;
    const lit = ss(.75, 1.1, t) + ss(.2, -.1, t);
    house.glow.forEach(m => { m.emissiveIntensity = lit * (m.name === 'lamp' ? 3 : 1.6); });
    const pool = (house.glow as unknown as { pool?: MeshBasicMaterial }).pool; if (pool) pool.opacity = lit * .55;
    porch.intensity = lit * 8;
    renderer.toneMappingExposure = MathUtils.lerp(.82, .95, low) + night * .3;
  }

  function setPanels(n: number) {
    arr.show.forEach((_, i) => { arr.show[i] = i < n ? 1 : 0; }); arr.write();
  }

  let clock = 0;
  function render(dt = 1 / 60) {
    clock += dt; skyU.uTime.value = clock;
    if (house.water.normalMap) house.water.normalMap.offset.set(clock * .012, clock * .007);
    composer.render(dt);
  }

  size(); setTime(.5);
  await new Promise<void>(res => { manager.onLoad = () => res(); setTimeout(res, 15000); });
  return { renderer, scene, camera, rig, place, size, setTime, setPanels, render, house, panels: arr, ao, get time() { return tNow; } };
}
