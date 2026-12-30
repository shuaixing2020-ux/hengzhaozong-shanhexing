/* =========================================================
   v1.1 之六：暴露度 · 异象
   天机痕迹(state.trace) + 外门风声(cult.heat)*2 + 业力(karma)*2 + 旁人戒心(schemeMeta.wary)
   合并成一个「暴露度」，只以异象文字与天色表现，不显示任何数值：
     0 风平浪静 / 1 风起萍末 / 2 云脚压城 / 3 天机垂象
   角色 HUD 里加一行「异象：…」；高暴露度时天色整体暗一层（随 applyLighting 重算，不累乘）
   ========================================================= */
const V11_EXPO_TIERS = [
  { min: 0,  name: '风平浪静', line: '街上风平浪静，没人多看你一眼。', sky: 1.0 },
  { min: 2,  name: '风起萍末', line: '檐角风铃无风自响，街口有人多看了你两眼——有些风声起了。', sky: 0.965 },
  { min: 6,  name: '云脚压城', line: '头顶天色比别处暗了一层，你背后总有些发凉——暗处有眼睛盯着你的背影。', sky: 0.92 },
  { min: 13, name: '天机垂象', line: '你走过的地方云低雷闷，总有人压低嗓子说话——异象频生，天机已把你圈了进去。', sky: 0.85 }
];

function v11ExposureInfo(){
  const trace = Math.max(0, state.trace || 0);
  const heat = Math.max(0, (state.cult && state.cult.heat) || 0);
  const karma = Math.max(0, state.karma || 0);
  let waryMax = 0, warySum = 0;
  try {
    const sm = (state.cult && state.cult.schemeMeta) || {};
    Object.keys(sm).forEach(function(k){ const w = sm[k].wary || 0; warySum += w; if (w > waryMax) waryMax = w; });
  } catch (e) {}
  const wary = Math.min(6, waryMax + (warySum >= 6 ? 1 : 0));
  const score = trace + heat * 2 + karma * 2 + wary;
  let tier = 0;
  for (let i = 0; i < V11_EXPO_TIERS.length; i++) if (score >= V11_EXPO_TIERS[i].min) tier = i;
  const t = V11_EXPO_TIERS[tier];
  return { score: score, tier: tier, name: t.name, line: t.line, sky: t.sky, parts: { trace: trace, heat: heat, karma: karma, wary: wary } };
}
function v11ExposureText(){ return v11ExposureInfo().line; }

// 卷宗里那行「暴露度：…」直接用同一份文案
v08ExposureText = function(){ return v11ExposureText(); };

/* ---------------- HUD 异象行 ---------------- */
function v11ExpoRenderHud(){
  const hud = document.getElementById('playerHud');
  if (!hud) return;
  let el = document.getElementById('v11ExpoLine');
  if (!el){
    el = document.createElement('div');
    el.id = 'v11ExpoLine';
    el.setAttribute('data-detail', '暴露度 = 天机痕迹 + 外门风声 + 业力 + 旁人戒心，合并为一处「异象」表现，不显数值。');
    const anchor = document.getElementById('phRowCult');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor.nextSibling);
    else hud.appendChild(el);
  }
  const info = v11ExposureInfo();
  el.innerHTML = '<span class="v11-expo-dot t' + info.tier + '"></span><span class="v11-expo-txt">异象：<b>' + info.name + '</b>　' + info.line + '</span>';
}

/* ---------------- 天色随异象暗一层 ---------------- */
let _v11ExpoLastTier = -1;
let _v11ExpoInApply = false;
function v11ExpoSyncSky(){
  const info = v11ExposureInfo();
  if (info.tier === _v11ExpoLastTier) return;
  _v11ExpoLastTier = info.tier;
  if (_v11ExpoInApply) return;
  try { _v11ExpoInApply = true; applyLighting(); } catch (e) {} finally { _v11ExpoInApply = false; }
}
const _v11ApplyLightingExpo = applyLighting;
applyLighting = function(){
  const r = _v11ApplyLightingExpo.apply(this, arguments);
  try {
    const info = v11ExposureInfo();
    if (info.sky < 1){
      skyMat.uniforms.topColor.value.multiplyScalar(info.sky);
      skyMat.uniforms.bottomColor.value.multiplyScalar(info.sky);
      scene.fog.color.multiplyScalar(info.sky);
    }
    _v11ExpoLastTier = info.tier;
  } catch (e) {}
  return r;
};

const _v11UpdatePlayerHudExpo = updatePlayerHud;
updatePlayerHud = function(){
  const r = _v11UpdatePlayerHudExpo.apply(this, arguments);
  try { v11ExpoRenderHud(); v11ExpoSyncSky(); } catch (e) {}
  return r;
};

const _v11RenderHUDExpo = renderHUD;
renderHUD = function(){ const r = _v11RenderHUDExpo.apply(this, arguments); try { v11ExpoRenderHud(); } catch (e) {} return r; };

(function v11ExpoStyles(){
  const st = document.createElement('style');
  st.textContent = `
  #v11ExpoLine{display:flex;gap:6px;align-items:flex-start;font-size:10.5px;line-height:1.55;color:rgba(239,231,210,.78);border-top:1px dashed rgba(217,181,108,.25);margin-top:6px;padding-top:6px;}
  .v11-expo-dot{width:8px;height:8px;border-radius:50%;margin-top:4px;flex:none;background:#7f9aa3;}
  .v11-expo-dot.t1{background:#c9a24a;}
  .v11-expo-dot.t2{background:#c2703a;box-shadow:0 0 6px #c2703a;}
  .v11-expo-dot.t3{background:#b8392b;box-shadow:0 0 8px #b8392b;}
  .v11-expo-txt b{color:#f0cd7d;}
  `;
  document.head.appendChild(st);
})();

const _v11PrevInitMainlineExpo = initMainlineV05;
initMainlineV05 = function(){
  _v11PrevInitMainlineExpo();
  if (window.__game){
    window.__game.v11 = window.__game.v11 || {};
    window.__game.v11.exposure = v11ExposureInfo;
    window.__game.v11.exposureText = v11ExposureText;
  }
  try { v11ExpoRenderHud(); v11ExpoSyncSky(); } catch (e) {}
};
