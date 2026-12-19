{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vn = n => Math.round(n).toLocaleString('vi-VN');
const nrm = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/đ/g, 'd').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.%\/+-]+/g, ' ').replace(/\s+/g, ' ').trim();
const lowA = t => String(t ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
const toks = q => lowA(q).split(' ').filter(Boolean).map(w => /[^\x00-\x7f]/.test(w.replace(/đ/g, '')) || w.includes('đ') ? [1, w] : [0, nrm(w)]).filter(x => x[1]);
const hit = (k, a, p) => k[0] ? a.includes(k[1]) : p.includes(k[1]);
const mo = d => d ? d.slice(5, 7) + '/' + d.slice(0, 4) : '';
const dmy = d => d ? d.split('-').reverse().join('/') : '';
const hasChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
// r: 0 ngày,1 tên,2 model,3 hãng,4 xuất xứ,5 đơn giá,6 ĐVT,7 SL,8 CĐT,9 tỉnh,10 nhà thầu,11 TBMT,12 nhóm,13 tỉnh cũ,14 miền,15 G7,16 nhãn hiệu,17 hãng SX
let D = null, GR = [], ROWS = [], R = [], shown = 0, view = 'list', base = null;
const PAGE = 200;

function build(extra) {
  const C = base.c.slice(), N = base.n.slice(), ci = new Map(C.map((v, i) => [v, i])), ni = new Map(N.map((v, i) => [v, i]));
  const ref = (l, m, v) => { if (!m.has(v)) { m.set(v, l.length); l.push(v); } return m.get(v); };
  const key = r => r[11].slice(0, 12) + '|' + String(r[1]).toLowerCase() + '|' + r[5] + '|' + r[7];
  const rows = base.r.slice(), have = new Set(rows.map(key));
  let added = 0;
  for (const e of extra || []) {
    const gi = GR.indexOf(e[12]); if (gi < 0) continue;
    const r = e.slice(); r[8] = ref(C, ci, e[8]); r[10] = ref(N, ni, e[10]); r[12] = gi;
    if (have.has(key(r))) continue; have.add(key(r)); rows.push(r); added++;
  }
  const cs = C.map(nrm), ns = N.map(nrm), ca = C.map(lowA), na = N.map(lowA);
  for (const r of rows) { const t = [r[1], r[2], r[3], r[16], r[17], GR[r[12]]].join(' '); r.s = nrm(t); r.sa = lowA(t); r.c = cs[r[8]] + ' | ' + ns[r[10]]; r.ca = ca[r[8]] + ' | ' + na[r[10]]; }
  rows.sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0);
  D = { c: C, n: N, r: rows, added };
  const years = [...new Set(rows.map(r => r[0].slice(0, 4)))].sort().reverse();
  $('fy').innerHTML = '<option value="">Mọi năm</option>' + years.map(y => `<option>${y}</option>`).join('');
  const last = rows.reduce((m, r) => r[0] > m ? r[0] : m, '');
  $('sub').textContent = `${vn(rows.length)} lần trúng thầu hàng nhãn khoa toàn quốc, từ 01/2024 đến ${dmy(last)}${added ? ` (có ${vn(added)} dòng mới quét)` : ''}.`;
}
function provOpts() {
  const m = $('fm').value, cur = $('fp').value, cnt = {};
  for (const r of D.r) if (!m || r[14] === m) cnt[r[9]] = (cnt[r[9]] || 0) + 1;
  $('fp').innerHTML = '<option value="">Mọi tỉnh</option>' + Object.keys(cnt).filter(Boolean).sort((a, b) => a.localeCompare(b, 'vi')).map(p => `<option ${p === cur ? 'selected' : ''}>${esc(p)}</option>`).join('');
}
function filt(skipH) {
  const ph = (v, f) => { const a = lowA(v); return a.includes(' ') && /[^\x00-\x7f]/.test(a) && D.r.some(r => r[f].includes(a)) ? [[1, a]] : toks(v); };
  const t = ph($('q').value, 'sa'), tc = ph($('qc').value, 'ca');
  const g = $('fg').value, m = $('fm').value, p = $('fp').value, y = $('fy').value, x = $('fx').value, h = skipH ? '' : $('fh').value;
  return D.r.filter(r => (g === '' || r[12] == g) && (!m || r[14] === m) && (!p || r[9] === p) && (!y || r[0].startsWith(y)) && (!x || r[15] === x) && (!h || r[3] === h)
    && t.every(k => hit(k, r.sa, r.s)) && tc.every(k => hit(k, r.ca, r.c)));
}
function brandOpts() {
  const cur = $('fh').value, cnt = {};
  for (const r of filt(true)) cnt[r[3]] = (cnt[r[3]] || 0) + 1;
  const L = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 300);
  if (cur && !cnt[cur]) L.unshift([cur, 0]);
  $('fh').innerHTML = '<option value="">Mọi hãng</option>' + L.map(([h, n]) => `<option value="${esc(h)}" ${h === cur ? 'selected' : ''}>${esc(h)} (${n})</option>`).join('');
}
function run() {
  if (!D) return;
  brandOpts(); R = filt(false);
  stats(); shown = 0; $('tb').innerHTML = ''; render();
}
function stats() {
  const ids = ['sA', 'sH', 'sL'];
  $('sN').textContent = vn(R.length);
  if (!R.length) { ids.forEach(i => $(i).textContent = '–'); $('sC').textContent = $('sHw').textContent = $('sLw').textContent = ''; $('warn').hidden = true; return; }
  let sum = 0, hi = R[0], lo = R[0]; const cd = new Set(), dv = {};
  for (const r of R) { sum += r[5]; if (r[5] > hi[5]) hi = r; if (r[5] < lo[5]) lo = r; cd.add(r[8]); const u = (r[6] || '?').toLowerCase(); dv[u] = (dv[u] || 0) + 1; }
  $('sC').textContent = cd.size + ' nơi trúng';
  $('sA').textContent = vn(sum / R.length); $('sH').textContent = vn(hi[5]); $('sL').textContent = vn(lo[5]);
  $('sHw').textContent = D.c[hi[8]] + ' · ' + mo(hi[0]); $('sLw').textContent = D.c[lo[8]] + ' · ' + mo(lo[0]);
  const us = Object.entries(dv).sort((a, b) => b[1] - a[1]), gs = new Set(R.map(r => r[12]));
  const w = $('warn'); const msg = [];
  if (gs.size > 1) msg.push('đang lẫn ' + gs.size + ' nhóm hàng');
  if (us.length > 1) msg.push('nhiều đơn vị tính (' + us.slice(0, 4).map(([u, n]) => u + ': ' + n).join(', ') + ')');
  w.hidden = !msg.length; w.textContent = 'Kết quả ' + msg.join(', ') + ' nên giá trung bình chỉ để tham khảo. Chọn nhóm hàng hoặc gõ thêm model/cỡ để thu hẹp.';
}
const tags = r => `<span class="tag">${esc(GR[r[12]])}</span>${r[15] === 'G7' ? '<span class="tag g7">G7</span>' : ''}`;
function groups(keyf) {
  const M = new Map();
  for (const r of R) { const k = keyf(r); let g = M.get(k); if (!g) M.set(k, g = []); g.push(r); }
  const s = $('srt').value, L = [...M.values()].map(v => { const p = v.map(r => r[5]); return { v, n: v.length, lo: Math.min(...p), hi: Math.max(...p), avg: p.reduce((a, b) => a + b, 0) / p.length, last: v.reduce((a, b) => b[0] > a[0] ? b : a) }; });
  L.sort(s === 'pa' ? (a, b) => a.avg - b.avg : s === 'pd' ? (a, b) => b.avg - a.avg : s === 't' ? (a, b) => (a.last[0] < b.last[0] ? 1 : -1) : (a, b) => b.n - a.n);
  return L;
}
const top = (v, f, k = 3) => { const c = {}; v.forEach(r => { const x = f(r); if (x) c[x] = (c[x] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, k); };
let G = [];
function render() {
  const s = $('srt').value;
  if (view === 'list') {
    if (shown === 0) {
      if (s === 'pa') R.sort((a, b) => a[5] - b[5]); else if (s === 'pd') R.sort((a, b) => b[5] - a[5]); else R.sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0);
      $('th').innerHTML = '<tr><th>Thời gian</th><th>Hàng hóa</th><th>Xuất xứ</th><th class="r">Đơn giá</th><th class="r">SL</th><th>Nơi trúng</th><th>Nhà thầu</th><th>Mã TBMT</th></tr>';
    }
    const part = R.slice(shown, shown + PAGE); shown += part.length;
    $('tb').insertAdjacentHTML('beforeend', part.map(r => `<tr>
<td>${mo(r[0])}</td>
<td><div class="nm">${esc(r[1])}</div>${r[2] ? `<div class="md">${esc(r[2])}</div>` : ''}<div class="mt">${esc(r[3])}</div>${tags(r)}</td>
<td>${esc(r[4])}</td>
<td class="r"><span class="p">${vn(r[5])}</span><div class="mt">/ ${esc(r[6] || '?')}</div></td>
<td class="r">${esc(r[7] ?? '')}</td>
<td>${esc(D.c[r[8]])}<div class="mt">${esc(r[9])}${r[13] ? ' (cũ: ' + esc(r[13]) + ')' : ''}</div></td>
<td>${esc(D.n[r[10]])}</td>
<td class="md">${esc(r[11])}</td></tr>`).join(''));
    $('more').hidden = shown >= R.length; $('more').textContent = 'Xem thêm (' + vn(R.length - shown) + ' dòng)';
    $('cnt').textContent = R.length ? `Đang hiện ${vn(shown)} / ${vn(R.length)} dòng` : '';
  } else {
    if (shown === 0) {
      G = view === 'model' ? groups(r => (r[2] ? 'm:' + nrm(r[2]).replace(/[\s.-]/g, '') : 'n:' + nrm(r[1])) + '|' + nrm(r[3])) : groups(r => r[8]);
      $('th').innerHTML = view === 'model'
        ? '<tr><th>Ký mã hiệu / hàng</th><th>Hãng · xuất xứ</th><th class="r">Số lần</th><th class="r">Thấp nhất</th><th class="r">Trung bình</th><th class="r">Cao nhất</th><th>Gần nhất</th></tr>'
        : '<tr><th>Nơi trúng</th><th class="r">Số lần</th><th class="r">Giá trị</th><th>Nhóm hàng</th><th>Hãng chính</th><th>Gần nhất</th></tr>';
    }
    const part = G.slice(shown, shown + PAGE), st = shown; shown += part.length;
    $('tb').insertAdjacentHTML('beforeend', part.map((g, i) => {
      const r = g.last, v = g.v;
      if (view === 'model') return `<tr class="clk" data-i="${st + i}">
<td>${r[2] ? `<div class="md">${esc(r[2])}</div>` : ''}<div class="nm">${esc(r[1])}</div>${tags(r)}</td>
<td>${esc(r[3])}<div class="mt">${esc(r[4])}</div></td>
<td class="r">${g.n}<div class="mt">${new Set(v.map(x => x[8])).size} nơi</div></td>
<td class="r pl">${vn(g.lo)}</td><td class="r p">${vn(g.avg)}<div class="mt">/ ${esc(top(v, x => x[6], 1)[0]?.[0] || '?')}</div></td><td class="r ph">${vn(g.hi)}</td>
<td>${mo(r[0])} · ${vn(r[5])}<div class="mt">${esc(D.c[r[8]])}</div></td></tr>`;
      const val = v.reduce((a, x) => a + x[5] * (typeof x[7] === 'number' ? x[7] : 1), 0);
      return `<tr class="clk" data-i="${st + i}">
<td><div class="nm">${esc(D.c[r[8]])}</div><div class="mt">${esc(r[9])} · ${esc(r[14])}</div></td>
<td class="r">${g.n}</td><td class="r">${vn(val)}</td>
<td>${top(v, x => GR[x[12]]).map(([k, n]) => `<span class="tag">${esc(k)} ${n}</span>`).join('')}</td>
<td>${top(v, x => x[3] === 'Chưa rõ' ? '' : x[3]).map(([k, n]) => esc(k) + ' (' + n + ')').join(', ')}</td>
<td>${mo(r[0])}<div class="mt">${esc(r[1])}</div></td></tr>`;
    }).join(''));
    $('more').hidden = shown >= G.length; $('more').textContent = 'Xem thêm (' + vn(G.length - shown) + ' nhóm)';
    $('cnt').textContent = G.length ? `${vn(G.length)} ${view === 'model' ? 'mã hàng' : 'nơi trúng'} · bấm 1 dòng để xem từng lần trúng` : '';
  }
  if (!R.length) $('tb').innerHTML = '<tr><td colspan="8" class="empty">Không thấy kết quả. Thử bỏ bớt từ hoặc bớt bộ lọc.</td></tr>';
}
function setView(v) { view = v; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); shown = 0; $('tb').innerHTML = ''; render(); }
$('tb').addEventListener('click', e => {
  const tr = e.target.closest('tr.clk'); if (!tr) return; const g = G[+tr.dataset.i]; if (!g) return;
  if (view === 'model') { const r = g.last; $('q').value = r[2] || r[1]; $('fh').value = r[3]; }
  else $('qc').value = D.c[g.last[8]];
  setView('list'); run(); window.scrollTo({ top: 0 });
});
let tm; const later = () => { clearTimeout(tm); tm = setTimeout(run, 120); };
['q', 'qc'].forEach(i => $(i).addEventListener('input', later));
['fg', 'fp', 'fy', 'fx', 'fh', 'srt'].forEach(i => $(i).addEventListener('change', run));
$('fm').addEventListener('change', () => { provOpts(); run(); });
$('clr').addEventListener('click', () => { ['q', 'qc', 'fg', 'fm', 'fp', 'fy', 'fx', 'fh'].forEach(i => $(i).value = ''); provOpts(); run(); });
$('more').addEventListener('click', render);
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => setView(b.dataset.v)));
document.querySelectorAll('.hint b').forEach(b => b.addEventListener('click', () => { $('q').value = b.dataset.q || ''; $('qc').value = b.dataset.c || ''; $('fg').value = b.dataset.g ?? ''; $('fh').value = ''; run(); }));

// Dữ liệu mới: exten MSC (v2.22) quét KQ hằng ngày -> Google Sheet công khai -> web đọc bằng JSONP (gviz), không cần Claude.
const SHEET_ID = '1SoH-hrrhOz64q6rDGxko5c2C9gBPTx91nUQFsumkeHY';
function loadSheet() {
  return new Promise(res => {
    const cb = '__tgSheet' + Date.now(), s = document.createElement('script'), done = v => { delete window[cb]; s.remove(); res(v); };
    const to = setTimeout(() => done(null), 20000);
    window[cb] = j => { clearTimeout(to); try {
      const rows = (((j || {}).table || {}).rows || []).map(x => (x.c || []).map(c => c && c.v != null ? String(c.v) : ''));
      done(rows.filter(r => r.length >= 18 && /^\d{4}-\d{2}-\d{2}/.test(r[0]) && r[1] && +r[5] > 0).map(r => {
        const o = r.slice(0, 18); o[5] = +o[5]; o[7] = o[7] !== '' && isFinite(+o[7]) ? +o[7] : o[7]; return o; }));
    } catch (e) { done(null); } };
    s.src = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json;responseHandler:${cb}&headers=1&tq=${encodeURIComponent('select *')}&_=${Date.now()}`;
    s.onerror = () => { clearTimeout(to); done(null); }; document.head.appendChild(s);
  });
}
function showStatus(n, ok) {
  $('upd').hidden = true;
  $('ust').textContent = ok ? `Dữ liệu mới tự về hằng ngày từ exten MSC (đã có ${vn(n)} dòng mới).` : 'Chưa tải được phần dữ liệu mới (Google Sheet) – đang dùng dữ liệu gốc.';
}
const thmLbl = () => { $('thm').textContent = document.documentElement.dataset.theme === 'light' ? 'Nền tối' : 'Nền sáng'; };
thmLbl();
$('thm').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = t; try { localStorage.setItem('tgTheme', t); } catch (e) {} thmLbl(); });
function fname() {
  const sel = i => { const e = $(i); return e.value === '' ? '' : e.options[e.selectedIndex].text.replace(/\s*\(\d+\)$/, ''); };
  const parts = [$('q').value.trim(), $('qc').value.trim(), sel('fg'), sel('fm'), sel('fp'), sel('fy'), sel('fx'), sel('fh'), view === 'model' ? 'theo ky ma hieu' : view === 'cdt' ? 'theo noi trung' : ''].filter(Boolean);
  const d = new Date(), p2 = n => String(n).padStart(2, '0');
  const base_ = (parts.join(' - ') || 'Tat ca').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').slice(0, 120);
  return `${base_} - ${p2(d.getDate())}${p2(d.getMonth() + 1)}${String(d.getFullYear()).slice(2)}.xlsx`;
}
$('xls').addEventListener('click', () => {
  if (!D || !R.length) return;
  let sh;
  if (view === 'list') sh = { name: 'Tung lan trung', headers: ['Ngày PD KQ', 'Tên hàng hóa', 'Model / Ký mã hiệu', 'Hãng', 'Xuất xứ', 'G7', 'Nhóm hàng', 'Đơn giá (VND)', 'ĐVT', 'SL', 'Chủ đầu tư', 'Tỉnh', 'Miền', 'Nhà thầu trúng', 'Mã TBMT'],
    rows: R.map(r => [dmy(r[0]), r[1], r[2], r[3], r[4], r[15], GR[r[12]], r[5], r[6], r[7] ?? '', D.c[r[8]], r[9], r[14], D.n[r[10]], r[11]]), widths: [11, 45, 20, 20, 12, 9, 15, 14, 8, 7, 40, 14, 7, 40, 17] };
  else if (view === 'model') sh = { name: 'Theo ky ma hieu', headers: ['Model / Ký mã hiệu', 'Tên hàng', 'Hãng', 'Xuất xứ', 'Nhóm hàng', 'Số lần', 'Số nơi', 'Giá thấp nhất', 'Giá TB', 'Giá cao nhất', 'Lần gần nhất', 'Giá gần nhất', 'Nơi gần nhất'],
    rows: G.map(g => { const r = g.last; return [r[2], r[1], r[3], r[4], GR[r[12]], g.n, new Set(g.v.map(x => x[8])).size, g.lo, Math.round(g.avg), g.hi, dmy(r[0]), r[5], D.c[r[8]]]; }), widths: [20, 45, 20, 12, 15, 8, 8, 14, 14, 14, 12, 14, 40] };
  else sh = { name: 'Theo noi trung', headers: ['Nơi trúng', 'Tỉnh', 'Miền', 'Số lần', 'Giá trị (VND)', 'Nhóm hàng', 'Hãng chính', 'Xuất xứ chính', 'Lần gần nhất', 'Hàng gần nhất'],
    rows: G.map(g => { const r = g.last, v = g.v; return [D.c[r[8]], r[9], r[14], g.n, Math.round(v.reduce((a, x) => a + x[5] * (typeof x[7] === 'number' ? x[7] : 1), 0)), top(v, x => GR[x[12]]).map(([k, n]) => k + ' ' + n).join(', '), top(v, x => x[3] === 'Chưa rõ' ? '' : x[3]).map(([k, n]) => k + ' (' + n + ')').join(', '), top(v, x => x[4]).map(([k, n]) => k + ' (' + n + ')').join(', '), dmy(r[0]), r[1]]; }), widths: [42, 14, 7, 8, 16, 30, 40, 30, 12, 45] };
  const a = document.createElement('a'); a.href = URL.createObjectURL(MiniXLSX.build([sh])); a.download = fname();
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
});

(async () => {
  try {
    base = await (await fetch('data.json')).json();
    GR = base.m.groups;
    $('fg').innerHTML = '<option value="">Mọi nhóm hàng</option>' + GR.map((g, i) => `<option value="${i}">${esc(g)}</option>`).join('');
    build([]); provOpts();
    $('ft').innerHTML = `Nguồn: muasamcong, kết quả LCNT hàng hóa có TBMT đăng từ 01/01/2024. Thời gian = tháng phê duyệt kết quả. Giá là đơn giá trúng (VND).<br>Nhóm hàng: Thiết bị (máy khám + máy mổ), Thủy tinh thể, Dịch nhầy, Dao mổ, Dụng cụ (dùng lại), Phụ kiện máy (tay cầm/tay dao phaco, đầu típ, sleeve, cassette…), Vật tư mắt khác (chỉ khâu mắt, nhuộm bao, vòng căng bao…). Tỉnh theo 34 tỉnh mới; G7 = Mỹ, Nhật, Đức, Anh, Pháp, Ý, Canada.`;
    run(); $('q').focus();
    const extra = await loadSheet();
    if (extra && extra.length) { build(extra); provOpts(); run(); }
    showStatus(D.added, !!extra);
  } catch (e) { $('sub').textContent = 'Không tải được dữ liệu: ' + e.message; }
})();
}
