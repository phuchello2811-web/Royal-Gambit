// Contest: giải đấu theo thời gian kiểu Arena. Chỉ admin tạo được contest.
// • Trước giờ bắt đầu: người chơi bấm Đăng ký (hủy đăng ký được). Contest bắt đầu thì đóng đăng ký.
// • Trong giờ thi đấu: web tự ghép cặp những người đã đăng ký đang mở web (xem app.js, phần "Tự ghép cặp"),
//   ván xong thì tự tìm ván tiếp. Thắng +2, hòa +1, thua 0 (rank và Elo vẫn tính như ván Online thường).
// • Kết thúc: xếp hạng theo điểm → số ván thắng → ít ván hơn. Hạng 1/2/3 (đã chơi ít nhất 1 ván) nhận
//   huy chương vàng / bạc / đồng, hiện trên hồ sơ và bảng xếp hạng.
//
// Tuỳ chọn khi tạo contest (admin): thời gian mỗi ván (tc), giới hạn Elo (minElo / maxElo), số người tối đa (maxPlayers),
// thể thức 'arena' (ghép liên tục) hoặc 'swiss' (Hệ Thuỵ Sĩ: `rounds` vòng, mỗi vòng ghép người cùng điểm, không gặp lại,
// lẻ người thì một người được miễn đấu +2), thưởng chuỗi thắng (streak, chỉ Arena: từ ván thắng thứ 3 liên tiếp được +4)
// và nhãn (label): 'official' · 'ward' (cấp phường) · 'city' (cấp thành phố).
//
// Dữ liệu (Firebase, cần dán lại firebase-rules.json):
//   /contests/<id>            = { name, desc?, start, end, by, byName, tc?, minElo?, maxElo?, maxPlayers?, format?, rounds?, streak?, label? } (chỉ admin ghi)
//   /contestScores/<id>/<uid> = { name, pts, games, wins, draws, losses, last, streak?, bonus? }  (mỗi người chỉ ghi dòng của mình)
//   /contestPairs/<id>/<vòng> = { p: 'uidA:uidB,uidC:uidD', bye?, at }  (Hệ Thuỵ Sĩ: người đến đầu vòng ghép rồi ghi một lần)
//   /contestRes/<id>/<vòng>/<uid> = 'w' | 'd' | 'l' | 'f' (đối thủ vắng) | 'b' (miễn đấu)
// Chế độ cục bộ (chưa cấu hình Firebase): lưu trong localStorage của trình duyệt này.

const Contest = (() => {
  const LOCAL_C = 'rg-local-contests';
  const LOCAL_S = 'rg-local-cscores';
  const MAX_SPAN = 7 * 24 * 3600 * 1000; // contest dài tối đa 7 ngày (khớp firebase-rules.json)
  const GRACE = 30 * 60 * 1000;          // ván bắt đầu trước giờ kết thúc vẫn được tính tới 30 phút sau (khớp firebase-rules.json)
  const MIN_GAP = 20000;                 // hai lần ghi điểm cách nhau ít nhất 20 giây (khớp firebase-rules.json)
  const remote = Profile.remote;
  const LOCAL_P = 'rg-local-cpairs';
  const LOCAL_R = 'rg-local-cres';
  const TCS = ['60+0', '180+2', '300+0', '600+0', '900+10']; // khớp ONLINE_TCS trong online.js
  const TC_TEXT = { '60+0': '1 phút', '180+2': '3+2', '300+0': '5 phút', '600+0': '10 phút', '900+10': '15+10' };
  const LABELS = { official: 'OFFICIAL', ward: 'CẤP PHƯỜNG', city: 'CẤP THÀNH PHỐ' };
  const STREAK_FROM = 3; // từ ván thắng thứ 3 liên tiếp: điểm thắng nhân đôi (khớp firebase-rules.json)

  const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch { return fallback; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const int = v => Math.max(0, Math.floor(Number(v) || 0));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let queue = Promise.resolve(); // ghi điểm lần lượt, không bị đảo thứ tự
  const reg = new Map();         // contest id → đã đăng ký chưa (của tài khoản đang đăng nhập)
  let regOwner = null;
  let medalCache = null;         // { at, data }: bộ đệm của overview()

  // 'upcoming' | 'live' | 'ended'
  function phase(c, t = Date.now()) { return t < c.start ? 'upcoming' : t < c.end ? 'live' : 'ended'; }
  // Đã chốt kết quả (hết cả thời gian gia hạn cho ván đang dở)
  const isFinal = (c, t = Date.now()) => t > c.end + GRACE;

  // ID chỉ gồm chữ thường và số: dùng được luôn làm một phần ID PeerJS của phòng chờ
  function newId() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let s = 'c';
    for (let i = 0; i < 9; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  async function list() {
    const raw = remote ? await Profile.dbCall('contests') : read(LOCAL_C, {});
    return Object.entries(raw || {})
      .filter(([, c]) => c && typeof c.name === 'string' && Number.isFinite(c.start) && Number.isFinite(c.end))
      .map(([id, c]) => clean(id, c));
  }

  // Chuẩn hoá một contest (contest cũ không có tuỳ chọn mới: Arena, 10 phút, không giới hạn)
  function clean(id, c) {
    const n = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0;
    const swiss = c.format === 'swiss' && n(c.rounds) >= 2;
    return {
      id, name: String(c.name).slice(0, 60), desc: String(c.desc || '').slice(0, 200),
      start: c.start, end: c.end, byName: String(c.byName || '').slice(0, 20),
      tc: TCS.includes(c.tc) ? c.tc : '600+0',
      minElo: n(c.minElo), maxElo: n(c.maxElo), maxPlayers: n(c.maxPlayers),
      format: swiss ? 'swiss' : 'arena', rounds: swiss ? n(c.rounds) : 0,
      streak: !swiss && c.streak === true, label: LABELS[c.label] ? c.label : '',
    };
  }

  // Thời gian dài nhất một ván có thể kéo dài (cả hai bên dùng hết giờ, ~60 nước mỗi bên) + 1 phút dự phòng
  function maxGameMs(tc) {
    const [base, inc] = String(tc).split('+').map(Number);
    return (2 * (base + 60 * inc) + 60) * 1000;
  }
  // Hệ Thuỵ Sĩ: độ dài mỗi vòng, vòng đang diễn ra (-1 nếu chưa / đã hết) và lúc vòng k bắt đầu
  const roundLen = c => (c.end - c.start) / c.rounds;
  function roundOf(c, t = Date.now()) {
    if (c.format !== 'swiss' || t < c.start || t >= c.end) return -1;
    return Math.min(c.rounds - 1, Math.floor((t - c.start) / roundLen(c)));
  }
  const roundStart = (c, k) => c.start + k * roundLen(c);

  // Kiểm tra và chuẩn hoá các tuỳ chọn trong form (lỗi: ném Error mã ngắn)
  function options(o, start, end) {
    const row = {};
    const tc = TCS.includes(o.tc) ? o.tc : '600+0';
    row.tc = tc;
    const minElo = Math.floor(Number(o.minElo) || 0), maxElo = Math.floor(Number(o.maxElo) || 0), maxPlayers = Math.floor(Number(o.maxPlayers) || 0);
    if (minElo < 0 || maxElo < 0 || minElo > 3500 || maxElo > 3500 || (minElo && maxElo && minElo >= maxElo)) throw new Error('ELO');
    if (minElo) row.minElo = minElo;
    if (maxElo) row.maxElo = maxElo;
    if (maxPlayers < 0 || maxPlayers === 1 || maxPlayers > 1000) throw new Error('PLAYERS');
    if (maxPlayers) row.maxPlayers = maxPlayers;
    if (o.format === 'swiss') {
      const rounds = Math.floor(Number(o.rounds) || 0);
      if (rounds < 2 || rounds > 15) throw new Error('ROUNDS');
      if ((end - start) / rounds < maxGameMs(tc) + 60000) throw new Error('ROUNDLEN');
      row.format = 'swiss';
      row.rounds = rounds;
    } else {
      row.format = 'arena';
      if (o.streak) row.streak = true;
    }
    if (LABELS[o.label]) row.label = o.label;
    return row;
  }
  const OPT_KEYS = ['tc', 'minElo', 'maxElo', 'maxPlayers', 'format', 'rounds', 'streak', 'label'];

  // Chỉ admin. Máy chủ cũng kiểm tra lại bằng luật Firebase.
  async function create({ name, desc, start, end, ...opt }) {
    if (!Profile.isAdmin()) throw new Error('DENIED');
    name = String(name || '').trim();
    desc = String(desc || '').trim().slice(0, 200);
    if (name.length < 3 || name.length > 60) throw new Error('NAME');
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > MAX_SPAN) throw new Error('TIME');
    if (start <= Date.now()) throw new Error('PAST'); // phải có thời gian cho mọi người đăng ký
    const id = newId();
    const row = { name, start, end, by: Profile.uid(), byName: Profile.me().name, ...options(opt, start, end) };
    if (desc) row.desc = desc;
    if (remote) {
      await Profile.dbCall('contests/' + id, 'PUT', row);
    } else {
      const all = read(LOCAL_C, {});
      all[id] = row;
      write(LOCAL_C, all);
    }
    medalCache = null;
    return id;
  }

  // Sửa contest (chỉ admin): tên, mô tả, nhãn; giờ và các tuỳ chọn thi đấu chỉ đổi được khi contest chưa bắt đầu
  async function update(id, { name, desc, start, end, opt }) {
    if (!Profile.isAdmin()) throw new Error('DENIED');
    const all = remote ? null : read(LOCAL_C, {});
    const cur = remote ? await Profile.dbCall('contests/' + id) : all[id];
    if (!cur) throw new Error('GONE');
    const row = { ...cur };
    if (name != null) { name = String(name).trim(); if (name.length < 3 || name.length > 60) throw new Error('NAME'); row.name = name; }
    if (desc != null) { desc = String(desc).trim().slice(0, 200); if (desc) row.desc = desc; else delete row.desc; }
    if (start != null || end != null) {
      if (Date.now() >= cur.start) throw new Error('STARTED');
      const s = start ?? cur.start, e = end ?? cur.end;
      if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s || e - s > MAX_SPAN) throw new Error('TIME');
      if (s <= Date.now()) throw new Error('PAST');
      row.start = s; row.end = e;
    }
    if (opt) {
      if (Date.now() >= cur.start) { // đã bắt đầu: chỉ đổi được nhãn
        if (LABELS[opt.label]) row.label = opt.label; else delete row.label;
      } else {
        for (const k of OPT_KEYS) delete row[k];
        Object.assign(row, options(opt, row.start, row.end));
      }
    }
    if (remote) await Profile.dbCall('contests/' + id, 'PUT', row);
    else { all[id] = row; write(LOCAL_C, all); }
    medalCache = null;
    return row;
  }

  // Bảng tổng huy chương: [{ uid, name, gold, silver, bronze, total }] (vàng trước, rồi bạc, rồi đồng)
  async function medalTable(fresh = false) {
    const { contests, board } = await overview(fresh);
    const t = {};
    for (const c of contests.filter(c => isFinal(c))) {
      for (const r of board[c.id]) {
        if (!r.medal) continue;
        const x = t[r.uid] = t[r.uid] || { uid: r.uid, name: r.name, gold: 0, silver: 0, bronze: 0, total: 0 };
        x[['gold', 'silver', 'bronze'][r.medal - 1]]++;
        x.total++;
      }
    }
    return Object.values(t).sort((a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze || a.name.localeCompare(b.name));
  }

  // Số người đăng ký và tổng số ván (mỗi ván tính cho 2 người) của từng contest
  async function stats(fresh = false) {
    const { board } = await overview(fresh);
    const out = {};
    for (const id in board) out[id] = { players: board[id].length, games: Math.round(board[id].reduce((a, r) => a + r.games, 0) / 2) };
    return out;
  }

  async function remove(id) {
    if (!Profile.isAdmin()) throw new Error('DENIED');
    if (remote) {
      await Profile.dbCall('contestScores/' + id, 'DELETE');
      await Profile.dbCall('contestPairs/' + id, 'DELETE').catch(() => {});
      await Profile.dbCall('contestRes/' + id, 'DELETE').catch(() => {});
      await Profile.dbCall('contests/' + id, 'DELETE');
    } else {
      const all = read(LOCAL_C, {}), sc = read(LOCAL_S, {});
      delete all[id]; delete sc[id];
      write(LOCAL_C, all); write(LOCAL_S, sc);
    }
    reg.delete(id);
    medalCache = null;
  }

  // Bộ nhớ đăng ký gắn với tài khoản: đổi tài khoản thì xóa
  function regMap() {
    const u = Profile.uid();
    if (u !== regOwner) { reg.clear(); regOwner = u; }
    return reg;
  }

  // Đăng ký tham gia: chỉ trước giờ bắt đầu (làm nhiều lần cũng không sao)
  async function join(c) {
    if (!Profile.signedIn()) throw new Error('DENIED');
    const ph = phase(c);
    if (ph === 'ended') throw new Error('ENDED');
    if (ph === 'live') throw new Error('CLOSED');
    if (!(await registered(c))) {
      const elo = Profile.me().elo;
      if ((c.minElo && elo < c.minElo) || (c.maxElo && elo > c.maxElo)) throw new Error('ELORANGE');
      if (c.maxPlayers && (await scores(c.id)).length >= c.maxPlayers) throw new Error('FULL');
    }
    const uid = Profile.uid();
    const row = { name: Profile.me().name, pts: 0, games: 0, wins: 0, draws: 0, losses: 0 };
    if (remote) {
      const path = `contestScores/${c.id}/${uid}`;
      if (!(await Profile.dbCall(path))) await Profile.dbCall(path, 'PUT', { ...row, last: { '.sv': 'timestamp' } });
    } else {
      const all = read(LOCAL_S, {});
      all[c.id] = all[c.id] || {};
      if (!all[c.id][uid]) all[c.id][uid] = { ...row, last: Date.now() };
      write(LOCAL_S, all);
    }
    regMap().set(c.id, true);
  }

  // Hủy đăng ký: chỉ trước giờ bắt đầu
  async function unjoin(c) {
    if (phase(c) !== 'upcoming') throw new Error('CLOSED');
    const uid = Profile.uid();
    if (remote) {
      await Profile.dbCall(`contestScores/${c.id}/${uid}`, 'DELETE');
    } else {
      const all = read(LOCAL_S, {});
      if (all[c.id]) delete all[c.id][uid];
      write(LOCAL_S, all);
    }
    regMap().set(c.id, false);
  }

  // Tài khoản đang đăng nhập đã đăng ký contest này chưa (có bộ nhớ đệm)
  async function registered(c, fresh = false) {
    const m = regMap();
    if (!fresh && m.has(c.id)) return m.get(c.id);
    const uid = Profile.uid();
    if (!uid) return false;
    const row = remote ? await Profile.dbCall(`contestScores/${c.id}/${uid}`) : ((read(LOCAL_S, {})[c.id] || {})[uid] || null);
    const ok = !!row;
    m.set(c.id, ok);
    return ok;
  }

  function rowsOf(raw) {
    const me = Profile.uid();
    return Object.entries(raw || {})
      .filter(([, r]) => r && typeof r.name === 'string')
      .map(([uid, r]) => ({
        uid, name: r.name.slice(0, 20), pts: int(r.pts), games: int(r.games),
        wins: int(r.wins), draws: int(r.draws), losses: int(r.losses), streak: int(r.streak), bonus: int(r.bonus), me: uid === me,
      }));
  }

  // Sắp xếp và gán hạng: bằng điểm, bằng số ván thắng và bằng số ván thì cùng hạng
  // pairs (Hệ Thuỵ Sĩ): danh sách các vòng đã ghép, để tính hệ số Buchholz (tổng điểm các đối thủ đã gặp)
  function standings(rows, pairs = null) {
    if (pairs) {
      const pts = Object.fromEntries(rows.map(r => [r.uid, r.pts]));
      for (const r of rows) r.bh = 0;
      const by = Object.fromEntries(rows.map(r => [r.uid, r]));
      for (const rd of pairs) for (const [a, b] of rd.pairs) {
        if (by[a]) by[a].bh += pts[b] || 0;
        if (by[b]) by[b].bh += pts[a] || 0;
      }
    }
    const bh = r => r.bh || 0;
    rows.sort((a, b) => b.pts - a.pts || bh(b) - bh(a) || b.wins - a.wins || a.games - b.games || a.name.localeCompare(b.name));
    rows.forEach((r, i) => {
      const p = rows[i - 1];
      r.place = p && p.pts === r.pts && bh(p) === bh(r) && p.wins === r.wins && p.games === r.games ? p.place : i + 1;
      r.medal = r.games > 0 && r.place <= 3 ? r.place : 0;
    });
    return rows;
  }

  // Bảng điểm đã sắp xếp
  async function scores(id) {
    const c = typeof contestById !== 'undefined' ? contestById.get(id) : null;
    const [raw, pairs] = await Promise.all([
      remote ? Profile.dbCall('contestScores/' + id) : (read(LOCAL_S, {})[id] || {}),
      c && c.format === 'swiss' ? allPairs(id).catch(() => []) : null,
    ]);
    const rows = standings(rowsOf(raw), pairs);
    const mine = rows.some(r => r.me);
    regMap().set(id, mine);
    return rows;
  }

  // Tất cả contest kèm bảng điểm đã xếp hạng (dùng chung cho huy chương, lịch sử, top 3), đệm 60 giây
  async function overview(fresh = false) {
    if (!fresh && medalCache && Date.now() - medalCache.at < 60000) return medalCache.data;
    const contests = await list();
    const swiss = contests.some(c => c.format === 'swiss');
    const [all, prs] = contests.length ? await Promise.all([
      remote ? Profile.dbCall('contestScores') : read(LOCAL_S, {}),
      swiss ? (remote ? Profile.dbCall('contestPairs') : read(LOCAL_P, {})).catch(() => ({})) : {},
    ]) : [{}, {}];
    const data = { contests, board: {} };
    for (const c of contests) data.board[c.id] = standings(rowsOf(all && all[c.id]), c.format === 'swiss' ? parsePairs(prs && prs[c.id]) : null);
    medalCache = { at: Date.now(), data };
    return data;
  }

  // Huy chương của mọi người chơi: uid → [{ id, name, end, place, pts, total }] (chỉ contest đã chốt kết quả)
  async function medals(fresh = false) {
    const { contests, board } = await overview(fresh);
    const data = {};
    for (const c of contests.filter(c => isFinal(c))) {
      const rows = board[c.id];
      for (const r of rows) {
        if (!r.medal) continue;
        (data[r.uid] = data[r.uid] || []).push({ id: c.id, name: c.name, end: c.end, place: r.medal, pts: r.pts, total: rows.length });
      }
    }
    for (const k in data) data[k].sort((a, b) => b.end - a.end);
    return data;
  }

  // Mọi contest một người chơi đã đăng ký, mới nhất trước: [{ id, name, start, end, phase, final, place, total, pts, games, wins, draws, losses, medal }]
  async function history(uid, fresh = false) {
    const { contests, board } = await overview(fresh);
    const out = [];
    for (const c of contests) {
      const rows = board[c.id];
      const r = rows.find(x => x.uid === uid);
      if (!r) continue;
      const final = isFinal(c);
      out.push({
        id: c.id, name: c.name, start: c.start, end: c.end, phase: phase(c), final,
        place: r.place, total: rows.length, pts: r.pts, games: r.games, wins: r.wins, draws: r.draws, losses: r.losses,
        medal: final ? r.medal : 0,
      });
    }
    return out.sort((a, b) => b.end - a.end);
  }

  // Top 3 (đã có huy chương) của các contest đã chốt: id → [{ uid, name, place, pts }]
  async function winners(fresh = false) {
    const { contests, board } = await overview(fresh);
    const out = {};
    for (const c of contests.filter(c => isFinal(c))) out[c.id] = board[c.id].filter(r => r.medal).map(r => ({ uid: r.uid, name: r.name, place: r.medal, pts: r.pts }));
    return out;
  }

  const count = list => [1, 2, 3].map(p => (list || []).filter(m => m.place === p).length);

  // Cộng điểm cho một ván vừa xong (score: 1 thắng, 0.5 hòa, 0 thua).
  // Chỉ tính ván bắt đầu trong giờ contest và kết thúc trước hạn gia hạn.
  // Trả về { pts, name } ngay để hiện trong hộp kết quả; việc ghi lên máy chủ chạy nền.
  // Hệ Thuỵ Sĩ: ván thuộc vòng của lúc bắt đầu ván; ghi kết quả vòng trước rồi mới cộng điểm.
  // Arena có thưởng chuỗi thắng: điểm thật sự (2 hay 4) chỉ biết sau khi đọc dòng điểm, nên hộp kết quả đoán theo chuỗi đã biết.
  function record(c, score, startedAt, code = null) {
    const t = Date.now();
    if (!startedAt || startedAt < c.start || startedAt > c.end || t > c.end + GRACE) return null;
    const uid = Profile.uid(); // chốt người chơi ngay lúc ván kết thúc, phòng khi đổi tài khoản trước khi ghi xong
    const k = roundOf(c, startedAt);
    const res = code || (score === 1 ? 'w' : score === 0 ? 'l' : 'd');
    if (c.format === 'swiss' && k >= 0) localRes.set(`${c.id}/${k}/${uid}`, res); // biết ngay là đã xong vòng, kể cả khi chưa ghi xong lên máy chủ
    queue = queue.then(async () => {
      if (c.format === 'swiss' && k >= 0 && !(await setRes(c.id, k, uid, res))) return; // vòng này đã có kết quả
      await bump(c.id, uid, score, c.streak);
    }).catch(() => {});
    medalCache = null;
    const hot = score === 1 && c.streak && (lastStreak.get(c.id + uid) || 0) >= STREAK_FROM - 1;
    lastStreak.set(c.id + uid, score === 1 ? (lastStreak.get(c.id + uid) || 0) + 1 : 0);
    return { pts: score === 1 ? (hot ? 4 : 2) : score === 0 ? 0 : 1, name: c.name, hot };
  }
  const lastStreak = new Map();
  const localRes = new Map(); // 'contest/vòng/uid' → kết quả vòng đã có trên máy này // chuỗi thắng đã biết trên máy này (chỉ để hiện "+4" ngay trong hộp kết quả)

  async function bump(id, uid, score, streakOn = false) {
    const key = score === 1 ? 'wins' : score === 0 ? 'losses' : 'draws';
    const next = r => {
      const n = { wins: int(r.wins), draws: int(r.draws), losses: int(r.losses) };
      n[key]++;
      const streak = score === 1 ? int(r.streak) + 1 : 0;
      const bonus = int(r.bonus) + (streakOn && score === 1 && int(r.streak) >= STREAK_FROM - 1 ? 1 : 0);
      if (score === 1) lastStreak.set(id + uid, streak); else lastStreak.set(id + uid, 0);
      return { ...n, games: n.wins + n.draws + n.losses, pts: 2 * n.wins + n.draws + 2 * bonus, streak, bonus };
    };
    if (remote) {
      const path = `contestScores/${id}/${uid}`;
      for (let attempt = 0; attempt < 2; attempt++) {
        const row = await Profile.dbCall(path);
        if (!row) return; // chưa đăng ký contest này thì không có điểm
        const gap = Number(row.last) ? MIN_GAP + 1000 - (Date.now() - Number(row.last)) : 0;
        if (gap > 0) await wait(gap);
        try { await Profile.dbCall(path, 'PATCH', { ...next(row), last: { '.sv': 'timestamp' } }); return; }
        catch (e) { if (attempt) throw e; await wait(MIN_GAP + 1000); }
      }
    } else {
      const all = read(LOCAL_S, {});
      const row = all[id] && all[id][uid];
      if (!row) return;
      Object.assign(row, next(row), { last: Date.now() });
      write(LOCAL_S, all);
    }
  }

  // ----- Hệ Thuỵ Sĩ -----

  function parsePairs(raw) {
    const out = [];
    for (const [k, v] of Object.entries(raw || {})) {
      if (!v || typeof v.p !== 'string') continue;
      out[Number(k)] = { pairs: v.p ? v.p.split(',').map(x => x.split(':')).filter(x => x.length === 2) : [], bye: typeof v.bye === 'string' ? v.bye : '' };
    }
    return out.filter(Boolean);
  }
  async function allPairs(id) {
    return parsePairs(remote ? await Profile.dbCall('contestPairs/' + id) : read(LOCAL_P, {})[id]);
  }

  // Ghép vòng mới (xác định: cùng dữ liệu thì máy nào cũng ra cùng kết quả). Xếp theo điểm → Buchholz → tên,
  // người cao nhất chưa ghép gặp người kế tiếp chưa từng gặp; lẻ người: người thấp nhất chưa từng được miễn đấu ngồi ngoài.
  function pairRound(rows, past) {
    const met = new Set(), hadBye = new Set();
    for (const rd of past) {
      for (const [a, b] of rd.pairs) { met.add(a + ':' + b); met.add(b + ':' + a); }
      if (rd.bye) hadBye.add(rd.bye);
    }
    const order = standings(rows.map(r => ({ ...r })), past).map(r => r.uid);
    let bye = '';
    if (order.length % 2) {
      for (let i = order.length - 1; i >= 0; i--) if (!hadBye.has(order[i])) { bye = order[i]; break; }
      if (!bye) bye = order[order.length - 1];
      order.splice(order.indexOf(bye), 1);
    }
    const pairs = [];
    const left = order.slice();
    while (left.length) {
      const a = left.shift();
      let j = left.findIndex(b => !met.has(a + ':' + b));
      if (j < 0) j = 0; // ai cũng gặp rồi: đành gặp lại người gần điểm nhất
      pairs.push([a, left.splice(j, 1)[0]]);
    }
    return { pairs, bye };
  }

  // Lấy (hoặc tạo) bảng ghép vòng k kèm kết quả đã ghi: { pairs, bye, res: { uid: code } }
  // create = false: chỉ xem (bảng điểm), chưa ai ghép thì trả về null
  async function swissRound(c, k, create = true) {
    const path = `contestPairs/${c.id}/${k}`;
    let row = remote ? await Profile.dbCall(path) : (read(LOCAL_P, {})[c.id] || {})[k];
    if (!row && !create) return null;
    if (!row) {
      const [raw, past] = await Promise.all([remote ? Profile.dbCall('contestScores/' + c.id) : (read(LOCAL_S, {})[c.id] || {}), allPairs(c.id)]);
      const { pairs, bye } = pairRound(rowsOf(raw), past.slice(0, k));
      const fresh = { p: pairs.map(x => x.join(':')).join(','), at: Date.now() };
      if (bye) fresh.bye = bye;
      if (remote) {
        try { await Profile.dbCall(path, 'PUT', { ...fresh, at: { '.sv': 'timestamp' } }); }
        catch {} // máy khác vừa ghép trước: đọc lại bảng của họ
        row = await Profile.dbCall(path) || fresh;
      } else {
        const all = read(LOCAL_P, {});
        (all[c.id] = all[c.id] || {})[k] = row = fresh;
        write(LOCAL_P, all);
      }
    }
    const [parsed] = parsePairs({ 0: row });
    const res = { ...((remote ? await Profile.dbCall(`contestRes/${c.id}/${k}`) : (read(LOCAL_R, {})[c.id] || {})[k]) || {}) };
    for (const [key, v] of localRes) {
      const [id, rk, uid] = key.split('/');
      if (id === c.id && Number(rk) === k && !res[uid]) res[uid] = v;
    }
    return { ...parsed, res };
  }

  // Ghi kết quả vòng k của mình (một lần duy nhất). Trả về false nếu đã có.
  async function setRes(id, k, uid, code) {
    const path = `contestRes/${id}/${k}/${uid}`;
    if (remote) {
      if (await Profile.dbCall(path)) return false;
      await Profile.dbCall(path, 'PUT', code);
      return true;
    }
    const all = read(LOCAL_R, {});
    const r = ((all[id] = all[id] || {})[k] = all[id][k] || {});
    if (r[uid]) return false;
    r[uid] = code;
    write(LOCAL_R, all);
    return true;
  }

  // Thắng không cần đấu: được miễn đấu (bye) hoặc đối thủ vắng mặt cả vòng
  function freeWin(c, k, code) {
    return record(c, 1, Math.max(c.start, roundStart(c, k)) + 1, code);
  }

  return { TCS, TC_TEXT, LABELS, maxGameMs, roundOf, roundStart, roundLen, swissRound, freeWin, pairRound,
    phase, isFinal, list, create, update, medalTable, stats, remove, join, unjoin, registered, scores, medals, history, winners, count, record, MAX_SPAN, GRACE };
})();
