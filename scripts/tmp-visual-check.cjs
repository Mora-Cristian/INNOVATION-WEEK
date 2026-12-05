const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const WebSocket = require('ws');

const CHROME = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333;
const TOKEN = process.argv[2];
const OUT_DIR = path.join(os.tmpdir(), 'safeclick-shots');
fs.mkdirSync(OUT_DIR, { recursive: true });
const profile = path.join(os.tmpdir(), 'chrome-cdp-safeclick');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(url, options) {
  const response = await fetch(url, options);
  return response.json();
}

async function main() {
  if (!TOKEN) throw new Error('Token mancante');
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--window-size=430,932',
    'about:blank',
  ], { stdio: 'ignore' });

  let target = null;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const list = await getJson(`http://127.0.0.1:${PORT}/json/list`);
      target = list.find((item) => item.type === 'page');
      if (target) break;
    } catch {}
    await sleep(500);
  }
  if (!target) throw new Error('Chrome non pronto');

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  let nextId = 1;
  const pending = new Map();
  const events = new Map();

  socket.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method && events.has(msg.method)) {
      events.get(msg.method).forEach((fn) => fn(msg.params));
      events.delete(msg.method);
    }
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId;
    nextId += 1;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });

  const waitFor = (method, timeout = 30000) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout ${method}`)), timeout);
    const list = events.get(method) ?? [];
    list.push((params) => {
      clearTimeout(timer);
      resolve(params);
    });
    events.set(method, list);
  });

  const evaluate = async (expression, awaitPromise = false) => {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text ?? 'Errore evaluate');
    }
    return result.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');

  const loaded = waitFor('Page.loadEventFired');
  await send('Page.navigate', { url: 'http://localhost:8081' });
  await loaded;
  await sleep(9000);

  await evaluate(`localStorage.setItem('@safeclick/auth-token/v1', ${JSON.stringify(TOKEN)})`);
  const reloaded = waitFor('Page.loadEventFired');
  await send('Page.reload', { ignoreCache: false });
  await reloaded;
  await sleep(9000);

  const screenshot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT_DIR, 'allenamento.png'), Buffer.from(screenshot.data, 'base64'));

  const homeText = await evaluate('document.body.innerText');
  const tabs = await evaluate('Array.from(document.querySelectorAll("[role=tab], button")).map((el) => el.innerText).filter(Boolean).slice(0, 30)');

  const tabsToVisit = ['Report', 'Privacy', 'Profilo'];
  const report = { homeText, tabs, screens: {} };

  for (const label of tabsToVisit) {
    const clicked = await evaluate(`(() => {
      const nodes = Array.from(document.querySelectorAll('[role=tab], button, [role=button]'));
      const node = nodes.find((el) => (el.innerText || '').trim() === ${JSON.stringify(label)});
      if (!node) return false;
      node.click();
      return true;
    })()`);
    report.screens[label] = { clicked };
    if (clicked) {
      await sleep(2500);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUT_DIR, `${label.toLowerCase()}.png`), Buffer.from(shot.data, 'base64'));
      report.screens[label].text = (await evaluate('document.body.innerText')).slice(0, 1600);
    }
  }

  fs.writeFileSync(path.join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 2));
  console.log('OK');
  console.log('Home:', (homeText || '').split('\n').slice(0, 40).join(' | '));
  console.log('Tabs trovate:', tabs.join(' | '));
  for (const [label, data] of Object.entries(report.screens)) {
    console.log(`--- ${label} clicked=${data.clicked} ---`);
    console.log((data.text || '').split('\n').slice(0, 25).join(' | '));
  }

  socket.close();
  chrome.kill();
}

main().catch((error) => {
  console.error('ERRORE:', error.message);
  process.exitCode = 1;
});
