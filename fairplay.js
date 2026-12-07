// Fair-play: chống gian lận trong ván Online.
//
// Web là trang tĩnh, hai người chơi nối thẳng với nhau (WebRTC), nên không có máy chủ nào "xem" ván đấu. Các lớp bảo vệ:
//   1. Khoá tab khác: đang có ván Online thì mọi tab Royal Gambit khác trên cùng trình duyệt bị che lại (không mở được
//      Gợi ý, chơi với máy, Thư viện "Tập với máy"… để tra nước song song).
//   2. Theo dõi rời trang: trong ván, số lần rời tab / cửa sổ (nhất là lúc đang tới lượt) và số lần "quay lại rồi đi ngay"
//      (rời ≥ 3 giây, quay lại đi nước trong vòng 2,5 giây – dấu hiệu tra máy ở chỗ khác). Lần đầu rời trang khi tới lượt
//      thì nhắc nhẹ. Số liệu gửi kèm mỗi nước đi cho máy đối thủ (trường fp) để đưa vào báo cáo nếu cần.
//   3. Chấm độ trùng máy: sau ván, Stockfish 19 vốn đã phân tích cả ván (coach.js). Máy MÌNH chấm nước của ĐỐI THỦ
//      (người gian lận không sửa được máy của người khác): tỉ lệ trùng nước tốt nhất, độ chính xác so với Elo,
//      độ đều của thời gian suy nghĩ. Nghi vấn cao thì tự gửi báo cáo lên Firebase (fpReports) cho admin xem.
//   4. Báo cáo tay: nút "Báo cáo gian lận" trong ván Online.
//   5. Admin xem báo cáo (Bảng quản trị › Fair-play) và khoá tài khoản (fpBans). Luật Firebase chặn tài khoản bị khoá
//      ghi Elo / exp, vào hàng đợi tìm trận và cộng điểm contest; bảng xếp hạng ẩn họ; ván gặp người bị khoá không tính Elo.
// Không có lớp nào là tuyệt đối (người gian lận có thể dùng máy khác); mục tiêu là chặn cách dễ và để lại dấu vết cho admin.

const FairPlay = (() => {
  const LIVE_KEY = 'rg-fp-live';
  const tab = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const T = s => (typeof I18N !== 'undefined' && I18N.t ? I18N.t(s) : s);
  const active = () => { try { return typeof Online !== 'undefined' && Online.inGame() && typeof mode !== 'undefined' && mode === 'online'; } catch { return false; } };
  const plies = () => { try { return game.history.length; } catch { return 0; } };
  const validUid = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id);

  // ---------------- 1. Khoá tab khác ----------------
  let wasLive = false, lockEl = null;
  const readLive = () => { try { return JSON.parse(localStorage.getItem(LIVE_KEY)); } catch { return null; } };
  function beat() {
    if (active()) {
      try { localStorage.setItem(LIVE_KEY, JSON.stringify({ id: tab, until: Date.now() + 5000 })); } catch {}
      wasLive = true;
    } else if (wasLive) {
      wasLive = false;
      const cur = readLive();
      if (cur && cur.id === tab) try { localStorage.removeItem(LIVE_KEY); } catch {}
    }
    checkLock();
  }
  function checkLock() {
    const cur = readLive();
    showLock(!!(cur && cur.id !== tab && cur.until > Date.now() && !active()));
  }
  function showLock(on) {
    if (!on) { if (lockEl) lockEl.hidden = true; return; }
    if (!lockEl) {
      lockEl = document.createElement('div');
      lockEl.className = 'fp-lock';
      lockEl.setAttribute('role', 'alertdialog');
      lockEl.innerHTML = `<div class="fp-lock-box"><svg class="ic big-ic"><use href="#i-shield"/></svg>
        <h2></h2><p></p></div>`;
      lockEl.querySelector('h2').textContent = T('Đang có ván Online ở tab khác');
      lockEl.querySelector('p').textContent = T('Để giữ công bằng, tab này tạm khoá cho tới khi ván Online kết thúc: không dùng được Gợi ý, phân tích hay chơi với máy song song. Hãy quay lại tab đang đấu.');
      document.body.appendChild(lockEl);
    }
    if (lockEl.hidden !== false) {
      lockEl.hidden = false;
      try { if (typeof Engine !== 'undefined') Engine.stopAnalysis(); } catch {}
    }
  }
  const locked = () => !!lockEl && !lockEl.hidden;
  // Tab bị khoá: chặn cả phím tắt (A = bảng phân tích, H = gợi ý…)
  window.addEventListener('keydown', e => { if (locked()) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  window.addEventListener('storage', e => { if (e.key === LIVE_KEY) checkLock(); });
  setInterval(beat, 1500);

  // ---------------- 2. Theo dõi rời trang + thời gian suy nghĩ ----------------
  const fresh = () => ({ away: 0, awayMs: 0, awayTurn: 0, quick: 0, warned: false, lastBack: null, lastMoveAt: Date.now(), oppThinks: [], oppFp: null });
  let S = fresh();
  let away = null; // { at, turn }

  function goAway() {
    if (away || !active()) return;
    let turn = false;
    try { turn = Online.canMove(); } catch {}
    away = { at: Date.now(), turn };
  }
  function comeBack() {
    if (!away) return;
    const a = away, d = Date.now() - a.at;
    away = null;
    if (!active() || d < 1000) return;
    S.away++;
    S.awayMs += d;
    if (!a.turn) return;
    S.awayTurn++;
    S.lastBack = { at: Date.now(), dur: d };
    if (!S.warned) {
      S.warned = true;
      try { Online.note(T('Lưu ý fair-play: bạn vừa rời khỏi trang khi đang tới lượt. Việc rời trang trong ván Online được ghi nhận để chống gian lận.')); } catch {}
    }
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? goAway() : comeBack()));
  window.addEventListener('blur', goAway);
  window.addEventListener('focus', comeBack);
  window.addEventListener('pageshow', comeBack);

  function gameStart() { S = fresh(); away = null; }

  // Mình vừa đi một nước: trả về [số lần rời trang, số lần rời khi tới lượt, số lần quay lại đi ngay] để gửi kèm nước đi
  function myMove() {
    const now = Date.now();
    if (S.lastBack && now - S.lastBack.at < 2500 && S.lastBack.dur >= 3000) S.quick++;
    S.lastBack = null;
    S.lastMoveAt = now;
    return [S.away, S.awayTurn, S.quick];
  }
  // Nhận nước của đối thủ: ghi thời gian suy nghĩ (bỏ khai cuộc) và số liệu rời trang họ tự báo
  function oppMove(fp) {
    const now = Date.now();
    if (plies() >= 12) S.oppThinks.push(now - S.lastMoveAt);
    S.lastMoveAt = now;
    if (Array.isArray(fp) && fp.length === 3 && fp.every(v => Number.isInteger(v) && v >= 0 && v <= 500)) {
      S.oppFp = { away: fp[0], awayTurn: fp[1], quick: fp[2] };
    }
  }

  // ---------------- Khoá tài khoản (fpBans) ----------------
  const bans = new Map(); // uid → { banned, at }
  async function isBanned(uid) {
    if (!validUid(uid) || typeof Profile === 'undefined' || !Profile.remote) return false;
    const c = bans.get(uid);
    if (c && Date.now() - c.at < 300000) return c.banned;
    let banned = false;
    try { const r = await Profile.dbCall(`fpBans/${uid}`); banned = !!(r && r.at); } catch { return c ? c.banned : false; }
    bans.set(uid, { banned, at: Date.now() });
    return banned;
  }
  const bannedNow = uid => !!(uid && bans.get(uid) && bans.get(uid).banned);
  let selfUid = null, selfToast = false;
  async function checkSelf() {
    const id = typeof Profile !== 'undefined' && Profile.uid ? Profile.uid() : null;
    if (id === selfUid) return;
    selfUid = id;
    if (!id) return;
    bans.delete(id);
    if (await isBanned(id) && !selfToast) {
      selfToast = true;
      try { toast(T('Tài khoản của bạn đang bị khoá xếp hạng do vi phạm fair-play. Các ván không được tính Elo.')); } catch {}
    }
  }
  try { Profile.onChange(() => { checkSelf(); }); } catch {}
  setTimeout(checkSelf, 1500);

  // ---------------- 3. Chấm độ trùng máy ----------------
  const NO_COUNT = ['book', 'forced'];
  const TOP = ['best', 'great', 'brilliant'];

  // rows: các dòng phân tích của coach.js; side: màu của người bị chấm. Trả về số liệu + mức nghi vấn.
  function evaluate({ rows, side, elo = 1200, thinks = [], fp = null }) {
    const r = (rows || []).filter(x => x.side === side && !NO_COUNT.includes(x.cls) && x.ply >= 10 && Math.abs(x.before) < 800);
    const n = r.length;
    const best = n ? Math.round(100 * r.filter(x => TOP.includes(x.cls)).length / n) : 0;
    const acc = n ? Math.round(r.reduce((a, x) => a + x.acc, 0) / n) : 0;
    const blunders = r.filter(x => x.cls === 'blunder' || x.cls === 'mistake' || x.cls === 'miss').length;
    let cv = -1, mean = 0;
    if (thinks.length >= 10) {
      mean = thinks.reduce((a, b) => a + b, 0) / thinks.length;
      const sd = Math.sqrt(thinks.reduce((a, b) => a + (b - mean) ** 2, 0) / thinks.length);
      cv = mean ? Math.round(100 * sd / mean) : -1;
    }
    let s = 0;
    const why = [];
    if (n >= 15) {
      if (best >= 80 && acc >= 95) { s += 3; why.push(`trùng máy ${best}%, chính xác ${acc}%`); }
      else if (best >= 70 && acc >= 93) { s += 2; why.push(`trùng máy ${best}%, chính xác ${acc}%`); }
      else if (best >= 60 && acc >= 90) { s += 1; why.push(`trùng máy ${best}%, chính xác ${acc}%`); }
      if (s && elo < 1600 && acc >= 92) { s += 1; why.push(`quá cao so với ${elo} Elo`); }
      if (s && blunders === 0 && n >= 25) { s += 1; why.push('không một nước sai trong ván dài'); }
    }
    if (s && cv >= 0 && cv < 35 && mean >= 1500) { s += 1; why.push(`thời gian suy nghĩ đều bất thường (CV ${cv}%)`); }
    if (fp && fp.quick >= 2) { s += fp.quick >= 4 ? 2 : 1; why.push(`${fp.quick} lần rời trang rồi quay lại đi ngay`); }
    const level = s >= 4 ? 'high' : s >= 2 ? 'medium' : s >= 1 ? 'low' : 'none';
    return { n, best, acc, cv, blunders, level, score: s, why };
  }

  // Ảnh chụp ván vừa xong (gọi lúc ván kết thúc, trước khi phân tích xong). score: kết quả theo góc nhìn của MÌNH.
  function snapshot({ pgn = '', score = null } = {}) {
    try {
      const me = Online.myColor();
      const o = Online.player(me === 'w' ? 'b' : 'w') || {};
      return {
        me, oppSide: me === 'w' ? 'b' : 'w', oppUid: Online.oppUid(), oppName: o.name || '', oppElo: Number(o.elo) || 1200,
        myElo: Number(Profile.me().elo) || 1200, tc: Online.tc ? Online.tc() : '', plies: plies(),
        oppScore: score == null ? -1 : 1 - score, pgn: String(pgn || '').slice(0, 8000),
        thinks: S.oppThinks.slice(), fp: S.oppFp, sent: false,
      };
    } catch { return null; }
  }

  // Gửi báo cáo: ghi cùng lúc fpReports/<nghi phạm>/<mã> và fpLast/<mình> (luật Firebase: mỗi người 1 báo cáo / 30 giây)
  async function submit(ctx, ev, kind, note = '') {
    const me = Profile.uid();
    if (!Profile.remote || !me || !validUid(ctx.oppUid) || ctx.oppUid === me) throw new Error('NO');
    const rid = `${me}_${Date.now().toString(36)}`;
    const fp = ctx.fp || {};
    const rep = {
      by: me, byName: String(Profile.me().name || '').slice(0, 20), name: String(ctx.oppName || '').slice(0, 20),
      at: { '.sv': 'timestamp' }, kind, level: ev ? ev.level : 'none',
      n: ev ? ev.n : 0, best: ev ? ev.best : 0, acc: ev ? ev.acc : 0, cv: ev ? ev.cv : -1,
      elo: Math.max(100, Math.min(3500, Math.round(ctx.oppElo))), byElo: Math.max(100, Math.min(3500, Math.round(ctx.myElo))),
      plies: Math.min(1000, ctx.plies || 0), tc: String(ctx.tc || '').slice(0, 10), result: ctx.oppScore,
      away: Number.isInteger(fp.away) ? fp.away : -1, awayTurn: Number.isInteger(fp.awayTurn) ? fp.awayTurn : -1, quick: Number.isInteger(fp.quick) ? fp.quick : -1,
      note: String(note || (ev && ev.why.join('; ')) || '').slice(0, 200), pgn: ctx.pgn || '',
    };
    await Profile.dbCall('', 'PATCH', { [`fpReports/${ctx.oppUid}/${rid}`]: rep, [`fpLast/${me}`]: { '.sv': 'timestamp' } });
  }

  // Phân tích Stockfish xong: chấm nước đối thủ, nghi vấn thì tự báo cáo
  let lastCtx = null, lastEv = null;
  async function review(report, ctx) {
    if (!report || !ctx || !Array.isArray(report.rows)) return null;
    const ev = evaluate({ rows: report.rows, side: ctx.oppSide, elo: ctx.oppElo, thinks: ctx.thinks, fp: ctx.fp });
    lastCtx = ctx; lastEv = ev;
    const auto = ev.level === 'high' || (ev.level === 'medium' && ctx.oppScore !== 0);
    if (!auto || ctx.sent || bannedNow(ctx.oppUid) || Profile.isGuest()) return ev;
    for (let i = 0; i < 2 && !ctx.sent; i++) {
      try { await submit(ctx, ev, 'auto'); ctx.sent = true; }
      catch (e) { if (e.message !== 'DENIED' || i) break; await new Promise(r => setTimeout(r, 31000)); } // vừa gửi báo cáo khác: chờ 30 giây
    }
    if (ctx.sent) try { Online.note(T('Fair-play: hệ thống thấy ván này có dấu hiệu bất thường và đã gửi cho admin xem xét.')); } catch {}
    return ev;
  }

  // 4. Báo cáo tay (nút trong ván Online)
  async function reportOpp(note) {
    if (Profile.isGuest() || !Profile.signedIn()) throw new Error('SESSION');
    let ctx = snapshot({});
    if (!ctx || !ctx.oppUid) throw new Error('NO');
    let ev = null;
    if (lastCtx && lastCtx.oppUid === ctx.oppUid && lastEv) { ctx = { ...lastCtx }; ev = lastEv; }
    await submit(ctx, ev, 'manual', note);
  }

  // ---------------- 5. Bảng quản trị ----------------
  const LV = { high: 'Nghi vấn cao', medium: 'Nghi vấn', low: 'Hơi lạ', none: 'Chưa chấm' };
  const LV_RANK = { high: 3, medium: 2, low: 1, none: 0 };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = t => (t ? new Date(t).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '');

  async function renderAdmin(el) {
    if (!el) return;
    if (!Profile.isAdmin()) { el.innerHTML = '<p class="empty">Chỉ admin xem được.</p>'; return; }
    if (!Profile.remote) { el.innerHTML = '<p class="empty">Fair-play cần Firebase (chế độ cục bộ không có báo cáo).</p>'; return; }
    el.innerHTML = '<p class="empty">Đang tải…</p>';
    let reports = {}, banList = {};
    try {
      [reports, banList] = await Promise.all([Profile.dbCall('fpReports'), Profile.dbCall('fpBans')]);
    } catch (e) {
      el.innerHTML = `<p class="admin-msg err">${e.message === 'DENIED' ? 'Máy chủ từ chối: hãy dán luật Firebase mới (có mục "fpReports", "fpBans", "fpLast") rồi bấm Publish.' : 'Không tải được, thử lại sau.'}</p>`;
      return;
    }
    reports = reports || {}; banList = banList || {};
    const rows = [];
    for (const uid of new Set([...Object.keys(reports), ...Object.keys(banList)])) {
      const list = Object.entries(reports[uid] || {}).map(([id, r]) => ({ id, ...r })).sort((a, b) => (b.at || 0) - (a.at || 0));
      const scored = list.filter(r => r.n > 0);
      rows.push({
        uid, list, ban: banList[uid] || null,
        name: (list[0] && list[0].name) || uid.slice(0, 8),
        reporters: new Set(list.map(r => r.by)).size,
        level: list.reduce((m, r) => (LV_RANK[r.level] > LV_RANK[m] ? r.level : m), 'none'),
        best: scored.length ? Math.round(scored.reduce((a, r) => a + r.best, 0) / scored.length) : null,
        acc: scored.length ? Math.round(scored.reduce((a, r) => a + r.acc, 0) / scored.length) : null,
        last: list[0] ? list[0].at : (banList[uid] && banList[uid].at) || 0,
      });
    }
    rows.sort((a, b) => !!a.ban - !!b.ban || LV_RANK[b.level] - LV_RANK[a.level] || b.reporters - a.reporters || b.last - a.last);

    el.innerHTML = `<p class="muted">Báo cáo do máy người chơi gửi sau ván Online (tự động khi Stockfish 19 thấy nước đi trùng máy bất thường, hoặc người chơi tự báo).
      Một báo cáo đơn lẻ chưa đủ kết luận: nên xem nhiều ván, nhiều người báo và mở PGN phân tích lại trước khi khoá.
      Khoá = không được ghi Elo / exp, không vào hàng đợi tìm trận, không cộng điểm contest, ẩn khỏi bảng xếp hạng.</p>
      <p class="admin-msg" id="fpMsg" role="status"></p>
      <div class="fp-list">${rows.length ? '' : '<p class="empty">Chưa có báo cáo nào.</p>'}</div>`;
    const box = el.querySelector('.fp-list'), msg = el.querySelector('#fpMsg');
    const say = (t, err) => { msg.textContent = t; msg.classList.toggle('err', !!err); };

    for (const r of rows) {
      const d = document.createElement('div');
      d.className = 'fp-row' + (r.ban ? ' banned' : '');
      d.innerHTML = `<div class="fp-head">
          <b>${esc(r.name)}</b>
          <span class="fp-lv ${r.level}">${LV[r.level]}</span>
          ${r.ban ? `<span class="fp-lv banned">Đã khoá</span>` : ''}
          <small>${r.list.length} báo cáo · ${r.reporters} người báo${r.best != null ? ` · TB trùng máy ${r.best}% · chính xác ${r.acc}%` : ''}${r.last ? ` · ${day(r.last)}` : ''}</small>
        </div>
        ${r.ban ? `<p class="muted fp-ban">Khoá bởi ${esc(r.ban.by)} lúc ${day(r.ban.at)}${r.ban.reason ? `: ${esc(r.ban.reason)}` : ''}</p>` : ''}
        <div class="fp-actions">
          ${r.list.length ? '<button type="button" data-a="more">Xem báo cáo</button>' : ''}
          <button type="button" data-a="${r.ban ? 'unban' : 'ban'}" class="${r.ban ? '' : 'danger-outline'}">${r.ban ? 'Gỡ khoá' : 'Khoá xếp hạng'}</button>
          ${r.list.length ? '<button type="button" data-a="clear" class="ghost">Xoá báo cáo</button>' : ''}
        </div>
        <div class="fp-detail" hidden></div>`;
      const detail = d.querySelector('.fp-detail');
      detail.innerHTML = r.list.map((x, i) => `<div class="fp-rep">
          <div><span class="fp-lv ${esc(x.level)}">${LV[x.level] || esc(x.level)}</span> <b>${x.kind === 'manual' ? 'Người chơi báo' : 'Tự động'}</b> · ${day(x.at)} · bởi ${esc(x.byName)} (${x.byElo})</div>
          <small>${x.n ? `${x.n} nước được chấm · trùng máy ${x.best}% · chính xác ${x.acc}%` : 'Chưa có số liệu Stockfish'}${x.cv >= 0 ? ` · CV thời gian ${x.cv}%` : ''}
            · rời trang ${x.away >= 0 ? `${x.away} lần (${x.awayTurn} khi tới lượt, ${x.quick} lần quay lại đi ngay)` : 'không rõ'}
            · Elo ${x.elo} · ${x.plies} nửa nước${x.tc ? ` · ${esc(x.tc)}` : ''} · kết quả của nghi phạm: ${x.result === 1 ? 'thắng' : x.result === 0 ? 'thua' : x.result === 0.5 ? 'hoà' : '?'}</small>
          ${x.note ? `<p>${esc(x.note)}</p>` : ''}
          ${x.pgn ? `<button type="button" class="ghost" data-pgn="${i}">Sao chép PGN</button>` : ''}
        </div>`).join('');
      d.addEventListener('click', async e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.pgn != null) {
          const x = r.list[Number(b.dataset.pgn)];
          try { await navigator.clipboard.writeText(x.pgn); say('Đã sao chép PGN – dán vào Nhật ký › Nhập ván để phân tích.'); } catch { prompt('PGN:', x.pgn); }
          return;
        }
        const a = b.dataset.a;
        if (a === 'more') { detail.hidden = !detail.hidden; b.textContent = detail.hidden ? 'Xem báo cáo' : 'Ẩn báo cáo'; return; }
        try {
          if (a === 'ban') {
            const reason = prompt(`Khoá xếp hạng ${r.name}?\n(Tuỳ chọn) Lý do:`, 'Dùng máy trợ giúp trong ván Online');
            if (reason === null) return;
            await Profile.dbCall(`fpBans/${r.uid}`, 'PUT', { by: String(Profile.me().name || '').slice(0, 20), at: { '.sv': 'timestamp' }, reason: reason.slice(0, 100) });
            bans.delete(r.uid);
          } else if (a === 'unban') {
            if (!confirm(`Gỡ khoá xếp hạng cho ${r.name}?`)) return;
            await Profile.dbCall(`fpBans/${r.uid}`, 'DELETE');
            bans.delete(r.uid);
          } else if (a === 'clear') {
            if (!confirm(`Xoá toàn bộ ${r.list.length} báo cáo về ${r.name}?`)) return;
            await Profile.dbCall(`fpReports/${r.uid}`, 'DELETE');
          }
          renderAdmin(el);
        } catch (err) {
          say(err.message === 'DENIED' ? 'Máy chủ từ chối (không khoá được admin / chủ web, hoặc luật Firebase chưa cập nhật).' : 'Có lỗi xảy ra, thử lại sau.', true);
        }
      });
      box.appendChild(d);
    }
  }

  return {
    gameStart, myMove, oppMove, snapshot, review, reportOpp, evaluate,
    isBanned, oppBanned: uid => bannedNow(uid), selfBanned: () => bannedNow(typeof Profile !== 'undefined' ? Profile.uid() : null),
    locked, renderAdmin,
  };
})();

if (typeof module !== 'undefined') module.exports = { FairPlay };
