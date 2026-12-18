const URL_SCAN = 'https://muasamcong.mof.gov.vn/web/guest/contractor-selection?render=index&indexSelect=0';
const BASE_TO = '2026-11-27';
const get = k => chrome.storage.local.get(k);
const set = o => chrome.storage.local.set(o);
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
async function status(msg, extra = {}) { await set({ status: { msg, at: Date.now(), ...extra } }); }
async function startScan(auto) {
  const s = await get(['job', 'last', 'seen']);
  if (s.job && Date.now() - s.job.at < 90 * 6e4) return { ok: false, msg: 'Đang quét rồi.' };
  const last = s.last || BASE_TO;
  const job = { from: addDays(last, -60), to: today(), seen: s.seen || [], at: Date.now(), auto: !!auto };
  const tab = await chrome.tabs.create({ url: URL_SCAN, active: false, pinned: true });
  job.tab = tab.id; await set({ job });
  await status(`Đang mở muasamcong để quét KQ từ ${job.from} đến ${job.to}…`, { running: true });
  return { ok: true };
}
async function finish(msg, to) {
  const s = await get(['job']);
  const o = { job: null }; if (to) o.last = to; await set(o);
  await status(msg, { running: false });
  if (s.job && s.job.tab) chrome.tabs.remove(s.job.tab).catch(() => {});
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  (async () => {
    if (m.t === 'job?') { const s = await get(['job']); reply(s.job && sender.tab && sender.tab.id === s.job.tab ? { from: s.job.from, to: s.job.to, seen: s.job.seen } : null); return; }
    if (m.t === 'scan') { reply(await startScan(false)); return; }
    if (m.t === 'prog') { await status(m.msg, { running: true }); reply(1); return; }
    if (m.t === 'items') {
      const s = await get(['extra', 'seen']); const ex = s.extra || [], seen = new Set(s.seen || []);
      const k = r => r[11].slice(0, 12) + '|' + r[1].toLowerCase() + '|' + r[5] + '|' + r[7];
      const have = new Set(ex.map(k)); for (const r of m.rows) if (!have.has(k(r))) { ex.push(r); have.add(k(r)); }
      (m.seen || []).forEach(x => seen.add(x));
      await set({ extra: ex, seen: [...seen] }); reply(1); return;
    }
    if (m.t === 'done') { await finish(m.msg + ' Dữ liệu đến ' + m.to.split('-').reverse().join('/') + '.', m.to); reply(1); return; }
    if (m.t === 'err') { await finish(m.msg + ' Bấm Cập nhật để thử lại.'); reply(1); return; }
    reply(null);
  })();
  return true;
});
chrome.tabs.onRemoved.addListener(async id => { const s = await get(['job']); if (s.job && s.job.tab === id) await finish('Tab quét bị đóng giữa chừng. Bấm Cập nhật để chạy tiếp (gói đã xem được giữ lại).'); });
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: chrome.runtime.getURL('index.html') }));
function plan() { const n = new Date(), t = new Date(n); t.setHours(12, 30, 0, 0); if (t <= n) t.setDate(t.getDate() + 1); chrome.alarms.create('daily', { when: +t, periodInMinutes: 1440 }); }
chrome.runtime.onInstalled.addListener(plan); chrome.runtime.onStartup.addListener(plan);
chrome.alarms.onAlarm.addListener(async a => {
  if (a.name !== 'daily') return;
  const s = await get(['status']); if (s.status && s.status.at && today() === new Date(s.status.at - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10) && /^Xong/.test(s.status.msg)) return;
  startScan(true);
});
