/* =========================================================
   v1.8 · 画质极致（一）：后处理管线 + 天空/高度雾 + 画质三档
   ---------------------------------------------------------
   ① 后处理管线（本文件主体）：
      场景 → HDR RenderTarget（MSAA 4× / 2×，无浮点扩展时退回 8bit）
        → 亮部提取（半分辨率）
        → 可分离高斯模糊（标准 1 轮 / 极致 2 轮更宽光晕）
        → 合成 pass：移轴远景柔化 + Bloom + ACESFilmic 色调映射 + sRGB 输出
          + 调色（对比 / 饱和 / 分离色调）+ 暗角 + 宣纸颗粒 + 防色带抖色
      注意：three r160 的 toneMapping 只作用于「直接渲到屏幕」；
      渲进 RenderTarget 是线性未调色 → 合成 pass 自己抄一份 three 的
      ACESFilmicToneMapping + sRGBTransferOETF（曝光读 renderer.toneMappingExposure）。
   ② 天空升级：三色渐变 + 地平线亮带 + 太阳圆盘/光晕 + 两层 FBM 流云 + 星点闪烁
   ③ 高度雾：patch three 的 fog chunk，贴地薄雾（不改 scene.fog.color / density 数值）
   ④ 画质三档：极致 ultra / 标准 std / 省电 low（= v1.7 直出）
      默认 auto：真实显卡 → ultra；软件渲染（SwiftShader / llvmpipe）→ low（旧回归不受影响）
      URL：?nopost=1 强制直出；?post=ultra|std|low 指定档位
      持久化：localStorage['hz_shanhe_quality_v18']
      接口：__game.post.{state,setQuality,setParam,autoFor,sky,open}
   ========================================================= */

const V18 = {
  version: 'v1.8',
  quality: 'auto',      // auto | ultra | std | low
  level: 'low',         // 当前生效档
  autoReason: 'init',
  gpu: '',
  soft: false,
  forcedOff: false,
  urlLevel: '',
  hasHalfFloat: false,
  rtType: 0,
  enabled: false,
  err: '',
  autoCap: '',
  autoFrames: 0,
  autoSlow: 0,
  caps: { msaa: 0, maxPixelRatio: 1.5, shadowEvery: 4, bloom: false, tilt: false, grain: false, grade: false },
  params: {
    bloom: 0.55,      // Bloom 叠加强度（显示空间）
    bloomThresh: 0.88,// 亮部阈值（ACES+sRGB 之后的显示空间亮度 0..1；夜里自动降 0.16）
    bloomKnee: 0.16,  // 阈值软过渡
    exposure: 1.0,    // 曝光倍率（乘在 renderer.toneMappingExposure 上）
    tilt: 0.55,       // 移轴远景柔化强度 0..1（只作用于画面最上沿 20%）
    grain: 0.042,     // 宣纸颗粒
    sat: 1.12,        // 饱和
    contrast: 1.09,   // 对比
    tone: 1.0,        // 分离色调强度
    vignette: 1.0     // 暗角强度
  },
  stats: { frames: 0 }
};

const V18_LEVELS = {
  ultra: { msaa: 4, maxPixelRatio: 2.0, shadowEvery: 1, bloom: true, tilt: true, grain: true, grade: true, label: '极致' },
  std:   { msaa: 2, maxPixelRatio: 1.5, shadowEvery: 2, bloom: true, tilt: false, grain: true, grade: true, label: '标准' },
  low:   { msaa: 0, maxPixelRatio: 1.5, shadowEvery: 4, bloom: false, tilt: false, grain: false, grade: false, label: '省电' }
};
const V18_QKEY = 'hz_shanhe_quality_v18';
const V18_ORDER = ['low', 'std', 'ultra'];

/* ---------------- 0. 显卡检测 / 画质档解析 ---------------- */
function v18GPUString(){
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) return String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return String(gl.getParameter(gl.RENDERER) || '');
  } catch (e) { return ''; }
}
function v18IsSoftGPU(str){
  return /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|swangle/i.test(str || '');
}
function v18AutoFor(gpuStr){ return v18IsSoftGPU(gpuStr) ? 'low' : 'ultra'; }
function v18Rank(lv){ return lv === 'ultra' ? 3 : (lv === 'std' ? 2 : 1); }

(function v18ReadEnv(){
  try {
    const se = String(location.search || '');
    if (/(?:^|[?&])nopost=1(?:&|$)/.test(se)) V18.forcedOff = true;
    const m = /(?:^|[?&])post=(ultra|std|low)(?:&|$)/.exec(se);
    if (m) V18.urlLevel = m[1];
  } catch (e) {}
  V18.gpu = v18GPUString();
  V18.soft = v18IsSoftGPU(V18.gpu);
  try {
    V18.hasHalfFloat = !!(renderer.capabilities.isWebGL2 && (
      renderer.extensions.has('EXT_color_buffer_float') ||
      renderer.extensions.has('EXT_color_buffer_half_float') ||
      renderer.extensions.has('WEBGL_color_buffer_float')
    ));
  } catch (e) { V18.hasHalfFloat = false; }
  V18.rtType = V18.hasHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
})();

function v18LoadQuality(){
  try {
    const s = localStorage.getItem(V18_QKEY);
    if (s && V18_LEVELS[s]) return s;
  } catch (e) {}
  return 'auto';
}
function v18SaveQuality(q){
  try {
    if (q === 'auto') localStorage.removeItem(V18_QKEY);
    else localStorage.setItem(V18_QKEY, q);
  } catch (e) {}
}
function v18Resolve(q){
  if (V18.forcedOff) return { level: 'low', reason: 'url:nopost' };
  if (V18.urlLevel) return { level: V18.urlLevel, reason: 'url:post' };
  if (q && q !== 'auto' && V18_LEVELS[q]) return { level: q, reason: 'user' };
  let base = v18AutoFor(V18.gpu);
  let reason = V18.soft ? 'auto:soft' : 'auto:gpu';
  if (V18.autoCap && v18Rank(V18.autoCap) < v18Rank(base)){ base = V18.autoCap; reason += ':fps-drop'; }
  return { level: base, reason: reason };
}

/* ---------------- 1. RenderTarget 管理 ---------------- */
let v18RTs = null;
function v18DisposeRT(){
  if (!v18RTs) return;
  try {
    ['scene', 'bA', 'bB'].forEach(function(k){ if (v18RTs[k] && v18RTs[k].dispose) v18RTs[k].dispose(); });
  } catch (e) {}
  v18RTs = null;
}
function v18EnsureRT(){
  const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
  const w = Math.max(8, Math.floor(sz.x)), h = Math.max(8, Math.floor(sz.y));
  const msaa = V18.caps.msaa;
  const type = V18.rtType;
  if (v18RTs && v18RTs.w === w && v18RTs.h === h && v18RTs.msaa === msaa && v18RTs.type === type) return v18RTs;
  v18DisposeRT();
  const bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1);
  const rts = { w: w, h: h, msaa: msaa, type: type };
  rts.scene = new THREE.WebGLRenderTarget(w, h, {
    type: type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: true, stencilBuffer: false, samples: msaa
  });
  rts.bA = new THREE.WebGLRenderTarget(bw, bh, {
    type: type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: false, stencilBuffer: false
  });
  rts.bB = new THREE.WebGLRenderTarget(bw, bh, {
    type: type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: false, stencilBuffer: false
  });
  v18RTs = rts;
  return rts;
}

/* ---------------- 2. 全屏 quad 与各 pass 材质 ---------------- */
const v18QuadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const v18QuadGeo = new THREE.PlaneGeometry(2, 2);
const v18QuadScene = new THREE.Scene();
const v18QuadMesh = new THREE.Mesh(v18QuadGeo, null);
v18QuadMesh.frustumCulled = false;
v18QuadScene.add(v18QuadMesh);

const V18_VS = 'varying vec2 vUv;\nvoid main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// 亮部提取：先做一遍与合成相同的 ACES + sRGB（显示空间），再按亮度软阈值取亮部。
// 这样阈值是「看起来多亮」而不是线性辐射值（日照 3.55 的线性能量下，按线性取值会整屏过阈发灰）
const v18BrightMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tDiffuse: { value: null }, uThresh: { value: 0.88 }, uKnee: { value: 0.16 }, uExposure: { value: 1.0 } },
  vertexShader: V18_VS,
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform float uThresh; uniform float uKnee; uniform float uExposure; varying vec2 vUv;',
    'vec3 v18bRRT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }',
    'vec3 v18bACES(vec3 color){',
    '  const mat3 MI = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));',
    '  const mat3 MO = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));',
    '  color *= uExposure / 0.6;',
    '  color = MI * color; color = v18bRRT(color); color = MO * color;',
    '  return clamp(color, 0.0, 1.0);',
    '}',
    'vec3 v18bSRGB(vec3 c){ return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }',
    'void main(){',
    '  vec3 c = texture2D(tDiffuse, vUv).rgb;',
    '  c = v18bSRGB(v18bACES(c));',
    '  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));',
    '  float k = smoothstep(uThresh, uThresh + uKnee, l);',
    '  gl_FragColor = vec4(c * k, 1.0);',
    '}'
  ].join('\n')
});

const v18BlurMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2() } },
  vertexShader: V18_VS,
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform vec2 uDir; varying vec2 vUv;',
    'void main(){',
    '  vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227027;',
    '  c += texture2D(tDiffuse, vUv + uDir * 1.384615).rgb * 0.316216;',
    '  c += texture2D(tDiffuse, vUv - uDir * 1.384615).rgb * 0.316216;',
    '  c += texture2D(tDiffuse, vUv + uDir * 3.230769).rgb * 0.070270;',
    '  c += texture2D(tDiffuse, vUv - uDir * 3.230769).rgb * 0.070270;',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n')
});

const v18CompMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    tScene: { value: null }, tBloom: { value: null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uExposure: { value: 1.0 },
    uBloom: { value: 0.6 },
    uTilt: { value: 0.5 },
    uGrain: { value: 0.04 },
    uVig: { value: 1.0 },
    uGrade: { value: 1.0 },
    uSat: { value: 1.05 },
    uContrast: { value: 1.05 },
    uTone: { value: 1.0 }
  },
  vertexShader: V18_VS,
  fragmentShader: [
    'uniform sampler2D tScene; uniform sampler2D tBloom;',
    'uniform vec2 uRes; uniform float uTime;',
    'uniform float uExposure; uniform float uBloom; uniform float uTilt; uniform float uGrain;',
    'uniform float uVig; uniform float uGrade; uniform float uSat; uniform float uContrast; uniform float uTone;',
    'varying vec2 vUv;',
    '',
    'float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
    '',
    'vec3 v18RRT(vec3 v){',
    '  vec3 a = v * (v + 0.0245786) - 0.000090537;',
    '  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;',
    '  return a / b;',
    '}',
    'vec3 v18ACES(vec3 color){',
    '  const mat3 ACESInputMat = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));',
    '  const mat3 ACESOutputMat = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));',
    '  color *= uExposure / 0.6;',
    '  color = ACESInputMat * color;',
    '  color = v18RRT(color);',
    '  color = ACESOutputMat * color;',
    '  return clamp(color, 0.0, 1.0);',
    '}',
    'vec3 v18SRGB(vec3 c){',
    '  return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));',
    '}',
    '',
    'void main(){',
    '  vec2 uv = vUv;',
    '  vec3 col = texture2D(tScene, uv).rgb;',
    '',
    '  // 移轴式远景柔化：只柔屏幕上沿一带（远山/云/天），越靠顶越明显',
    '  if (uTilt > 0.001){',
    '    float band = smoothstep(0.80, 1.0, uv.y);',
    '    vec2 px = 1.0 / uRes;',
    '    vec3 bl = texture2D(tScene, uv + px * vec2( 3.2,  1.8)).rgb;',
    '    bl += texture2D(tScene, uv + px * vec2(-2.8,  2.2)).rgb;',
    '    bl += texture2D(tScene, uv + px * vec2( 2.0, -2.6)).rgb;',
    '    bl += texture2D(tScene, uv + px * vec2(-2.4, -1.4)).rgb;',
    '    bl *= 0.25;',
    '    col = mix(col, bl, clamp(band * uTilt, 0.0, 0.85));',
    '  }',
    '',
    '  // 色调映射 + sRGB（与 three 直接渲屏时同一份公式）',
    '  col = v18ACES(col);',
    '  col = v18SRGB(col);',
    '',
    '  // Bloom 辉光叠加（亮部提取时已做同一套 ACES，所以这里在显示空间直接加）',
    '  col += texture2D(tBloom, uv).rgb * uBloom;',
    '',
    '  // 调色（显示空间）：对比 / 饱和 / 分离色调（暗部沉青墨、亮部带暖）',
    '  if (uGrade > 0.001){',
    '    float luma = dot(col, vec3(0.299, 0.587, 0.114));',
    '    col = mix(vec3(luma), col, uSat);',
    '    col = (col - 0.5) * uContrast + 0.5;',
    '    vec3 tone = vec3(-0.012, 0.005, 0.026) * (1.0 - luma) + vec3(0.034, 0.014, -0.022) * luma;',
    '    col += tone * uTone;',
    '    col = clamp(col, 0.0, 1.0);',
    '  }',
    '',
    '  // 暗角（椭圆，四角轻压）',
    '  vec2 q = (uv - 0.5) * vec2(1.0, 0.82);',
    '  float vd = length(q) * 1.42;',
    '  float vg = 1.0 - smoothstep(0.46, 0.92, vd) * 0.34;',
    '  col *= mix(1.0, vg, uVig);',
    '',
    '  // 宣纸颗粒（细、随时间轻闪，不加在极暗处免脏）',
    '  if (uGrain > 0.0001){',
    '    float n = hash12(floor(uv * uRes * 0.8) + floor(uTime * 6.0) * 0.37);',
    '    float w = smoothstep(0.02, 0.25, dot(col, vec3(0.333)));',
    '    col += (n - 0.5) * uGrain * (0.35 + 0.65 * w);',
    '  }',
    '',
    '  // 防色带抖色',
    '  col += (hash12(uv * uRes + 13.7) - 0.5) * (1.0 / 255.0);',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n')
});

function v18Pass(mat, target){
  v18QuadMesh.material = mat;
  renderer.setRenderTarget(target || null);
  _v16RenderRaw(v18QuadScene, v18QuadCam);
}

/* ---------------- 3. 天空升级（三色渐变 + 太阳圆盘/光晕 + 流云 + 星闪） ---------------- */
const v18White = new THREE.Color(1, 1, 1);
const v18SunV = new THREE.Vector3();
const v18HorizonC = new THREE.Color(0x9fc4d2);
let v18Time = 0;
let v18Day01 = 1;   // 0 夜 → 1 午（供 Bloom 阈值等用）

const V18_SKY_FS = [
  'uniform vec3 topColor;',
  'uniform vec3 bottomColor;',
  'uniform vec3 horizonColor;',
  'uniform vec3 uSunDir;',
  'uniform vec3 uSunColor;',
  'uniform float uSunI;',
  'uniform float uTime;',
  'uniform float uCloud;',
  'uniform float uStarI;',
  'varying vec3 vWorldPosition;',
  '',
  'float hash21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }',
  'float vnoise(vec2 p){',
  '  vec2 i = floor(p), f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));',
  '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
  '}',
  'float vfbm(vec2 p){',
  '  float v = 0.0, a = 0.5;',
  '  for (int i = 0; i < 4; i++){ v += a * vnoise(p); p = p * 2.03 + vec2(11.3, 7.7); a *= 0.5; }',
  '  return v;',
  '}',
  '',
  'void main(){',
  '  vec3 d = normalize(vWorldPosition);',
  '  float h = d.y;',
  '  float t = clamp(h, 0.0, 1.0);',
  '',
  '  // 三色渐变：地平线(bottom) → 中段(mid) → 天顶(top)',
  '  vec3 mid = mix(bottomColor, topColor, 0.42) * 1.12;',
  '  vec3 c = mix(bottomColor, mid, smoothstep(0.0, 0.20, pow(t, 0.8)));',
  '  c = mix(c, topColor, smoothstep(0.16, 0.82, t));',
  '',
  '  // 地平线亮带（越贴地平线越亮，向内淡出）',
  '  float hz = exp(-abs(h) * 13.0);',
  '  c = mix(c, horizonColor, hz * 0.5);',
  '',
  '  // 太阳圆盘 + 两层光晕',
  '  float sd = max(dot(d, normalize(uSunDir)), 0.0);',
  '  float disc = smoothstep(0.99935, 0.99982, sd);',
  '  float halo = pow(sd, 260.0) * 0.75 + pow(sd, 18.0) * 0.16 + pow(sd, 3.0) * 0.05;',
  '  c += uSunColor * uSunI * (disc * 4.0 + halo);',
  '',
  '  // 两层 FBM 流云（只在地平线以上，随风缓移）',
  '  float up = smoothstep(0.02, 0.24, h);',
  '  if (up > 0.001 && uCloud > 0.001){',
  '    vec2 cp = d.xz / (h + 0.26);',
  '    float n1 = vfbm(cp * 0.85 + vec2(uTime * 0.0055, 0.0));',
  '    float n2 = vfbm(cp * 2.05 - vec2(uTime * 0.010, 3.1));',
  '    float cl = smoothstep(0.46, 0.78, n1 * 0.68 + n2 * 0.42) * up;',
  '    vec3 cloudCol = mix(bottomColor * 0.95, vec3(1.0, 0.985, 0.95), 0.70);',
  '    cloudCol = mix(cloudCol, uSunColor, 0.22 * uSunI);',
  '    c = mix(c, cloudCol, cl * uCloud * 0.72);',
  '  }',
  '',
  '  // 夜间星点闪（在原有星点之上补一层细闪，随 uStarI 显隐）',
  '  if (uStarI > 0.02 && h > 0.02){',
  '    vec2 sp = d.xz / (h + 0.45) * 22.0;',
  '    vec2 id = floor(sp);',
  '    float rnd = hash21(id);',
  '    vec2 fp = fract(sp) - 0.5;',
  '    float st = smoothstep(0.11, 0.0, length(fp)) * step(0.90, rnd);',
  '    float tw = 0.55 + 0.45 * sin(uTime * 1.9 + rnd * 61.0);',
  '    c += vec3(0.86, 0.92, 1.0) * st * tw * uStarI * up * 0.85;',
  '  }',
  '',
  '  // 抖色防色带',
  '  c += (hash21(gl_FragCoord.xy + 3.1) - 0.5) / 255.0;',
  '  gl_FragColor = vec4(c, 1.0);',
  '}'
].join('\n');

(function v18UpgradeSky(){
  try {
    skyMat.uniforms.horizonColor = { value: new THREE.Color(0x9fc4d2) };
    skyMat.uniforms.uSunDir = { value: new THREE.Vector3(0.3, 0.8, 0.4) };
    skyMat.uniforms.uSunColor = { value: new THREE.Color(0xfff2d6) };
    skyMat.uniforms.uSunI = { value: 1.0 };
    skyMat.uniforms.uTime = { value: 0 };
    skyMat.uniforms.uCloud = { value: 0.6 };
    skyMat.uniforms.uStarI = { value: 0.0 };
    skyMat.fragmentShader = V18_SKY_FS;
    skyMat.needsUpdate = true;
  } catch (e) { V18.err = 'sky: ' + String(e); }
})();

// 按时辰表（SKY_KEYS）取原始日/月强度：不用 dirLight.intensity，因为 p12 画风层会把它整体乘 1.15~1.32
function v18RawDi(){
  try {
    const mins = +state.totalMinutes || 0;
    const m = ((mins % 1440) + 1440) % 1440;
    let i = 0;
    while (i < SKY_KEYS.length - 2 && m >= SKY_KEYS[i + 1].m) i++;
    const A = SKY_KEYS[i], B = SKY_KEYS[i + 1];
    const t = Math.max(0, Math.min(1, (m - A.m) / Math.max(1, B.m - A.m)));
    const ts = t * t * (3 - 2 * t);
    return A.di + (B.di - A.di) * ts;
  } catch (e) { return 1.0; }
}

function v18UpdateSky(){
  v18Time = performance.now() / 1000;
  try {
    const u = skyMat.uniforms;
    if (!u || !u.uTime) return;
    u.uTime.value = v18Time;
    v18SunV.copy(dirLight.position).normalize();
    u.uSunDir.value.copy(v18SunV);
    u.uSunColor.value.copy(dirLight.color);
    // 白天才见太阳圆盘（原始日强：夜 0.99~1.06 为月光，日出 2.2 / 午 3.55）
    const rawDi = v18RawDi();
    let sunI = Math.max(0, Math.min(1, (rawDi - 1.30) / 1.0));
    try {
      const w = state.weather;
      if (w === 'rain') sunI *= 0.18;
      else if (w === 'fog') sunI *= 0.10;
      if (state.mode === 'map') sunI = 0;
    } catch (e) {}
    u.uSunI.value = sunI;
    v18Day01 = Math.max(0, Math.min(1, (rawDi - 1.15) / 1.2));
    // 地平线亮带：取天色 bottom 提亮一点（不混白太多，免成灰带）
    v18HorizonC.copy(u.bottomColor.value).lerp(v18White, 0.16);
    u.horizonColor.value.copy(v18HorizonC);
    // 云量：晴 0.55 / 雨 0.95 / 雾 0.8 / 夜晚略收
    let cl = 0.55;
    try {
      const w2 = state.weather;
      cl = (w2 === 'rain') ? 0.95 : (w2 === 'fog' ? 0.80 : 0.55);
      if (u.uStarI && u.uStarI.value > 0.3) cl *= 0.85;
    } catch (e) {}
    u.uCloud.value = cl;
    u.uStarI.value = (typeof starMat !== 'undefined' && starMat && typeof starMat.opacity === 'number') ? Math.max(0, starMat.opacity) : 0;
  } catch (e) {}
}

/* ---------------- 4. 高度雾：patch three 的 fog chunk（贴地薄雾） ---------------- */
(function v18PatchFogChunks(){
  try {
    const SC = THREE.ShaderChunk;
    if (!SC || !SC.fog_vertex || String(SC.fog_vertex).indexOf('v18Fog') >= 0) return;
    // 顶点：求出片元的世界 Y（用 position 即顶点局部坐标，本项目无蒙皮 / 无 InstancedMesh）
    SC.fog_vertex = [
      '#ifdef USE_FOG',
      '	vFogDepth = - mvPosition.z;',
      '	v18FogWorldY = ( modelMatrix * vec4( position, 1.0 ) ).y;',
      '#endif'
    ].join('\n');
    SC.fog_pars_vertex = [
      '#ifdef USE_FOG',
      '	varying float vFogDepth;',
      '	varying float v18FogWorldY;',
      '#endif'
    ].join('\n');
    SC.fog_pars_fragment = [
      '#ifdef USE_FOG',
      '	uniform vec3 fogColor;',
      '	varying float vFogDepth;',
      '	varying float v18FogWorldY;',
      '	#ifdef FOG_EXP2',
      '		uniform float fogDensity;',
      '	#else',
      '		uniform float fogNear;',
      '		uniform float fogFar;',
      '	#endif',
      '#endif'
    ].join('\n');
    // 片元：原雾 + 贴地薄雾（离地 0~4m 最浓，40m 外渐显；不改 scene.fog 的数值）
    SC.fog_fragment = [
      '#ifdef USE_FOG',
      '	#ifdef FOG_EXP2',
      '		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
      '	#else',
      '		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );',
      '	#endif',
      '	float v18H = exp( - max( v18FogWorldY + 0.2, 0.0 ) * 1.15 );',
      '	float v18HF = v18H * smoothstep( 8.0, 46.0, vFogDepth ) * ( 1.0 - exp( - vFogDepth * 0.05 ) ) * 0.10;',
      '	fogFactor = clamp( fogFactor + v18HF * ( 1.0 - fogFactor ), 0.0, 1.0 );',
      '	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
      '#endif'
    ].join('\n');
  } catch (e) { V18.err = 'fogchunk: ' + String(e); }
})();

/* ---------------- 5. 后处理一帧：场景 → RT → Bloom → 合成 → 屏幕 ---------------- */
const _v18PrevRender = renderer.render;
function v18RenderPost(){
  const rts = v18EnsureRT();
  // ① 场景 → HDR RT（走 p34 包装：阴影节流 + 绘制统计）
  renderer.setRenderTarget(rts.scene);
  _v18PrevRender.call(renderer, scene, camera);

  // ② 亮部提取 → bA（半分辨率）
  const v18Exp = renderer.toneMappingExposure * V18.params.exposure;
  v18BrightMat.uniforms.tDiffuse.value = rts.scene.texture;
  // 夜里亮部阈值降 0.16（灯笼/烛火在暗处更容易起晕），白天用基准阈值（只有最亮处/日轮/高光起晕）
  v18BrightMat.uniforms.uThresh.value = Math.max(0.55, V18.params.bloomThresh - 0.16 * (1 - v18Day01));
  v18BrightMat.uniforms.uKnee.value = V18.params.bloomKnee;
  v18BrightMat.uniforms.uExposure.value = v18Exp;
  v18Pass(v18BrightMat, rts.bA);

  // ③ 可分离高斯模糊：bA → bB（横向）→ bA（纵向）
  const bw = rts.bA.width, bh = rts.bA.height;
  v18BlurMat.uniforms.tDiffuse.value = rts.bA.texture;
  v18BlurMat.uniforms.uDir.value.set(1 / bw, 0);
  v18Pass(v18BlurMat, rts.bB);
  v18BlurMat.uniforms.tDiffuse.value = rts.bB.texture;
  v18BlurMat.uniforms.uDir.value.set(0, 1 / bh);
  v18Pass(v18BlurMat, rts.bA);

  // 极致档再来一轮更宽的光晕（半径 ×2.1）
  if (V18.level === 'ultra'){
    v18BlurMat.uniforms.tDiffuse.value = rts.bA.texture;
    v18BlurMat.uniforms.uDir.value.set(2.1 / bw, 0);
    v18Pass(v18BlurMat, rts.bB);
    v18BlurMat.uniforms.tDiffuse.value = rts.bB.texture;
    v18BlurMat.uniforms.uDir.value.set(0, 2.1 / bh);
    v18Pass(v18BlurMat, rts.bA);
  }

  // ④ 合成 → 屏幕
  const cu = v18CompMat.uniforms;
  cu.tScene.value = rts.scene.texture;
  cu.tBloom.value = rts.bA.texture;
  cu.uRes.value.set(rts.w, rts.h);
  cu.uTime.value = v18Time;
  cu.uExposure.value = v18Exp;
  cu.uBloom.value = V18.caps.bloom ? V18.params.bloom * (0.82 + 0.36 * (1 - v18Day01)) : 0;
  cu.uTilt.value = V18.caps.tilt ? V18.params.tilt : 0;
  cu.uGrain.value = V18.caps.grain ? V18.params.grain : 0;
  cu.uVig.value = V18.params.vignette;
  cu.uGrade.value = V18.caps.grade ? 1.0 : 0.0;
  cu.uSat.value = V18.params.sat;
  cu.uContrast.value = V18.params.contrast;
  cu.uTone.value = V18.params.tone;
  v18Pass(v18CompMat, null);
  renderer.setRenderTarget(null);
  V18.stats.frames++;
}

renderer.render = function(s, c){
  if (s === scene && c === camera){
    v18UpdateSky();
    if (V18.enabled){
      try {
        v18RenderPost();
        // 自动档：连续多帧过慢 → 自动降一档（只在 auto 时生效，用户手选档不动）
        if (V18.quality === 'auto' && V18.level !== 'low'){
          V18.autoFrames++;
          if (V18.autoFrames % 90 === 0){
            const ms = (typeof V16_RO !== 'undefined') ? V16_RO.frameMs : 0;
            if (ms > 38) V18.autoSlow++; else V18.autoSlow = 0;
            if (V18.autoSlow >= 2){
              V18.autoSlow = 0;
              V18.autoCap = (V18.level === 'ultra') ? 'std' : 'low';
              v18Apply('auto');
              try { toast('帧率偏低，画质已自动降到「' + V18_LEVELS[V18.level].label + '」'); } catch (e2) {}
            }
          }
        }
        return;
      } catch (e) {
        V18.err = String(e && e.stack || e);
        try { renderer.setRenderTarget(null); } catch (e3) {}
        V18.enabled = false;
      }
    }
  }
  return _v18PrevRender.call(renderer, s, c);
};

/* ---------------- 6. 画质档应用 + 顶栏按钮 + 弹窗 ---------------- */
function v18UpdateQualityBtn(){
  const b = document.getElementById('btnQuality');
  if (!b) return;
  const cap = V18_LEVELS[V18.level];
  b.textContent = '画质 · ' + cap.label + (V18.quality === 'auto' ? '·自动' : '');
  b.title = '当前画质档：' + cap.label + '（' + V18.autoReason + '）· GPU: ' + V18.gpu;
}
function v18Apply(q){
  if (q && (V18_LEVELS[q] || q === 'auto')) V18.quality = q;
  const r = v18Resolve(V18.quality);
  V18.level = r.level; V18.autoReason = r.reason;
  const cap = V18_LEVELS[V18.level];
  V18.caps.msaa = cap.msaa; V18.caps.maxPixelRatio = cap.maxPixelRatio; V18.caps.shadowEvery = cap.shadowEvery;
  V18.caps.bloom = cap.bloom; V18.caps.tilt = cap.tilt; V18.caps.grain = cap.grain; V18.caps.grade = cap.grade;
  V18.enabled = (V18.level !== 'low');
  try {
    if (typeof V16_RO !== 'undefined'){
      V16_RO.maxPixelRatio = cap.maxPixelRatio;
      V16_RO.shadowEvery = cap.shadowEvery;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap.maxPixelRatio));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  } catch (e) {}
  if (V18.enabled) v18EnsureRT(); else v18DisposeRT();
  V18.stats.frames = 0;
  v18UpdateQualityBtn();
  return V18.level;
}
function v18QualityRows(){
  return [
    ['auto', '自动（推荐）', '按显卡自动选：真实显卡 → 极致；软件渲染 → 省电（等价 v1.7 直出）'],
    ['ultra', '极致', 'MSAA 4× + 两轮 Bloom 光晕 + 调色/暗角/宣纸颗粒 + 移轴远景柔化；像素比上限 2.0；阴影每帧刷新'],
    ['std', '标准', 'MSAA 2× + 单轮 Bloom + 调色/暗角/颗粒（无移轴）；像素比 1.5；阴影每 2 帧'],
    ['low', '省电', '关闭全部后处理，与 v1.7 渲染完全一致；像素比 1.5；阴影每 4 帧']
  ];
}
function v18OpenQualityModal(){
  const cur = V18.quality;
  let html = '<h2>画质 · 渲染档位</h2>';
  html += '<p class="muted">当前生效：<b>' + V18_LEVELS[V18.level].label + '</b>（' + V18.autoReason + '）　显卡：' + (V18.gpu || '未知') + (V18.hasHalfFloat ? '　HDR RT: 支持' : '　HDR RT: 退回 8bit') + '</p>';
  v18QualityRows().forEach(function(row){
    const q = row[0], name = row[1], desc = row[2];
    const on = (cur === q);
    html += '<div class="dark-box" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">'
      + '<div style="min-width:0;"><b>' + name + '</b><div class="muted" style="font-size:11px;line-height:1.5;">' + desc + '</div></div>'
      + '<button class="btn sm' + (on ? ' gold' : '') + '" data-v18q="' + q + '"' + (on ? ' disabled' : '') + '>' + (on ? '当前' : '选用') + '</button>'
      + '</div>';
  });
  html += '<p class="muted" style="font-size:11px;line-height:1.6;">地址栏加 <b>?nopost=1</b> 可强制直出（等价省电档）；<b>?post=ultra|std|low</b> 可直接指定档位。选择会记在本机（localStorage）。</p>';
  openModal('quality', html, function(){
    document.querySelectorAll('[data-v18q]').forEach(function(b){
      b.addEventListener('click', function(){
        const q = b.getAttribute('data-v18q');
        v18SaveQuality(q);
        const lv = v18Apply(q);
        try { toast('画质已切换：' + V18_LEVELS[lv].label + (q === 'auto' ? '（自动）' : '')); } catch (e) {}
        v18OpenQualityModal();
      });
    });
  });
}
function v18BindUI(){
  try {
    if (document.getElementById('btnQuality')) return;
    const row = document.getElementById('barRow2');
    if (!row) return;
    const sep = document.createElement('div'); sep.className = 'sep';
    const b = document.createElement('button');
    b.className = 'btn sm'; b.id = 'btnQuality';
    b.setAttribute('data-detail', '画质档位：极致 / 标准 / 省电（后处理、MSAA、像素比、阴影刷新间隔）。默认按显卡自动选择。');
    b.textContent = '画质 · ' + V18_LEVELS[V18.level].label;
    b.addEventListener('click', v18OpenQualityModal);
    row.appendChild(sep); row.appendChild(b);
  } catch (e) {}
}

/* ---------------- 7. 挂载：initMainlineV05 之后应用档位 + 暴露 __game.post ---------------- */
const _v18PrevInitMainline = initMainlineV05;
initMainlineV05 = function(){
  _v18PrevInitMainline();
  try {
    v18BindUI();
    v18Apply(v18LoadQuality());
  } catch (e) { V18.err = 'init: ' + String(e && e.stack || e); }
  if (window.__game){
    window.__game.post = {
      version: 'v1.8',
      state: function(){
        return {
          quality: V18.quality, level: V18.level, reason: V18.autoReason, enabled: V18.enabled,
          gpu: V18.gpu, soft: V18.soft, hasHalfFloat: V18.hasHalfFloat, rtType: V18.rtType,
          caps: { msaa: V18.caps.msaa, maxPixelRatio: V18.caps.maxPixelRatio, shadowEvery: V18.caps.shadowEvery, bloom: V18.caps.bloom, tilt: V18.caps.tilt, grain: V18.caps.grain, grade: V18.caps.grade },
          params: JSON.parse(JSON.stringify(V18.params)),
          rt: v18RTs ? { w: v18RTs.w, h: v18RTs.h, samples: v18RTs.msaa, type: v18RTs.type } : null,
          frames: V18.stats.frames, err: V18.err || '', autoCap: V18.autoCap || ''
        };
      },
      setQuality: function(q){ v18SaveQuality(q); return v18Apply(q); },
      setParam: function(k, v){ if (Object.prototype.hasOwnProperty.call(V18.params, k)){ V18.params[k] = +v; return V18.params[k]; } return null; },
      autoFor: function(gpu){ return v18AutoFor(gpu); },
      levels: ['auto', 'ultra', 'std', 'low'],
      open: v18OpenQualityModal,
      sky: function(){
        const u = (typeof skyMat !== 'undefined' && skyMat.uniforms) || {};
        return {
          sunI: u.uSunI ? u.uSunI.value : -1,
          cloud: u.uCloud ? u.uCloud.value : -1,
          starI: u.uStarI ? u.uStarI.value : -1,
          di: (typeof dirLight !== 'undefined') ? +dirLight.intensity.toFixed(4) : -1,
          rawDi: +v18RawDi().toFixed(4),
          mins: (typeof state !== 'undefined') ? +(+state.totalMinutes).toFixed(1) : -1,
          weather: (typeof state !== 'undefined') ? state.weather : '',
          day01: +v18Day01.toFixed(3),
          time: v18Time,
          skyV18: !!(u.uTime)
        };
      },
      heightFog: function(){ try { return String(THREE.ShaderChunk.fog_fragment).indexOf('v18HF') >= 0; } catch (e) { return false; } },
      fog: function(){ try { return { density: +scene.fog.density.toFixed(5), hex: scene.fog.color.getHex() }; } catch (e) { return null; } }
    };
  }
};
