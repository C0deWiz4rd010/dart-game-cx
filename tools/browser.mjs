// Kleine Fernsteuerung für Chrome ohne Zusatzpakete (DevTools-Protokoll über WebSocket).
// Verwendung: const b = await openBrowser(); const p = await b.page({ width, height, mobile }); … await b.close();
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function openBrowser() {
  const exe = CANDIDATES.find((path) => existsSync(path));
  if (!exe) throw new Error('Kein Chrome gefunden. CHROME_PATH setzen.');
  const profile = mkdtempSync(join(tmpdir(), 'dart-shots-'));
  const child = spawn(exe, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--enable-unsafe-swiftshader',
    // Gezeichnet wird ohne Grafikkarte. Nur CHROME_GPU=1 nimmt sie dazu, etwa für einen Leistungsvergleich nach Absprache.
    ...(process.env.CHROME_GPU ? [] : ['--disable-gpu', '--use-angle=swiftshader']),
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, ...(!process.env.CHROME_GPU && { VK_LOADER_LAYERS_DISABLE: '~implicit~' }) } });

  const endpoint = await new Promise((resolve, reject) => {
    let log = '';
    const timer = setTimeout(() => reject(new Error(`Chrome startet nicht:\n${log}`)), 20000);
    child.stderr.on('data', (chunk) => {
      log += chunk;
      const match = log.match(/ws:\/\/\S+/);
      if (match) { clearTimeout(timer); resolve(match[0]); }
    });
    child.on('exit', () => { clearTimeout(timer); reject(new Error(`Chrome beendet:\n${log}`)); });
  });

  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let nextId = 1;
  const pending = new Map();
  const listeners = new Set();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const entry = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) entry?.reject(new Error(`${entry.method}: ${message.error.message}`));
      else entry?.resolve(message.result);
    } else listeners.forEach((listener) => listener(message));
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject, method });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

  return {
    async page({ width = 390, height = 844, mobile = false, scale = 1 } = {}) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const call = (method, params) => send(method, params, sessionId);
      const errors = [];
      listeners.add((message) => {
        if (message.sessionId !== sessionId) return;
        if (message.method === 'Runtime.exceptionThrown') {
          const d = message.params.exceptionDetails;
          errors.push(d.exception?.description ?? d.text);
        }
        if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
          const text = message.params.args.map((a) => a.value ?? a.description).join(' ');
          // Reine Rundungshinweise des Direct3D-Übersetzers sind keine Fehler des Spiels.
          if (!/Program Info Log/.test(text) || /error/i.test(text)) errors.push(`${message.params.type}: ${text}`);
        }
        if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
          errors.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`);
        }
      });
      // Ohne Fokus-Emulation gilt nur der zuletzt geöffnete Tab als sichtbar, das Spiel pausiert in allen anderen.
      await Promise.all([call('Page.enable'), call('Runtime.enable'), call('Log.enable'), call('Emulation.setFocusEmulationEnabled', { enabled: true })]);
      const page = {
        errors,
        call,
        async size(w, h, isMobile = mobile, deviceScaleFactor = scale) {
          await call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor, mobile: isMobile });
          await call('Emulation.setTouchEmulationEnabled', { enabled: isMobile, maxTouchPoints: isMobile ? 5 : 1 });
        },
        async goto(url, settleMs = 800) {
          const loaded = new Promise((resolve) => {
            const listener = (m) => {
              if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') { listeners.delete(listener); resolve(); }
            };
            listeners.add(listener);
          });
          const result = await call('Page.navigate', { url });
          if (result.errorText) throw new Error(`${url}: ${result.errorText}`);
          await Promise.race([loaded, sleep(20000).then(() => { throw new Error(`${url}: Ladezeit überschritten`); })]);
          await sleep(settleMs);
        },
        async eval(expression) {
          const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
          if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
          return r.result.value;
        },
        async until(expression, timeoutMs = 10000) {
          const end = Date.now() + timeoutMs;
          while (Date.now() < end) {
            if (await page.eval(`Boolean(${expression})`)) return true;
            await sleep(50);
          }
          throw new Error(`Zeit abgelaufen: ${expression}`);
        },
        async shot(file) {
          const { data } = await call('Page.captureScreenshot', { format: 'png' });
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, Buffer.from(data, 'base64'));
          return file;
        },
        mouse: (type, x, y, extra = {}) => call('Input.dispatchMouseEvent', {
          type: { down: 'mousePressed', up: 'mouseReleased', move: 'mouseMoved' }[type], x, y,
          button: type === 'move' && !extra.buttons ? 'none' : 'left', buttons: type === 'up' ? 0 : 1, clickCount: 1, ...extra
        }),
        touch: (type, points) => call('Input.dispatchTouchEvent', {
          type: { down: 'touchStart', up: 'touchEnd', move: 'touchMove', cancel: 'touchCancel' }[type],
          touchPoints: points.map(([x, y], id) => ({ x, y, id }))
        }),
        async key(type, key, code = key, keyCode = 0) {
          await call('Input.dispatchKeyEvent', {
            type: type === 'down' ? 'keyDown' : 'keyUp', key, code, windowsVirtualKeyCode: keyCode,
            ...(type === 'down' && key.length === 1 ? { text: key } : {})
          });
        },
        async click(selector) {
          await page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) throw new Error('fehlt: ' + ${JSON.stringify(selector)}); e.click(); })()`);
        },
        close: () => send('Target.closeTarget', { targetId })
      };
      await page.size(width, height, mobile, scale);
      return page;
    },
    async close() {
      const exited = new Promise((resolve) => child.on('exit', resolve));
      await send('Browser.close').catch(() => child.kill());
      await Promise.race([exited, sleep(4000)]);
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows gibt das Profil manchmal verspätet frei */ }
    }
  };
}
