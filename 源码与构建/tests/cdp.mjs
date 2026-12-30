// 极简 CDP 客户端（Node 22 内置 WebSocket/fetch，零依赖）
export async function connectPage(port = 9339, url = null) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  let page = targets.find(t => t.type === 'page');
  if (url) {
    page = await (await fetch(`http://127.0.0.1:${port}/json/new?` + encodeURIComponent(url), { method: 'PUT' })).json();
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 1;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      errors.push(d.exception?.description || d.text || JSON.stringify(d).slice(0, 200));
    }
  };
  const send = (method, params = {}) => new Promise(res => {
    const i = id++; pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.bringToFront');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const evaluate = async (expr, timeout = 30000) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout });
    if (r.result?.exceptionDetails) {
      throw new Error('EVAL ERROR: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    }
    return r.result?.result?.value;
  };
  const nav = async (u, waitMs = 4500) => {
    await send('Page.navigate', { url: u });
    await new Promise(r => setTimeout(r, waitMs));
  };
  const click = async (x, y) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await new Promise(r => setTimeout(r, 60));
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await new Promise(r => setTimeout(r, 45));
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  };
  const clickSelector = async (sel, idx = 0) => {
    const pt = await evaluate(`(() => {
      const els = document.querySelectorAll(${JSON.stringify(sel)});
      const el = els[${idx}];
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, text: (el.textContent || '').trim().slice(0, 60), disabled: !!el.disabled };
    })()`);
    if (!pt || pt.w === 0) throw new Error('Selector not found/visible: ' + sel + ' idx=' + idx);
    await click(pt.x, pt.y);
    await new Promise(r => setTimeout(r, 220));
    return pt;
  };
  const key = async (k, code, vk, downMs = 60) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await new Promise(r => setTimeout(r, downMs));
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  };
  const shot = async (filePath) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    const fs = await import('node:fs');
    fs.writeFileSync(filePath, Buffer.from(r.result.data, 'base64'));
    return filePath;
  };
  return { send, evaluate, nav, click, clickSelector, key, shot, errors, close: () => ws.close(), targetId: page.id };
}
