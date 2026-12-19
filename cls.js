// Phân loại hàng nhãn khoa + chuẩn hóa hãng/xuất xứ/tỉnh. Cùng luật với dữ liệu gốc (Python), dùng khi quét cập nhật.
(function (G) {
  const R = G.TG_RULES, F = 'iu';
  const re = p => new RegExp(p, F);
  const P = {}; for (const k in R.P) P[k] = re(R.P[k]);
  const B = R.B, b = s => s.replace(/\\b/g, B);
  const low = s => String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  const C = R.C.map(([n, p]) => [n, re(p)]), MK = R.MK.map(([p, n, c]) => [re(p), n, c]), OVD = R.OVD.map(([p, n, c]) => [re(p), n, c]);
  const X = {
    svc: re(b('dao (mổ )?điện|đốt điện|hàn mạch|hàn mô|dao siêu âm|thanh quản|huyết tương|tiểu cầu|\\bkit\\b|bảo trì|bảo dưỡng|dịch vụ|sửa chữa|hiệu chuẩn|kiểm định|que đánh mắt|que thủy tinh|hấp tiệt trùng')),
    misc: /hoạt huyết|ly giải|kính hiển vi (2|hai|ba|3) mắt|kính hiển vi sinh học|bệnh án|ấn phẩm|tư vấn|lọ |ống nghiệm|ống đong|cốc |pipet|nẹp|vít |xi măng|mạch vành|can thiệp mạch/iu,
    chop: /^phaco chop|^chopper/iu, ttMay: /^(thủy|thuỷ) tinh thể (máy|đo)/iu, nhuom: /nhuộm bao|trypan/iu, kat: /kính áp tròng/iu,
    accCtx: /phaco|dịch kính|nội nhãn|mắt|nhãn|sleeve|i\/a|constellation|centurion|infiniti|stellaris|cassette|cát xét|giác mạc|hiển vi phẫu thuật|icare|lumera|khúc xạ|võng mạc|đáy mắt|đèn khe|opmi|củng mạc|sinh hiển vi/iu,
    bong: /^(bóng đèn|túi bọc|dây dẫn sáng|đầu phát quang|gaz|gas cho)/iu, bongCtx: /sinh hiển vi|lasik|chandelier|nội nhãn|củng mạc|đèn khe|phaco|mắt|nhãn|võng mạc|dịch kính|hiển vi phẫu thuật|opmi|lumera|khúc xạ|giác mạc/iu,
    vt2: /fluorescein|sf6|c3f8|nhuộm màng/iu, shv: /sinh hiển vi|slit lamp/iu, pt: /phẫu thuật/iu,
    hpmc: re(b('\\be ?\\d{1,2}\\b|\\bk ?\\d{2,3}m?\\b')), pm: /phaco|mắt|nhãn/iu,
    daoX: /tay cầm|máy|hệ thống/iu, eqAcc: /kính áp tròng|dùng cho (hệ thống|máy)|thay thế|linh kiện/iu,
    den: /^(bộ )?(đèn soi (đáy )?mắt|bộ đo nhãn áp|máy)/iu, mat: /mắt/iu, tt: /thủy tinh thể|thuỷ tinh thể/giu,
  };
  function classify(r) {
    const nm = low(r.name).replace(P.PRE, ''), full = low([r.name, r.code, r.brand, r.maker].join(' ')), dg = r.dg;
    if (P.NOT.test(nm) && !P.EYE.test(nm)) return null;
    if (X.svc.test(nm) || X.misc.test(nm)) return null;
    if (X.chop.test(nm)) return 'Dụng cụ';
    if (P.IOLstart.test(nm) && !X.ttMay.test(nm)) return 'Thủy tinh thể';
    if (X.nhuom.test(nm) || X.kat.test(nm)) return 'Vật tư mắt khác';
    if ((P.ACC.test(nm) || P.ACCmay.test(nm)) && X.accCtx.test(nm)) return 'Phụ kiện máy';
    if (X.bong.test(nm) && X.bongCtx.test(nm) && !/sinh hóa|sinh hoá|đo quang|quang phổ|xét nghiệm|kính hiển vi (0?2|hai|3|ba) mắt|kính hiển vi sinh học/iu.test(nm)) return 'Phụ kiện máy';
    if (X.vt2.test(nm)) return 'Vật tư mắt khác';
    if (P.DCstart.test(nm) && P.EYEctx.test(full) && !P.G4not.test(nm.replace(X.tt, ''))) return 'Dụng cụ';
    if (X.shv.test(nm) && !X.pt.test(nm)) return 'Thiết bị';
    if (P.IOLre.test(nm) && !P.IOLnot.test(nm)) return 'Thủy tinh thể';
    if (P.OVDre.test(nm) && !P.OVDnot.test(nm) && !P.OVDnot2.test(nm) && P.OVDctx.test(full + ' ' + low(r.spec))) {
      if (dg != null && dg < 40000) return null;
      if (X.hpmc.test(nm) && !X.pm.test(nm)) return null;
      return 'Dịch nhầy';
    }
    if (P.DAOre.test(nm) && !P.DAOnot.test(full) && P.DAOctx.test(full) && !X.daoX.test(nm)) return 'Dao mổ';
    if (P.G2.test(nm) || P.G1.test(nm) || P.G1b.test(nm)) {
      if (X.eqAcc.test(nm)) return 'Phụ kiện máy';
      if (dg != null && dg < 1e6 && !P.G1b.test(nm)) return ((P.G4.test(nm) || P.G4mat.test(nm)) && !P.G4not.test(nm)) ? 'Dụng cụ' : null;
      return 'Thiết bị';
    }
    if (X.den.test(nm) && P.EYE.test(nm) && (dg == null || dg >= 1e6)) return 'Thiết bị';
    if (P.DCstart.test(nm) && P.EYEctx.test(full) && !P.G4not.test(nm.replace(X.tt, ''))) return 'Dụng cụ';
    if ((P.G4.test(nm) || (X.mat.test(r.inv || '') && P.G4mat.test(nm))) && !P.G4not.test(nm)) return 'Dụng cụ';
    if (P.VTre.test(nm) && !P.VTnot.test(nm)) return 'Vật tư mắt khác';
    return null;
  }
  const ORI = /(xuất xứ|nước sản xuất|nước sx|quốc gia|nơi sản xuất)\s*:?\s*([^,;\n]+)/iu;
  function norm(t) {
    t = low(t); const m = t.match(ORI);
    for (const seg of (m ? [m[2]] : []).concat([t])) {
      const f = C.filter(([n, p]) => p.test(seg)).map(x => x[0]);
      if (f.length) return f.includes('Việt Nam') && f.includes('Nhật Bản') ? 'Việt Nam (gốc Nhật)' : f[0];
    }
    return '';
  }
  const CO = /(công ty|co\.?,? ?ltd\.?|inc\.?|gmbh|corporation|corp\.?|limited|ltd|s\.?p\.?a|ag\b|pvt\.?|private)/giu;
  function hang(t, brand, maker, tab) {
    for (const [p, n, c] of tab) if (p.test(t)) return [n, c];
    let x = String(maker || brand || '').replace(/^[\s.\-/]+|[\s.\-/]+$/g, '').replace(/\s+/g, ' ');
    x = x.replace(CO, '').replace(/^[\s,.\-/]+|[\s,.\-/]+$/g, '');
    if (!x || /^[\d\s.,/-]+$/.test(x) || /^(không|theo|hãng|n\/?a|đang cập nhật)/iu.test(x) || norm(x) === x ||
      /^(pakistan|india|china|japan|germany|usa|mỹ|đức|nhật bản|trung quốc|ấn độ|việt nam|hàn quốc)$/iu.test(x)) return ['Chưa rõ', ''];
    return [x.slice(0, 40), ''];
  }
  function cmodel(v) {
    v = String(v || '').replace(/^\s*(model|ký mã hiệu|ký hiệu|mã hàng|mã|code|cat\.? ?no\.?)\s*[:.]?\s*/iu, '').replace(/^[\s.;:-]+|[\s.;:-]+$/g, '');
    if (/^[\d.\s]{6,10}$/.test(v) || /^(không|n\/?a|theo .*|đang cập nhật|-|\.)$/iu.test(v)) return '';
    return v.slice(0, 60);
  }
  function pnew(p) {
    p = String(p || '').trim().replace(/^(tỉnh|thành phố|tp\.?)\s*/iu, '').replace('Thanh Hoá', 'Thanh Hóa').replace(/Hoà/g, 'Hòa').replace(/Đăk|Đắc/g, 'Đắk').replace(/\s+/g, ' ').trim();
    return [p, R.NEW[p] || p];
  }
  const mien = n => R.B15.includes(n) ? 'Bắc' : R.T11.includes(n) ? 'Trung' : n ? 'Nam' : '';
  const G7 = new Set(['Mỹ', 'Nhật Bản', 'Đức', 'Anh', 'Pháp', 'Ý', 'Canada']);
  // r: {name, code, brand, maker, origin, spec, dg, inv, prov}
  function enrich(r, g) {
    const full = low([r.name, r.code, r.brand, r.maker, String(r.spec || '').slice(0, 200)].join(' '));
    let [h, hc] = hang(full, r.brand, r.maker, g === 'Dịch nhầy' ? OVD : MK);
    let x = norm(r.origin) || norm((r.maker || '') + ' ' + (r.brand || ''));
    if (!x && hc) x = hc;
    h = h === 'Khác' ? 'Chưa rõ' : h; x = x || 'Chưa rõ';
    const M = cmodel(r.code) || (r.brand && low(r.brand) !== low(h) && !/\s/.test(String(r.brand).trim()) ? cmodel(r.brand) : '');
    const [p0, p] = pnew(r.prov);
    const g7 = G7.has(x.replace(' (gốc Nhật)', '')) && !x.includes('Việt Nam') ? 'G7' : x === 'Chưa rõ' ? 'Chưa rõ' : 'Không G7';
    return { H: h, X: x, M, P0: p0, P: p, MI: mien(p), G7: g7 };
  }
  G.TG_EYECLS = { classify, enrich, low };
})(typeof window !== 'undefined' ? window : globalThis);
