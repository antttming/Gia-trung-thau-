// Chạy trong trang muasamcong (world MAIN), chỉ khi extension Tra giá giao việc qua bridge.js.
(function () {
  if (window.__tgScan) return; window.__tgScan = 1;
  const KNOWN_KEYS = ['6LeIg9cpAAAAAHbuxe1jcIJLZckxCpOZQ_zH3_qG', '6LcuJAIqAAAAAEN1SlfEsAwVz0mfiOH6uYPzouRS', '6LcnJNgpAAAAAN1bvdrc8SMlOMCnY-Z75yMLb2_1', '6Le5pNgpAAAAAEr2QOzx4PLy5_3Tyo57m0a-SECn', '6Ld3ItgpAAAAAKy_2dKHejPcAI30DwKqQ83mETCn', '6LcpJNgpAAAAAORgqWhERvr23fugjEVWYaHHMDZd'];
  const BASE = '/o/egp-portal-contractor-selection-v2/services';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const num = (...v) => { for (const a of v) { if (typeof a === 'number' && isFinite(a)) return a; if (typeof a === 'string' && a.trim() !== '' && isFinite(+a)) return +a; } return null; };
  const send = m => window.postMessage({ __tgOut: 1, ...m }, '*');
  function pageSiteKey() {
    for (const s of document.querySelectorAll('script[src*="recaptcha/api.js"]')) { const m = s.src.match(/[?&]render=([\w-]{20,})/); if (m) return m[1]; }
    try { const t = JSON.stringify((window.___grecaptcha_cfg || {}).clients || {}, (k, v) => (v && typeof v === 'object' && v.nodeType) ? undefined : v); const m = t && t.match(/6L[\w-]{38}/); if (m) return m[0]; } catch (e) {}
    return '';
  }
  let KEY = '', capLoad = null; const tried = new Set();
  const loadCap = () => capLoad || (capLoad = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://www.google.com/recaptcha/api.js?render=' + KEY; s.onload = res; s.onerror = () => { capLoad = null; rej(new Error('Không tải được reCAPTCHA')); }; document.head.appendChild(s); }));
  async function token() {
    for (let i = 0; i < 30 && !pageSiteKey(); i++) await sleep(300);
    if (!KEY) KEY = pageSiteKey() || KNOWN_KEYS[0];
    for (let i = 0; i <= KNOWN_KEYS.length; i++) {
      if (!(window.grecaptcha && grecaptcha.execute)) await loadCap();
      for (let j = 0; j < 40 && !(window.grecaptcha && grecaptcha.ready); j++) await sleep(250);
      await new Promise(r => grecaptcha.ready(r));
      try { return await Promise.race([grecaptcha.execute(KEY, { action: 'search' }), sleep(20000).then(() => { throw new Error('reCAPTCHA không phản hồi'); })]); }
      catch (e) { tried.add(KEY); const pk = pageSiteKey(); KEY = pk && !tried.has(pk) ? pk : KNOWN_KEYS.find(k => !tried.has(k)) || KEY; capLoad = null; }
    }
    throw new Error('Không lấy được mã reCAPTCHA');
  }
  async function post(url, body, needTok) {
    for (let t = 1; ; t++) {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 40000);
      try {
        const u = needTok ? url + '?token=' + await token() : url;
        const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal });
        if (r.status !== 200) throw new Error('HTTP ' + r.status);
        return await r.json();
      } catch (e) { if (t >= 4) throw e; await sleep(3000 * t); }
      finally { clearTimeout(to); }
    }
  }
  const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const filters = (from, to) => [
    { fieldName: 'type', searchType: 'in', fieldValues: ['es-notify-contractor'] },
    { fieldName: 'caseKHKQ', searchType: 'not_in', fieldValues: ['1'] },
    { fieldName: 'publicDate', searchType: 'range', from: from + 'T00:00:00.000Z', to: to + 'T23:59:59.999Z' },
    { fieldName: 'stepCode', searchType: 'in', fieldValues: ['notify-contractor-step-4-kqlcnt'] },
    { fieldName: 'investField', searchType: 'in', fieldValues: ['HH'] }];
  const page = (from, to, pg) => post(BASE + '/smart/search', [{ pageSize: 50, pageNumber: pg, query: [{ index: 'es-contractor-selection', keyWord: '', matchType: 'all-1', matchFields: ['notifyNo', 'bidName'], filters: filters(from, to) }] }], true).then(j => j.page);
  async function list(from, to, out, log) {
    const p0 = await page(from, to, 0), total = p0.totalElements || 0;
    if (total >= 9900 && from < to) { const mid = addDays(from, Math.floor((new Date(to) - new Date(from)) / 864e5 / 2)); await list(from, mid, out, log); await list(addDays(mid, 1), to, out, log); return; }
    out.push(...p0.content);
    for (let pg = 1; pg * 50 < Math.min(total, 10000); pg++) { const p = await page(from, to, pg); out.push(...p.content); log(`Liệt kê ${from} → ${to}: ${Math.min((pg + 1) * 50, total)}/${total} gói`); await sleep(200); }
  }
  const RE_MED = /bệnh viện|y tế|phòng khám|bệnh tật|y dược|y học|y khoa|quân y|điều dưỡng|phục hồi chức năng|hộ sinh|sức khỏe|sức khoẻ|nhãn khoa|mắt|vật tư|thiết bị|dụng cụ|phẫu thuật|hóa chất|hoá chất|sinh phẩm|xét nghiệm|tiêu hao|khám chữa bệnh|pháp y|kiểm nghiệm|dược/u;
  const RE_DRUG = /thuốc|dược liệu|vắc ?xin|vaccine/u, RE_NOTDRUG = /vật tư|thiết bị|dụng cụ|hóa chất|hoá chất|sinh phẩm|y cụ|máy|thuốc thử|xét nghiệm/u;
  const lw = s => String(s ?? '').normalize('NFC').toLowerCase();
  const isMed = x => { const bn = lw([].concat(x.bidName || []).join(' ')); return RE_MED.test(lw(x.investorName) + ' ' + bn) && !(RE_DRUG.test(bn) && !RE_NOTDRUG.test(bn)); };
  async function detail(id) {
    const j = await post(BASE + '/contractor-input-result/get', { id }, false);
    const D = j && j.bideContractorInputResultDTO; if (!D) return null;
    const items = [];
    (D.lotResultItems || []).forEach(li => {
      let arr = []; try { arr = JSON.parse(li.formValue) || []; } catch (e) {}
      arr.filter(g => g && !g.isGroup && g.name).forEach(g => items.push({ ctr: clean(li.contractorName), name: clean(g.name), code: clean(g.codeGood || g.code), brand: clean(g.labelGood || g.brand),
        origin: clean(g.origin || g.goodsOrigin), maker: clean(g.manufacturer || g.manufacture), uom: clean(g.uom), qty: num(g.qty), dg: num(g.unitPrice, g.lotWiningPrice, g.bidPrice), spec: clean(g.specification || g.feature).slice(0, 300) }));
    });
    if (!items.length) (D.lotResultDTO || []).forEach(l => {
      const win = {}; (l.contractorList || []).forEach(c => { if (c.bidResult === 1) win[c.orgCode || c.contractorCode || ''] = clean(c.orgFullname || c.contractorName || c.ventureName); });
      if (!Object.keys(win).length) return;
      let gl = []; try { gl = typeof l.goodsList === 'string' ? JSON.parse(l.goodsList) : (l.goodsList || []); } catch (e) {}
      (Array.isArray(gl) ? gl : []).forEach(z => { if (!z || !(z.contractorCode in win)) return;
        Object.values(z.formValue || {}).forEach(v => ((v && v.Table) || []).filter(g => g && !g.isGroup && g.name).forEach(g => items.push({ ctr: win[z.contractorCode], name: clean(g.name),
          code: clean(g.codeGood || g.code || g.model), brand: clean(g.labelGood || g.lableGood || g.label || g.brand), origin: clean(g.origin || g.goodsOrigin), maker: clean(g.manufacturer || g.manufacture),
          uom: clean(g.uom), qty: num(g.qty), dg: num(g.unitPrice, g.priceIncludeTax, g.bidPrice, g.exwUnitPrice), spec: clean(g.feature || g.technique || g.specification).slice(0, 300) }))); });
    });
    return { dd: (D.decisionDate || '').slice(0, 10), inv: clean(D.investorName), items };
  }
  async function run(job) {
    const log = t => send({ t: 'prog', msg: t });
    try {
      const all = []; let d = job.from;
      while (d <= job.to) { const e = addDays(d, 14) < job.to ? addDays(d, 14) : job.to; await list(d, e, all, log); d = addDays(e, 1); }
      const by = new Map(); all.forEach(x => { const o = by.get(x.notifyNo); if (!o || (x.notifyVersion || '') > (o.notifyVersion || '')) by.set(x.notifyNo, x); });
      const seen = new Set(job.seen || []);
      const todo = [...by.values()].filter(x => x.inputResultId && isMed(x) && !seen.has(x.notifyNo));
      log(`Có ${by.size} gói hàng hóa đã có KQ, ${todo.length} gói y tế chưa xem → đang mở chi tiết…`);
      let i = 0, hit = 0, done = 0; const buf = [], doneIds = [];
      const flush = () => { if (buf.length || doneIds.length) send({ t: 'items', rows: buf.splice(0), seen: doneIds.splice(0) }); };
      async function worker() {
        while (i < todo.length) {
          const x = todo[i++];
          try {
            const r = await detail(x.inputResultId);
            if (r) for (const it of r.items) {
              const base = { ...it, inv: r.inv || clean(x.investorName), prov: clean(((x.locations || [])[0] || {}).provName) };
              const g = TG_EYECLS.classify(base); if (!g || !(it.dg > 0)) continue;
              const e = TG_EYECLS.enrich(base, g); hit++;
              buf.push([r.dd || (x.publicDate || '').slice(0, 10), it.name, e.M, e.H, e.X, Math.round(it.dg), it.uom, it.qty, base.inv, e.P, it.ctr, x.notifyNo + '-' + (x.notifyVersion || '00'), g, e.P0 !== e.P ? e.P0 : '', e.MI, e.G7, it.brand !== e.M ? it.brand : '', it.maker]);
            }
            doneIds.push(x.notifyNo);
          } catch (err) { /* lỗi 1 gói: lần sau thử lại */ }
          done++; if (done % 20 === 0) { log(`Đã mở ${done}/${todo.length} gói, ${hit} dòng nhãn khoa mới`); flush(); }
          await sleep(150);
        }
      }
      await Promise.all([worker(), worker(), worker()]);
      flush();
      send({ t: 'done', msg: `Xong: mở ${todo.length} gói, thêm ${hit} dòng nhãn khoa.`, to: job.to });
    } catch (e) { send({ t: 'err', msg: 'Lỗi: ' + (e.message || e) }); }
  }
  window.addEventListener('message', e => { if (e.source === window && e.data && e.data.__tgIn === 1 && e.data.job) run(e.data.job); });
})();
