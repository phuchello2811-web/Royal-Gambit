// Giao diện: vẽ bàn cờ, kéo thả quân, hiệu ứng, đăng nhập, rank, Elo và bảng xếp hạng.

// Kiểm tra các file đã được cập nhật đủ chưa (tránh lỗi âm thầm khi trộn file cũ và mới)
if (typeof Profile === 'undefined' || !Profile.BOT_ELO || typeof Online === 'undefined' || !Online.oppElo || !document.getElementById('placeModal') ||
    !Profile.isAdmin || !document.getElementById('adminModal') || !document.getElementById('adminNote') ||
    !Online.findMatch || typeof Contest === 'undefined' || !Profile.dbCall || !document.getElementById('contestModal') ||
    !Contest.medals || !Online.startedAt || typeof Learn === 'undefined' || !Learn.enter || !document.getElementById('contestBanner') ||
    !document.getElementById('learnHome')) {
  throw new Error('Thiếu file mới: hãy thay đủ index.html, app.js, profile.js, online.js, contest.js, lessons.js, learn.js, sound.js, style.css rồi bấm Ctrl+F5');
}

const MIN_RANKED_PLIES = 4; // ván ngắn hơn 4 nước (tính cả hai bên) không tính rank/Elo
const BOT_ELO = Profile.BOT_ELO; // Elo của máy theo độ khó
const CUSTOM_ELO_MIN = 1350, CUSTOM_ELO_MAX = 3190; // khoảng UCI_Elo của Stockfish
const clampCustomElo = v => Math.max(CUSTOM_ELO_MIN, Math.min(CUSTOM_ELO_MAX, Math.round((Number(v) || 2000) / 10) * 10));
BOT_ELO[5] = clampCustomElo(Profile.prefs().customElo);
const COLOR_NAME = { w: 'Trắng', b: 'Đen' };
const LEVEL_NAME = { 1: 'Dễ', 2: 'Trung bình', 3: 'Khó', 4: 'Stockfish 19', 5: 'Elo tuỳ chỉnh' };
const REASONS = {
  checkmate: 'Chiếu hết',
  stalemate: 'Hết nước đi (pat)',
  fifty: 'Luật 50 nước',
  repetition: 'Lặp lại thế cờ 3 lần',
  insufficient: 'Không đủ quân để chiếu hết',
};
const THEMES = [
  ['green', 'Xanh lá', '#ebecd0', '#739552'],
  ['brown', 'Gỗ', '#f0d9b5', '#b58863'],
  ['blue', 'Xanh dương', '#dee3e6', '#8ca2ad'],
  ['purple', 'Tím', '#efe6f7', '#9479b8'],
  ['night', 'Đêm', '#9fa8b5', '#4f5b6c'],
  ['marble', 'Cẩm thạch', '#e8e6e1', '#7a7a7a'],
  ['red', 'Đỏ', '#f5d6d0', '#b3544a'],
  ['emerald', 'Ngọc lục', '#d4f0e0', '#2e7d5b'],
  ['wood', 'Gỗ tối', '#e8c9a0', '#8b5a2b'],
  ['gradient', 'Gradient', 'linear-gradient(135deg,#667eea,#764ba2)', 'linear-gradient(135deg,#f093fb,#f5576c)'],
  ['sunset', 'Hoàng hôn', 'linear-gradient(160deg,#ff9a3c,#e85d04)', 'linear-gradient(160deg,#7209b7,#240046)'],
  ['ocean', 'Đại dương', 'linear-gradient(145deg,#00f5d4,#00bbf9)', 'linear-gradient(145deg,#0096c7,#023e8a)'],
  // Bàn có hoạ tiết vẽ liền cả bàn (style.css: --tex-*), hợp với 5 bộ quân vẽ riêng cùng tên
  ['frost', 'Băng giá', '#f2faff', '#5b8fc0', true],
  ['lava', 'Dung nham', '#d4bc9f', '#2c1a15', true],
  ['gilded', 'Hoàng kim', '#f4e7c3', '#22222c', true],
  ['moss', 'Rừng rêu', '#efe6c4', '#4c7a32', true],
  ['cosmos', 'Thiên hà', '#d6ccf5', '#24185a', true],
  ['neon', 'Neon', '#2a1f6a', '#0b0722', true], // gradient chảy + viền toả sáng, hợp bộ quân Neon
];

// Skin quân cờ. Skin có `true` là bộ quân SVG riêng (pieces/<skin>/, tạo bằng: node tools/make-skins.js hoặc tools/make-art-skins.js),
// các skin còn lại dùng bộ gốc kèm bộ lọc màu trong style.css
const PIECE_SKINS = [
  ['default', 'Mặc định'],
  ['royal', 'Hoàng gia', true],
  ['crystal', 'Pha lê', true],
  ['walnut', 'Gỗ khắc', true],
  ['jewel', 'Ngọc', true],
  ['cyber', 'Cyber', true],
  // Bộ quân vẽ riêng: tinh thể băng / lửa / hào quang / lá / vành sao sau lưng quân (node tools/make-art-skins.js)
  ['ice', 'Băng giá', true],
  ['fire', 'Hỏa ngục', true],
  ['gold', 'Hoàng kim', true],
  ['forest', 'Rừng thiêng', true],
  ['galaxy', 'Thiên hà', true],
  ['neon', 'Neon', true], // vẽ từ đầu: ống đèn neon (node tools/make-neon-skin.js)
];
// Skin cũ đã bỏ → bộ gần nhất (người chơi đã chọn trước đây không bị mất quân)
const OLD_SKINS = { mono: 'default', soft: 'default' };
const pieceSkin = () => { const k = Profile.prefs().pieces || 'default'; return OLD_SKINS[k] || (PIECE_SKINS.some(s => s[0] === k) ? k : 'default'); };
const SVG_SKINS = new Set(PIECE_SKINS.filter(s => s[2]).map(s => s[0]));
// Bộ đôi hợp nhau: bấm một lần đổi cả bàn và quân
const SKIN_COMBOS = [
  ['Neon', 'neon', 'neon'],
  ['Băng giá', 'frost', 'ice'],
  ['Hỏa ngục', 'lava', 'fire'],
  ['Hoàng kim', 'gilded', 'gold'],
  ['Rừng thiêng', 'moss', 'forest'],
  ['Thiên hà', 'cosmos', 'galaxy'],
];
// Tải sẵn 12 quân của bộ vừa chọn: không bị nháy khi vẽ bàn, và có sẵn cho lúc mất mạng
const preloadSkin = key => {
  if (!SVG_SKINS.has(key)) return;
  for (const c of 'wb') for (const t of 'KQRBNP') new Image().src = skinSrc(key, c + t);
};
const GLOW_BOARDS = new Set(['gradient', 'sunset', 'ocean', 'neon']); // bàn gradient có viền toả sáng (style.css)

const game = new Chess();
const $ = id => document.getElementById(id);
const boardEl = $('board');

let selected = -1;      // ô đang chọn
let selectedMoves = []; // các nước hợp lệ của quân đang chọn
let flipped = false;
let aiColor = $('mode').value; // 'w' | 'b' | 'none'
let gameLevel = Number($('level').value);
let thinking = false;
let gameId = 0;         // để bỏ qua kết quả AI của ván cũ
let mode = 'play';      // 'play' (máy / 2 người) | 'online' | 'learn'
let hint = null;        // {from, to}: nước gợi ý đang tô sáng
let marks = new Set();  // ô được đánh dấu bằng chuột phải
let playResult = null;  // xin thua ở chế độ Chơi: { winner, reason, score }
let ratedDone = false;  // ván hiện tại đã xử lý kết quả chưa
let quietResult = false;
let assisted = false;   // ván với máy có dùng Gợi ý / Đi lại thì không tính Elo
let practice = false;   // ván tập từ Thư viện (bắt đầu từ khai cuộc / thế tàn cuộc): không tính Elo
let awaitingStart = false; // đã chọn máy / màu / thời gian nhưng chưa bấm "Bắt đầu ván": máy chưa đi, chưa cho đi quân
// Ván tập (Thư viện, Nhật ký) và câu đố tự bắt đầu, không cần bấm nút
const waitingStart = () => awaitingStart && mode === 'play' && !practice && !(typeof Puzzles !== 'undefined' && Puzzles.isActive());
let seenMove = null, seenLen = 0; // để nhận ra nước mới cần hiệu ứng
let skipAnim = false;   // nước vừa đi bằng kéo thả thì không cần trượt
let viewPly = null;     // null = đang ở thế cờ live; số = đang xem lại sau N nước
let redoStack = [];     // các nước đã undo, dùng cho "Đi tiếp"
let gameReview = null;  // bản phân tích kiểu chess.com của ván trên bàn (xem phần "Phân tích ván")
let showEval = true;    // hiện thanh đánh giá
let drag = null;
const contestById = new Map(); // tra contest theo id (kể cả khi đang chơi ván contest)
// Tự ghép cặp contest (xem phần "Contest: tự ghép cặp" ở cuối file)
const AUTO_NEXT = 8000; // ván contest xong bao lâu thì tự tìm ván tiếp
const Auto = {
  mine: [],          // contest sắp / đang diễn ra mà mình đã đăng ký
  paused: new Set(), // contest người chơi đã tạm dừng tự ghép
  running: null,     // contest đang tự ghép / đang đấu
  doneAt: 0,         // lúc ván contest vừa xong
  retryAt: 0,        // tìm lỗi (mạng...) thì chờ tới lúc này mới thử lại
  swiss: new Map(),  // Hệ Thuỵ Sĩ: contest id → { k: vòng, phase: 'idle'|'search'|'done', note, opp, searchAt, busy, retryAt }
};
const SWISS_WAIT = 5 * 60000;     // Hệ Thuỵ Sĩ: chờ đối thủ tới 5 phút sau giờ bắt đầu vòng…
const SWISS_MIN_WAIT = 3 * 60000; // …và ít nhất 3 phút kể từ lúc mình vào, quá hạn thì được xử thắng

const ART_SKINS = new Set(['ice', 'fire', 'gold', 'forest', 'galaxy']);
const lowWarned = { w: false, b: false };
const skinSrc = (skin, p) => SVG_SKINS.has(skin) ? `pieces/${skin}/${p}.svg` : `pieces/${p}.svg`;
const pieceSrc = p => skinSrc(pieceSkin(), p);
const disp = i => flipped ? 63 - i : i; // vị trí hiển thị của ô i
const rowCol = i => [disp(i) >> 3, disp(i) & 7];

// ---------------- Vẽ bàn cờ ----------------

function boardAt(ply) {
  let g;
  try { g = new Chess(game.startFen || undefined); } catch { g = new Chess(); }
  const n = Math.max(0, Math.min(ply, game.history.length));
  for (let i = 0; i < n; i++) {
    const m = game.history[i].move;
    if (!m) break;
    if (!g.move({ from: m.from, to: m.to, promotion: m.promotion || undefined })) break;
  }
  return g;
}

function isLiveView() {
  return viewPly == null || viewPly >= game.history.length;
}

function setViewPly(ply) {
  const before = isLiveView() ? game.history.length : viewPly;
  if (ply == null || ply >= game.history.length) viewPly = null;
  else viewPly = Math.max(0, ply);
  const now = isLiveView() ? game.history.length : viewPly;
  // Xem lại / phân tích: lùi hoặc tiến tới nước nào thì phát tiếng của nước đó (đi, ăn quân, chiếu, hết ván)
  if (now !== before && now > 0) {
    const h = game.history[now - 1];
    const san = (h && h.san) || '';
    try { Sound.play(/#/.test(san) ? 'end' : /\+/.test(san) ? 'check' : h && h.move && h.move.captured ? 'capture' : 'move'); } catch {}
  }
  render();
}

function render() {
  const h = game.history;
  // Nước mới (mình hoặc đối thủ) → về live
  const latest = h.length ? h[h.length - 1].move : null;
  const isNew = latest && latest !== seenMove && h.length === seenLen + 1;
  if (isNew) {
    viewPly = null;
    seenMove = latest;
    seenLen = h.length;
  } else if (isLiveView()) {
    seenMove = latest;
    seenLen = h.length;
  }

  const live = isLiveView();
  const vg = live ? game : boardAt(viewPly);
  const last = live
    ? latest
    : (viewPly > 0 && h[viewPly - 1] ? h[viewPly - 1].move : null);

  const checkSq = vg.inCheck() ? vg.kingSquare(vg.turn) : -1;
  const targets = live ? new Map(selectedMoves.map(m => [m.to, m])) : new Map();
  const deco = mode === 'learn' ? Learn.deco() : null; // { stars, ok, bad, focus }: tô ô cho bài học
  const stars = deco ? deco.stars : new Set();
  // Đang có bản phân tích: hiện biểu tượng loại nước (!!, ??, ★…) ở ô đích của nước đang xem
  const rv = activeReview();
  const rvPly = live ? h.length : viewPly;
  const badge = rv && rvPly > 0 && rvPly <= rv.upto ? { sq: h[rvPly - 1].move.to, id: rv.cls[rvPly - 1] } : null;

  // Chỉ cập nhật ô nào thay đổi (trước đây dựng lại cả 64 ô mỗi lần bấm → giật trên điện thoại)
  const tilt = String(applyTilt());
  const rebuild = boardEl.children.length !== 64 || boardEl.dataset.flip !== String(flipped) || boardEl.dataset.tilt !== tilt;
  if (rebuild) {
    // Bật/tắt bàn nghiêng 3D (hoặc đổi sang chế độ không nghiêng): Safari giữ lớp 3D cũ của ô / quân nên bàn vẫn
    // nghiêng dù đã tắt. Dựng lại các ô và ép trình duyệt vẽ lại cả khối bàn cờ.
    if (boardEl.dataset.tilt && boardEl.dataset.tilt !== tilt) {
      const wrap = boardEl.parentElement;
      wrap.style.display = 'none';
      void wrap.offsetHeight;
      wrap.style.display = '';
    }
    boardEl.innerHTML = '';
    boardEl.dataset.flip = String(flipped);
    boardEl.dataset.tilt = tilt;
  }
  for (let k = 0; k < 64; k++) {
    const i = flipped ? 63 - k : k;
    const r = i >> 3, c = i & 7;
    let cls = 'sq ' + ((r + c) % 2 ? 'dark' : 'light');
    if (live && i === selected) cls += ' selected';
    if (last && (i === last.from || i === last.to)) cls += ' last';
    if (i === checkSq) cls += ' check';
    if (live && (i === preFrom || (premove && (i === premove.from || i === premove.to)))) cls += ' pre';
    if (live && marks.has(i)) cls += ' marked';
    if (targets.has(i)) cls += targets.get(i).captured ? ' capture' : ' target';
    if (live && hint && (i === hint.from || i === hint.to)) cls += ' hint';
    if (deco) {
      if (deco.focus.has(i)) cls += ' focus';
      if (deco.ok.has(i)) cls += ' tap-ok';
      if (deco.bad.has(i)) cls += ' tap-bad';
    }
    const p = vg.board[i];
    const dragging = !!(p && drag && drag.moved && drag.from === i);
    const bdg = badge && badge.sq === i ? badge.id : '';
    const content = (p ? pieceSrc(p) : '') + (stars.has(i) ? '*' : '') + (bdg ? '#' + bdg : '');
    const sq = rebuild ? document.createElement('div') : boardEl.children[k];
    if (sq.className !== cls) sq.className = cls;
    if (rebuild || sq.dataset.c !== content) {
      sq.dataset.c = content;
      sq.textContent = '';
      if (p) {
        const img = document.createElement('img');
        img.className = 'piece';
        img.src = pieceSrc(p);
        img.alt = '';
        img.draggable = false;
        sq.appendChild(img);
      }
      if (stars.has(i)) sq.insertAdjacentHTML('beforeend', '<span class="star">★</span>');
      if (bdg) sq.insertAdjacentHTML('beforeend', clsBadge(bdg, 'mv-badge'));
      if ((k & 7) === 0) sq.insertAdjacentHTML('beforeend', `<span class="coord rank">${8 - r}</span>`);
      if (k >= 56) sq.insertAdjacentHTML('beforeend', `<span class="coord file">${'abcdefgh'[c]}</span>`);
    }
    const img = p ? sq.querySelector('.piece') : null;
    if (img && img.classList.contains('dragging') !== dragging) img.classList.toggle('dragging', dragging);
    if (rebuild) boardEl.appendChild(sq);
  }

  if (isNew) {
    if (!skipAnim && Profile.prefs().anim !== false) animate(last);
    const over = game.isGameOver();
    Sound.play(over ? 'end' : game.inCheck() ? 'check' : last.captured ? 'capture' : 'move');
  }
  skipAnim = false;
  premoveFlush();

  renderStatus();
  renderMoves();
  renderPlayers();
  const sans = h.map(x => x.san).join(' ');
  renderEval(live ? null : vg, `${game.startFen}|${sans}|${live ? 'L' : viewPly}|${flipped}|${rv ? rv.upto : ''}`);
  renderReviewBox();
  const solving = mode === 'play' && typeof Puzzles !== 'undefined' && Puzzles.isActive();
  if (document.body.dataset.puzzle !== (solving ? 'on' : '')) document.body.dataset.puzzle = solving ? 'on' : '';
  if ($('copyPgnAn')) $('copyPgnAn').hidden = !rv;
  renderEngine(vg);
  renderArrows(rv, rvPly);
  autosave();
  renderOpening(live ? h.length : viewPly, sans);
  clockSync(isNew ? last : null);
  renderSetup();
  renderOnlineLobby();
  checkResult();
}

// Tên khai cuộc theo các nước đầu của ván (openings.js); chỉ khi ván bắt đầu từ thế chuẩn
let openingKey = '';
function renderOpening(ply, sans = '') {
  const el = $('openingName');
  if (!el) return;
  const puzzle = typeof Puzzles !== 'undefined' && Puzzles.isActive();
  const ok = (mode === 'play' || mode === 'online') && !puzzle && typeof OPENING_BOOK !== 'undefined' && game.startFen === START_FEN;
  const key = `${ok}|${ply}|${sans}`;
  if (key === openingKey) return;
  openingKey = key;
  const o = ok ? OPENING_BOOK.name(game.history.slice(0, ply).map(x => x.san)) : null;
  el.hidden = !o;
  if (!o) return;
  el.innerHTML = '<svg class="ic"><use href="#i-library"/></svg><span><b></b><small></small></span>';
  el.querySelector('b').textContent = o.vi;
  el.querySelector('small').textContent = o.en;
  el.title = `Khai cuộc: ${o.vi} (${o.en})`;
}

// ---------------- Đồng hồ cờ (đấu với máy / 2 người cùng máy) ----------------
// Đồng hồ Trắng chạy sau nước đầu tiên của Trắng. Hết giờ thì thua, trừ khi đối phương chỉ còn Vua (hòa).
const CLOCK_LOW = 20000;
let clock = null; // { base, inc, w, b, turn, at }: at = lúc bắt đầu đếm lượt hiện tại (0 = đang dừng)

function clockSetting() {
  const v = $('clockSel') ? $('clockSel').value : 'none';
  if (!v || v === 'none') return null;
  const [base, inc] = v.split('+').map(Number);
  return { base: base * 1000, inc: (inc || 0) * 1000 };
}
function clockReset() {
  const c = clockSetting();
  clock = c && mode === 'play' ? { ...c, w: c.base, b: c.base, turn: game.turn, at: 0 } : null;
  renderClocks();
}
function clockOff() { clock = null; renderClocks(); }
const clockLeft = c => !clock ? 0 : Math.max(0, clock[c] - (clock.at && clock.turn === c ? Date.now() - clock.at : 0));
const clockOver = () => !!playResult || game.isGameOver();

function clockSync(moved) {
  if (!clock || mode !== 'play') return;
  const now = Date.now();
  if (moved) {
    const by = moved.piece[0];
    if (clock.at) clock[by] = clockLeft(by) + clock.inc;
  } else if (clock.at && clock.turn !== game.turn) {
    clock[clock.turn] = clockLeft(clock.turn); // đi lại / đi tiếp: chốt giờ bên vừa đếm
  }
  if (clockOver()) {
    if (clock.at) clock[clock.turn] = clockLeft(clock.turn);
    clock.at = 0;
  } else if (moved || clock.at) {
    clock.turn = game.turn;
    clock.at = now;
  }
  renderClocks();
}

function fmtClock(ms) {
  if (ms < 10000) return (Math.floor(ms / 100) / 10).toFixed(1);
  const t = Math.ceil(ms / 1000);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

// Ván Online có đồng hồ: online.js tự đếm giờ, ở đây chỉ vẽ (Online.clock() → { left(c), running(c) } hoặc null)
function renderClocks() {
  const puzzle = typeof Puzzles !== 'undefined' && Puzzles.isActive();
  const oc = mode === 'online' && typeof Online !== 'undefined' && Online.clock ? Online.clock() : null;
  const bottom = flipped ? 'b' : 'w';
  for (const [pos, c] of [['bottom', bottom], ['top', opposite(bottom)]]) {
    const el = $(pos + 'Clock');
    if (!el) continue;
    el.hidden = mode === 'online' ? !oc : !clock || mode !== 'play' || puzzle;
    if (el.hidden) continue;
    const left = oc ? oc.left(c) : clockLeft(c);
    const txt = fmtClock(left);
    if (el.textContent !== txt) el.textContent = txt; // đồng hồ vẽ 10 lần/giây nhưng chữ thường chỉ đổi mỗi giây
    el.classList.toggle('running', oc ? oc.running(c) : !!clock.at && clock.turn === c);
    el.classList.toggle('low', left < CLOCK_LOW);
    // Báo một lần khi đồng hồ của mình xuống dưới mức thấp (cộng giờ lên lại thì báo lại được)
    const mine = oc ? typeof Online !== 'undefined' && c === Online.myColor() : c !== aiColor;
    if (left >= CLOCK_LOW) lowWarned[c] = false;
    else if (left > 0 && mine && !lowWarned[c] && (oc ? oc.running(c) : !!clock.at && clock.turn === c)) { lowWarned[c] = true; Sound.play('low'); }
    el.classList.toggle('flag', left <= 0);
  }
}

// ---------------- Bảng cài đặt ván: đấu máy / 2 người ----------------
// Các ô select #mode, #level, #clockSel (ẩn) vẫn là nơi lưu lựa chọn; các nút bên dưới chỉ điều khiển chúng.
const BOTS = [
  { level: 1, name: 'Tốt Con', piece: 'P', desc: 'Mới tập chơi, hay đi nước ngẫu hứng' },
  { level: 2, name: 'Mã Chiến', piece: 'N', desc: 'Biết chiến thuật, ít khi bỏ quân' },
  { level: 3, name: 'Hậu Đen', piece: 'Q', desc: 'Stockfish mạnh, hiếm khi sai' },
  { level: 4, name: 'Stockfish 19', piece: 'K', desc: 'Toàn lực Stockfish 19, gần như bất bại' },
  // Tự chọn Elo bằng thanh kéo (1350–3190); thắng / thua tính Elo theo đúng mức đã chọn
  { level: 5, name: 'Stockfish tuỳ chỉnh', piece: 'B', desc: 'Tự chọn Elo 1350–3190 · có tính Elo' },
];
const botOf = lv => BOTS.find(b => b.level === Number(lv)) || BOTS[1];
const TIME_CONTROLS = [
  ['none', '∞', 'Không giới hạn'], ['60+0', '1', 'Bullet'], ['180+2', '3+2', 'Blitz'],
  ['300+0', '5', 'Blitz'], ['600+0', '10', 'Rapid'], ['900+10', '15+10', 'Rapid'],
];
const TC_ICON = { 'Không giới hạn': ['i-hourglass', 'free'], Bullet: ['i-bullet', 'bullet'], Blitz: ['i-bolt', 'blitz'], Rapid: ['i-stopwatch', 'rapid'] };
let colorPick = (Profile.prefs().colorPick) || 'w';

function pickBotSide() {
  const c = colorPick === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : colorPick;
  return c === 'w' ? 'b' : 'w'; // giá trị #mode = màu của máy
}
function setSelect(id, value) {
  const el = $(id);
  if (!el || el.value === value) return false;
  el.value = value;
  el.dispatchEvent(new Event('change'));
  return true;
}

// Ô chọn thời gian dạng thẻ (∞ Không giới hạn, 1 Bullet, 3+2 Blitz…): dùng cho bảng đấu máy và sảnh Online
function buildTcGrid(grid, list, pick) {
  for (const [v, big, small] of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tc-chip';
    btn.dataset.v = v;
    const [icon, kind] = TC_ICON[small] || ['i-clock', 'free'];
    btn.classList.add(kind);
    btn.innerHTML = `<span class="tc-top"><svg class="ic tc-ic"><use href="#${icon}"/></svg><b>${big}</b></span><small>${small}</small>`;
    btn.addEventListener('click', () => pick(v));
    grid.appendChild(btn);
  }
}

function buildSetup() {
  const cards = $('botCards');
  if (!cards || cards.children.length) return;
  for (const b of BOTS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bot-card';
    btn.dataset.level = b.level;
    btn.innerHTML = `<span class="bot-av lv${b.level}"><img src="${pieceSrc('b' + b.piece)}" alt=""></span>
      <span class="bot-meta"><b>${b.name}</b><small>${b.desc}</small></span><span class="bot-elo">${BOT_ELO[b.level]}</span>`;
    btn.addEventListener('click', () => { if (!setSelect('level', String(b.level))) renderSetup(); });
    cards.appendChild(btn);
  }
  buildTcGrid($('tcGrid'), TIME_CONTROLS, v => { if (!setSelect('clockSel', v)) renderSetup(); });
  for (const btn of document.querySelectorAll('#oppSeg button')) {
    btn.addEventListener('click', () => setSelect('mode', btn.dataset.opp === 'human' ? 'none' : pickBotSide()));
  }
  for (const btn of document.querySelectorAll('#varSeg button')) {
    btn.addEventListener('click', () => { Profile.setPref('variant', btn.dataset.v); renderSetup(); });
  }
  for (const btn of document.querySelectorAll('#colorSeg button')) {
    btn.addEventListener('click', () => {
      colorPick = btn.dataset.c;
      Profile.setPref('colorPick', colorPick);
      if (!setSelect('mode', pickBotSide())) renderSetup();
    });
  }
}

const gameLive = () => mode === 'play' && !waitingStart() && !game.isGameOver() && !playResult;
// Bàn phân tích: ván / thế cờ mở từ Nhật ký (Xem lại, Xem phân tích, Nhập PGN / FEN) – không phải ván đang đấu
// (history.js đặt aiColor = 'none', practice = true, ratedDone = true; ván 2 người / ván tập Thư viện có ratedDone = false)
const analysisBoard = () => mode === 'play' && aiColor === 'none' && practice && ratedDone;

function renderSetup() {
  if (!$('botSetup')) return;
  buildSetup();
  const human = $('mode').value === 'none';
  const puzzle = typeof Puzzles !== 'undefined' && Puzzles.isActive();
  const live = gameLive();
  for (const b of document.querySelectorAll('#oppSeg button')) b.classList.toggle('on', (b.dataset.opp === 'human') === human);
  for (const b of document.querySelectorAll('#botCards .bot-card')) b.classList.toggle('on', b.dataset.level === $('level').value);
  const custom = !human && $('level').value === '5';
  $('customEloRow').hidden = !custom;
  if (custom) { $('customElo').value = BOT_ELO[5]; $('customEloVal').textContent = BOT_ELO[5]; }
  for (const b of document.querySelectorAll('#colorSeg button')) b.classList.toggle('on', b.dataset.c === colorPick);
  for (const b of document.querySelectorAll('#varSeg button')) b.classList.toggle('on', b.dataset.v === variantPick());
  for (const b of document.querySelectorAll('#tcGrid .tc-chip')) b.classList.toggle('on', b.dataset.v === $('clockSel').value);
  $('botCards').hidden = human;
  $('colorRow').hidden = human;
  $('botSetup').hidden = live || puzzle;
  $('botLive').hidden = !live || puzzle;
  $('newGameText').textContent = live ? 'Ván mới' : 'Bắt đầu ván';
  if (live) {
    const tc = TIME_CONTROLS.find(t => t[0] === ($('clockSel').value || 'none'));
    const timeText = !tc || tc[0] === 'none' ? 'không giới hạn thời gian' : `${tc[2]} ${tc[1]}`;
    if (aiColor === 'none') {
      $('liveTitle').textContent = '2 người cùng máy' + (game.c960 ? ' · Cờ 960' : '');
      $('liveSub').textContent = `Thay phiên nhau đi · ${timeText}`;
      setAvatar($('liveAvatar'), { pieceAv: true }, 'w');
    } else {
      const b = botOf(gameLevel);
      $('liveTitle').textContent = `Đang đấu với ${b.name} · ${BOT_ELO[gameLevel]} Elo`;
      $('liveSub').textContent = `Bạn cầm ${COLOR_NAME[opposite(aiColor)]} · ${timeText}` + (game.c960 ? ' · Cờ 960' : '') + (practice ? ' · ván tập' : '');
      setAvatar($('liveAvatar'), { bot: true, botPiece: b.piece }, 'b');
    }
  }
}

// Sảnh Online: rank và Elo của mình, chọn màu khi tạo phòng
function renderOnlineLobby() {
  const box = $('olMe');
  if (!box || mode !== 'online') return;
  const me = Profile.me();
  const r = Profile.rankOf(me.exp);
  box.innerHTML = `${rankMedalOnly(r)}<span style="color:${r.color}">${r.name}</span><b>${me.elo}</b>`;
  for (const b of document.querySelectorAll('#hostSeg button')) b.classList.toggle('on', b.dataset.c === $('hostColor').value);
  for (const b of document.querySelectorAll('#hostVarSeg button')) b.classList.toggle('on', b.dataset.v === (Profile.prefs().hostVariant === '960' ? '960' : 'std'));
  if (typeof Friends !== 'undefined') Friends.maybeRender();
  for (const b of document.querySelectorAll('#olTcGrid .tc-chip')) b.classList.toggle('on', b.dataset.v === Online.pickedTc());
}
for (const b of document.querySelectorAll('#hostSeg button')) {
  b.addEventListener('click', () => { $('hostColor').value = b.dataset.c; renderOnlineLobby(); });
}
for (const b of document.querySelectorAll('#hostVarSeg button')) {
  b.addEventListener('click', () => { Profile.setPref('hostVariant', b.dataset.v); renderOnlineLobby(); });
}
// Biến thể của ván với máy / 2 người: 'std' (cờ thường) hoặc '960' (Fischer Random)
const variantPick = () => (Profile.prefs().variant === '960' ? '960' : 'std');
// Thanh kéo Elo của máy tuỳ chỉnh: chỉ đổi được trước khi bắt đầu ván (đang đánh thì bảng chọn ẩn đi), nên Elo dùng để
// tính điểm luôn là Elo của máy lúc bắt đầu ván
if ($('customElo')) {
  $('customElo').min = CUSTOM_ELO_MIN;
  $('customElo').max = CUSTOM_ELO_MAX;
  $('customElo').addEventListener('input', e => {
    const v = clampCustomElo(e.target.value);
    BOT_ELO[5] = v;
    $('customEloVal').textContent = v;
    const card = document.querySelector('#botCards .bot-card[data-level="5"] .bot-elo');
    if (card) card.textContent = v;
    renderRatedNote();
    renderPlayers();
  });
  $('customElo').addEventListener('change', e => Profile.setPref('customElo', clampCustomElo(e.target.value)));
}
// Chọn thời gian ván Online (cùng kiểu thẻ với bảng đấu máy, nhớ lựa chọn)
if ($('olTcGrid')) buildTcGrid($('olTcGrid'), TIME_CONTROLS.filter(t => Online.TCS.includes(t[0])), v => { Profile.setPref('onlineTc', v); renderOnlineLobby(); });

function onlyKing(color) {
  return game.board.every(p => !p || p[0] !== color || p[1] === 'K');
}

setInterval(() => {
  if (!clock || !clock.at || mode !== 'play') return;
  if (clockOver()) { clockSync(null); return; }
  const c = clock.turn;
  if (clockLeft(c) > 0) { renderClocks(); return; }
  clock[c] = 0;
  clock.at = 0;
  gameId++;          // bỏ nước máy đang tính dở
  thinking = false;
  const human = aiColor === 'none' ? null : opposite(aiColor);
  const draw = onlyKing(opposite(c));
  $('promo').hidden = true;
  playResult = draw
    ? { winner: null, reason: `${COLOR_NAME[c]} hết giờ nhưng ${COLOR_NAME[opposite(c)]} không đủ quân chiếu hết`, score: human ? 0.5 : null }
    : { winner: opposite(c), reason: `${COLOR_NAME[c]} hết giờ`, score: human ? (opposite(c) === human ? 1 : 0) : null };
  render();
}, 100);

// Thanh đánh giá: ước lượng nhanh bằng hàm đánh giá của ai.js (vật chất + vị trí, có xét chuỗi ăn quân).
// Chỉ hiện khi XEM LẠI / PHÂN TÍCH ván đã xong (mọi chế độ, mọi người kể cả admin). Đang đánh (với máy, 2 người, Online,
// Thư viện "Tập với máy") thì ẩn để không thành công cụ gợi ý; khi học cờ cũng ẩn (CSS).
let evalKey = '';
let lastEval = { g: null, key: '' }; // để bảng phân tích Stockfish vẽ lại thanh đánh giá khi có điểm mới
function renderEval(g, key = '') {
  lastEval = { g, key };
  const bar = $('evalBar');
  if (!bar || bar.hidden || (mode !== 'play' && mode !== 'online') || typeof quiesce !== 'function') { evalKey = ''; return; }
  const puzzle = typeof Puzzles !== 'undefined' && Puzzles.isActive && Puzzles.isActive();
  bar.classList.toggle('off', !!puzzle); // đang giải câu đố: không lộ đáp án
  if (puzzle) { evalKey = ''; return; }
  // Thanh chỉ hiện khi xem lại / phân tích ván đã xong (đang lùi xem các nước, Stockfish đang phân tích hoặc đã có bản
  // phân tích). Ở sảnh chờ và trong lúc đang đánh thì ẩn với mọi người, kể cả admin (vẫn giữ chỗ để bàn cờ không co giãn).
  // Bàn phân tích (ván mở từ Nhật ký): luôn hiện.
  const over = mode === 'online' ? !Online.inGame() : !!playResult || game.isGameOver();
  const reviewing = analysisBoard() || (over && game.history.length > 0 && (!isLiveView() || !!coachRun || !!activeReview()));
  bar.classList.toggle('concealed', !reviewing);
  if (!reviewing) { evalKey = ''; return; }
  const eng = engineEvalFor(g || game); // bảng phân tích Stockfish 19 đang chạy cho thế cờ này
  if (key) key += '|' + (eng ? `${eng.depth}:${eng.cp}` : '');
  if (key && key === evalKey) return; // thế cờ không đổi (chỉ chọn quân…): giữ kết quả cũ
  evalKey = key;
  if (!g) g = game; // quiesce đi thử rồi hoàn tác (_apply/_undo) nên không làm đổi ván đang chơi
  let white, label;
  const st = g.status();
  const rv = activeReview(), rvPly = isLiveView() ? game.history.length : viewPly;
  const rvCp = rv && rvPly <= rv.upto ? rv.evals[rvPly] : null;
  if (st === 'playing' && eng && (rvCp == null || eng.depth >= 12)) { // điểm Stockfish 19 của bảng phân tích trực tiếp
    white = Math.abs(eng.cp) >= 9000 ? (eng.cp > 0 ? 100 : 0) : 100 / (1 + Math.pow(10, -eng.cp / 400));
    label = fmtEval(eng.cp).replace(/^[+−]/, '');
  } else if (st === 'playing' && rvCp != null) { // điểm Stockfish lúc phân tích ván (chính xác hơn ước lượng nhanh)
    white = Math.abs(rvCp) >= 9000 ? (rvCp > 0 ? 100 : 0) : 100 / (1 + Math.pow(10, -rvCp / 400));
    label = fmtEval(rvCp).replace(/^[+−]/, '');
  } else if (st === 'checkmate') {
    white = g.turn === 'w' ? 0 : 100;
    label = g.turn === 'w' ? '0-1' : '1-0';
  } else if (st !== 'playing') {
    white = 50;
    label = '½';
  } else {
    let cp = quiesce(g, -MATE, MATE, 0);
    if (g.turn === 'b') cp = -cp;
    white = 100 / (1 + Math.pow(10, -cp / 400));
    const pawns = Math.abs(cp) / 100;
    label = pawns < 0.05 ? '0.0' : (pawns >= 10 ? Math.round(pawns) : pawns.toFixed(1));
  }
  white = Math.max(4, Math.min(96, white));
  if (label === '1-0') white = 100;
  if (label === '0-1') white = 0;
  const flip = flipped;
  bar.classList.toggle('flipped', flip);
  $('evalWhite').style.flex = white;
  $('evalBlack').style.flex = 100 - white;
  const lab = $('evalLabel');
  lab.textContent = label;
  const whiteAhead = white >= 50;
  lab.className = 'eval-label ' + (whiteAhead ? 'w' : 'b');
  bar.title = `Đánh giá thế cờ (ước lượng): ${whiteAhead ? 'Trắng' : 'Đen'} ${label === '0.0' ? 'cân bằng' : label}`;
}

// ---------------- Bảng phân tích Stockfish 19 trực tiếp (chỉ admin) ----------------
// Bật ở khung "Stockfish 19" (hoặc phím A): điểm, độ sâu và 3 biến tốt nhất của thế cờ đang xem (kể cả khi lùi xem lại),
// mũi tên xanh dương chỉ nước tốt nhất, thanh đánh giá dùng điểm Stockfish; chọn 1 / 3 / 5 biến, nút Đe doạ.
// Chỉ admin (kể cả chủ web) thấy khung này, kể cả trong lúc đánh Online. Tắt khi giải câu đố / học cờ.
const ENGINE_IDLE = { key: '', fen: '', depth: 0, lines: [], done: false, g: null, san: null, threat: null };
let engineLive = ENGINE_IDLE;
let engineTimer = 0;
const engineOn = () => !!Profile.prefs().engine;
const engineMultiPV = () => [1, 3, 5].includes(Profile.prefs().engineLines) ? Profile.prefs().engineLines : 3;
const engineThreatOn = () => !!Profile.prefs().engineThreat && Profile.isAdmin();

function engineState() {
  if (!Profile.isAdmin()) return 'hidden'; // chỉ admin (kể cả chủ web)
  if (mode === 'online') return 'ok'; // xem được cả trong lúc đang đánh Online
  if (mode !== 'play') return 'hidden';
  if (typeof Puzzles !== 'undefined' && Puzzles.isActive()) return 'puzzle';
  return 'ok';
}

// Điểm Stockfish (góc nhìn Trắng) của thế cờ g nếu bảng phân tích đang chạy đúng thế này
function engineEvalFor(g) {
  const L = engineLive;
  if (!L.g || !L.lines.length || (L.depth < 6 && !L.done) || g.fen() !== L.fen) return null;
  return { cp: L.g.turn === 'w' ? L.lines[0].cp : -L.lines[0].cp, depth: L.depth };
}

function renderEngine(vg) {
  const card = $('engineCard');
  if (!card) return;
  const st = engineState(), on = engineOn();
  card.hidden = st === 'hidden';
  const tg = $('engineToggle');
  tg.classList.toggle('on', on);
  tg.setAttribute('aria-checked', String(on));
  const body = $('engineBody');
  const opts = $('engineOpts');
  opts.hidden = !on || st !== 'ok';
  for (const b of opts.querySelectorAll('#engineMulti button')) b.classList.toggle('on', Number(b.dataset.n) === engineMultiPV());
  $('engineThreat').classList.toggle('on', engineThreatOn());
  if (!on || st !== 'ok') {
    if (engineLive.fen) { if (typeof Engine !== 'undefined' && Engine.stopAnalysis) Engine.stopAnalysis(); engineLive = ENGINE_IDLE; }
    $('engineDepth').textContent = '';
    body.hidden = !on || st === 'hidden';
    const note = st === 'puzzle' ? '<p class="engine-note">Tạm tắt khi đang giải câu đố.</p>' : '';
    if (body.dataset.note !== st) { body.dataset.note = st; setHtml(body, note); }
    return;
  }
  body.hidden = false;
  body.dataset.note = '';
  const fen = (vg || game).fen();
  const multipv = engineMultiPV(), threat = engineThreatOn();
  const key = `${fen}|${multipv}|${threat}`;
  if (key !== engineLive.key) {
    const L = engineLive = { key, fen, depth: 0, lines: [], done: false, g: new Chess(fen), san: new Map(), threat: null };
    if (L.g.status() === 'playing' && typeof Engine !== 'undefined' && Engine.analyse) {
      // Đe doạ: cho đối thủ đi thêm một nước ngay lúc này (đổi lượt đi trong FEN) xem họ muốn đi gì.
      // Đang bị chiếu thì không có "đe doạ" (thế đổi lượt sẽ không hợp lệ). Tính nhanh trước rồi mới tới biến chính.
      if (threat && !L.g.inCheck()) {
        const p = fen.split(' ');
        p[1] = p[1] === 'w' ? 'b' : 'w';
        p[3] = '-';
        const T = L.threat = { fen: p.join(' '), san: new Map(), lines: null };
        T.g = new Chess(T.fen);
        Engine.analyse(T.fen, { depth: 14, movetime: 1200, multipv: 1, tag: 'threat' })
          .then(ls => { if (engineLive === L) { T.lines = ls || []; scheduleEngine(); } })
          .catch(() => {});
      }
      Engine.analyse(fen, { multipv, onInfo: i => { if (engineLive === L) { L.depth = i.depth; L.lines = i.lines; scheduleEngine(); } } })
        .then(ls => { if (engineLive !== L) return; if (ls && ls.length) L.lines = ls; L.done = true; scheduleEngine(); })
        .catch(() => {});
    } else L.done = true;
  }
  renderEngineBody();
}

// Biến chính (UCI) → SAN có số nước, tối đa 10 nước nửa
function engineSan(L, pv) {
  const k = pv.join(' ');
  if (L.san.has(k)) return L.san.get(k);
  const t = new Chess(L.fen), out = [];
  for (const u of pv.slice(0, 10)) {
    const from = sqIndex(u.slice(0, 2)), to = sqIndex(u.slice(2, 4)), promo = u[4] ? u[4].toUpperCase() : undefined;
    const no = t.fullmove, white = t.turn === 'w';
    if (!t.move({ from, to, promotion: promo })) break;
    const san = t.history[t.history.length - 1].san;
    out.push(white ? `${no}. ${san}` : out.length ? san : `${no}… ${san}`);
  }
  const s = out.join(' ');
  L.san.set(k, s);
  return s;
}

// Chỉ ghi vào DOM khi nội dung thật sự đổi (mỗi lần ghi làm trình duyệt tính lại bố cục và bộ dịch quét lại chữ)
function setHtml(el, html) { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } }
function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

function renderEngineBody() {
  const el = $('engineBody'), L = engineLive;
  if (!L.g) return;
  const st = L.g.status();
  if (st !== 'playing') {
    setText($('engineDepth'), '');
    setHtml(el, `<p class="engine-note">${st === 'checkmate' ? 'Chiếu hết' : 'Ván hòa'}</p>`);
    return;
  }
  setText($('engineDepth'), L.depth ? `độ sâu ${L.depth}` : '');
  if (!L.lines.length) { setHtml(el, '<p class="engine-note"><span class="spinner"></span>Đang tính…</p>'); return; }
  setHtml(el, L.lines.map(l => {
    const w = L.g.turn === 'w' ? l.cp : -l.cp;
    return `<div class="engine-line"><span class="engine-ev ${w >= 0 ? 'w' : 'b'}">${fmtEval(w)}</span><span class="engine-pv">${escapeHtml(engineSan(L, l.pv))}</span></div>`;
  }).join('') + (L.threat ? `<div class="engine-line threat"><span class="engine-ev t">Đe doạ</span><span class="engine-pv">${
    !L.threat.lines ? '<span class="muted">đang tính…</span>' : L.threat.lines.length ? escapeHtml(engineSan(L.threat, L.threat.lines[0].pv.slice(0, 4))) : '—'}</span></div>` : ''));
}

// Stockfish báo điểm rất dày (mỗi độ sâu, mỗi biến): gom lại vẽ ~4 lần / giây
function scheduleEngine() {
  if (engineTimer) return;
  engineTimer = setTimeout(() => {
    engineTimer = 0;
    renderEngineBody();
    renderEval(lastEval.g, lastEval.key);
    renderArrows(activeReview(), isLiveView() ? game.history.length : viewPly);
  }, 250);
}

function toggleEngine() {
  if ($('engineCard').hidden) return;
  Profile.setPref('engine', !engineOn());
  render();
}

// Trượt quân từ ô cũ sang ô mới (và Xe khi nhập thành)
const CAN_TRANSLATE = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('translate', '1px 1px');
function animate(m) {
  const slide = (from, to) => {
    const img = boardEl.children[disp(to)].querySelector('.piece');
    if (!img) return;
    const [fr, fc] = rowCol(from), [tr, tc] = rowCol(to);
    img.classList.add('moving');
    img.style.transition = 'none';
    // Dùng thuộc tính `translate` (tính theo mặt bàn) thay cho transform: ở góc nhìn nghiêng 3D quân đã xoay đứng lên,
    // trượt bằng transform sẽ đi theo trục đã xoay nên quân "chìm" xuống dưới bàn trong lúc trượt
    if (CAN_TRANSLATE) img.style.translate = `${(fc - tc) * 100}% ${(fr - tr) * 100}%`;
    else img.style.transform = `translate(${(fc - tc) * 100}%, ${(fr - tr) * 100}%)`;
    img.getBoundingClientRect(); // ép trình duyệt áp vị trí đầu
    img.style.transition = '';
    img.style.translate = '';
    img.style.transform = '';
    img.addEventListener('transitionend', () => img.classList.remove('moving'), { once: true });
  };
  slide(m.from, m.kingTo != null ? m.kingTo : m.to);
  if (m.rookFrom != null) slide(m.rookFrom, m.rookTo); // nhập thành (cả Cờ 960: Xe có thể đứng bất kỳ đâu)
  else if (m.flag === 'castleK') slide(m.to + 1, m.to - 1);
  else if (m.flag === 'castleQ') slide(m.to - 2, m.to + 1);
}

function renderStatus() {
  const el = $('status');
  el.className = 'status';
  const custom = mode === 'learn' ? Learn.status() : mode === 'online' ? Online.status() : null;
  if (custom) {
    el.textContent = custom.cls === 'thinking' ? custom.text.replace(/…$/, '') : custom.text; // dấu chấm động do CSS thêm
    if (custom.cls) el.classList.add(custom.cls);
    return;
  }
  const s = game.status();
  el.dataset.turn = '';
  if (playResult) {
    el.textContent = playResult.winner ? `${playResult.reason} – ${COLOR_NAME[playResult.winner]} thắng` : `Hòa – ${playResult.reason}`;
    el.classList.add('over');
  } else if (s === 'checkmate') {
    el.textContent = `Chiếu hết! ${COLOR_NAME[opposite(game.turn)]} thắng`;
    el.classList.add('over');
  } else if (s !== 'playing') {
    el.textContent = 'Hòa – ' + REASONS[s].toLowerCase();
    el.classList.add('over');
  } else if (thinking) {
    el.textContent = 'Máy đang suy nghĩ';
    el.classList.add('thinking');
  } else {
    el.textContent = `Lượt ${COLOR_NAME[game.turn]} đi` + (game.inCheck() ? ' – đang bị chiếu!' : '');
    el.dataset.turn = game.turn;
    if (game.inCheck()) el.classList.add('in-check');
  }
}

let movesKey = '';
function renderMoves() {
  const box = $('moves');
  const h = game.history;
  const live = isLiveView();
  const focus = live ? h.length : viewPly;
  const rv = activeReview();
  const key = `${live}|${focus}|${h.map(x => x.san).join(' ')}|${rv ? rv.cls.join('') + rv.upto : ''}`;
  if (key === movesKey && box.childElementCount) return;
  movesKey = key;
  box.innerHTML = '';
  if (!h.length) box.innerHTML = '<p class="empty">Chưa có nước đi nào</p>';
  for (let i = 0; i < h.length; i += 2) {
    const row = document.createElement('div');
    row.className = 'move-row';
    row.innerHTML = `<span class="num">${i / 2 + 1}.</span><span class="mv"></span><span class="mv"></span>`;
    const addMv = (el, ply) => {
      if (ply >= h.length) return;
      el.textContent = h[ply].san;
      if (rv && ply < rv.upto) el.insertAdjacentHTML('afterbegin', clsBadge(rv.cls[ply], 'sm'));
      el.dataset.ply = String(ply + 1); // xem sau nước ply+1
      if (focus === ply + 1) el.classList.add('viewing');
      if (live && ply >= h.length - 2) el.classList.add('current');
      el.addEventListener('click', () => setViewPly(ply + 1));
    };
    addMv(row.children[1], i);
    if (h[i + 1]) addMv(row.children[2], i + 1);
    box.appendChild(row);
  }
  if (live) box.scrollTop = box.scrollHeight;
  const vh = $('viewHint');
  if (vh) vh.hidden = live || !h.length;
  // nút điều hướng
  const atStart = !h.length || (viewPly != null && viewPly <= 0);
  const atEnd = live;
  const setDis = (id, on) => { const b = $(id); if (b) b.disabled = on; };
  setDis('navStart', !h.length || (viewPly != null && viewPly <= 0));
  setDis('navPrev', !h.length || (viewPly != null && viewPly <= 0));
  setDis('navNext', atEnd);
  setDis('navEnd', atEnd);
  setDis('navLive', atEnd);
}

// Thông tin người chơi ở mỗi bên bàn cờ
function playerInfo(c) {
  if (mode === 'online') return Online.player(c);
  if (mode === 'play' && aiColor !== 'none') {
    if (c === aiColor) { const b = botOf(gameLevel); return { name: `${b.name} · Máy`, rank: null, elo: BOT_ELO[gameLevel], bot: true, botPiece: b.piece }; }
    const me = Profile.me();
    return { name: me.name, rank: Profile.rankOf(me.exp), elo: me.elo, photo: me.photo, me: true, title: me.title || '', uid: Profile.uid() };
  }
  return { name: 'Người chơi ' + COLOR_NAME[c], rank: null, pieceAv: true };
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function titleBadge(title) {
  const t = escapeHtml(String(title || '').trim().toUpperCase()); // danh hiệu có thể do đối thủ Online tự gửi tới
  if (!t) return '';
  return `<span class="title-badge" title="Danh hiệu ${t}">${t}</span>`;
}
// Tên kèm danh hiệu phía trước. Nhãn Admin / Chủ web chỉ hiện trong trang hồ sơ (và bảng quản trị).
function nameHtml(name, title) {
  return (title ? titleBadge(title) + ' ' : '') + escapeHtml(name);
}
function displayName(name, title) {
  const t = String(title || '').trim().toUpperCase();
  return t ? `${t} ${name}` : name;
}

function avatarColor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 45% 42%)`;
}

// Khung avatar (ảnh trong img/frames/): [mã, tên, màu quầng sáng, mô tả, đuôi file nếu không phải svg]
const FRAMES = [
  ['crown', 'Vương Miện', '#c9a24f', 'Vương miện vàng, khăn nhung đỏ và ruy băng ngà', 'webp'],
  ['dragon', 'Long Hỏa', '#c8452f', 'Rồng đỏ uốn quanh khung giữa mây và ruy băng vàng', 'webp'],
  ['frost', 'Băng Tinh', '#7fbfff', 'Bông tuyết, cụm tinh thể băng và ruy băng sương giá', 'webp'],
  ['neon', 'Ánh Neon', '#c77dff', 'Viền kim loại, ống đèn hồng xanh và pha lê', 'webp'],
  ['galaxy', 'Thiên Hà', '#9d8cff', 'Hành tinh có vành, trăng khuyết vàng và thiên hà xoắn', 'webp'],
  ['forest', 'Cổ Thụ', '#9dbb73', 'Dây leo, lá xanh, hoa trắng và đèn lồng ấm', 'webp'],
  ['thunder', 'Lôi Thần', '#7fb2ff', 'Gai vàng, tia sét xanh và mây giông', 'webp'],
  ['checker', 'Kỳ Vương', '#d9a95a', 'Ô cờ đen vàng, ruy băng vàng cùng Vua và Mã', 'webp'],
  ['gambit', 'Royal Gambit', '#e6c9a0', 'Ô cờ đen trắng, ruy băng, vương miện cùng Vua và Mã', 'webp'],
];
const frameInfo = k => FRAMES.find(f => f[0] === k);
// Quầng sáng rộng hơn avatar bao nhiêu % ở mỗi khung (đo trên ảnh): mép quầng phải khuất dưới viền, nếu không phần giữa lộ thành mảng tối
const GLOW_INSET = { crown: 5, dragon: 6, frost: 2, neon: 4, galaxy: 2, forest: 5, thunder: 5, checker: 7, gambit: 6 };
function applyFrame(el, key) {
  const f = frameInfo(key);
  for (const old of el.querySelectorAll(':scope > .av-frame, :scope > .av-glow')) old.remove();
  el.classList.toggle('framed', !!f);
  if (!f) return;
  const glow = document.createElement('span');
  glow.className = 'av-glow';
  glow.style.setProperty('--fg', f[2]);
  glow.style.inset = `-${GLOW_INSET[f[0]] || 0}%`;
  const img = document.createElement('img');
  img.className = 'av-frame';
  img.src = `img/frames/${f[0]}.${f[4] || 'svg'}?v=10`; // đổi số khi vẽ lại khung, để trình duyệt không dùng ảnh cũ
  img.alt = '';
  // Không tải được ảnh khung (chưa đẩy thư mục img/frames lên web, mất mạng lần đầu…): bỏ khung, không để lộ icon ảnh vỡ
  img.onerror = () => {
    if (!img.isConnected) return;
    console.warn('Không tải được khung avatar:', img.src);
    applyFrame(el, '');
  };
  el.append(glow, img);
}
// Khung mới tải về (hoặc vừa bị thu hồi): cập nhật mọi avatar đang hiện, khỏi phải vẽ lại cả trang
function refreshShownFrames() {
  for (const el of document.querySelectorAll('.avatar[data-uid]')) applyFrame(el, Profile.frameOf(el.dataset.uid));
}

function setAvatar(el, info, c) {
  el.innerHTML = '';
  el.className = el.className.replace(/ ?(bot|piece-av|photo|framed)\b/g, '');
  el.style.background = '';
  if (info.uid) el.dataset.uid = info.uid; else delete el.dataset.uid;
  const frameKey = info.frame != null ? info.frame : Profile.frameOf(info.uid);
  if (info.photo) {
    // Có ảnh đại diện đã tải lên
    el.classList.add('photo');
    const img = document.createElement('img');
    img.src = info.photo;
    img.alt = '';
    el.appendChild(img);
  } else if (info.bot) {
    // Máy: hiện quân Mã
    el.classList.add('bot');
    const img = document.createElement('img');
    img.src = pieceSrc((c || 'w') + (info.botPiece || 'N'));
    img.alt = '';
    el.appendChild(img);
  } else if (info.pieceAv || (info.rank == null && !info.me && !info.elo && /^Người chơi/.test(info.name || ''))) {
    // 2 người cùng máy / chờ online: quân Vua trắng / đen theo màu bên
    el.classList.add('piece-av');
    const img = document.createElement('img');
    img.src = pieceSrc((c || 'w') + 'K');
    img.alt = '';
    el.appendChild(img);
  } else {
    // Tài khoản thật không có avatar → chữ cái đầu tên
    const name = (info.name || '').trim();
    el.textContent = (name[0] || '?').toUpperCase();
    el.style.background = avatarColor(name || '?');
  }
  applyFrame(el, frameKey);
}

const playerCache = {}; // top / bottom: chỉ vẽ lại khi thông tin người chơi đổi
function renderPlayers() {
  const capturedBy = { w: [], b: [] };
  for (const { move } of game.history) {
    if (move.captured) capturedBy[move.piece[0]].push(move.captured);
  }
  const order = 'QRBNP';
  const value = { Q: 9, R: 5, B: 3, N: 3, P: 1 };
  const material = { w: 0, b: 0 };
  for (const c of ['w', 'b']) {
    capturedBy[c].sort((a, b) => order.indexOf(a[1]) - order.indexOf(b[1]));
    material[c] = capturedBy[c].reduce((s, p) => s + value[p[1]], 0);
  }
  const fill = (pos, c) => {
    const info = playerInfo(c);
    const slot = playerCache[pos] || (playerCache[pos] = {});
    const skin = document.body.dataset.pieces || '';
    const infoKey = [c, skin, info.frame != null ? info.frame : Profile.frameOf(info.uid), info.name, info.title, info.rank && info.rank.text, info.rank && info.rank.color, info.elo, info.bot, info.botPiece, info.pieceAv, info.me].join('|');
    if (slot.info !== infoKey || slot.photo !== info.photo) {
      slot.info = infoKey;
      slot.photo = info.photo;
      $(pos + 'Name').innerHTML = nameHtml(info.name, info.title);
      const ratingEl = $(pos + 'Rating');
      if (info.rank) {
        ratingEl.innerHTML = `<span class="player-rank">${rankMedalOnly(info.rank)}<span style="color:${info.rank.color}">${info.rank.text}</span></span>`
          + (info.elo != null ? ` · ${info.elo} Elo` : '');
      } else {
        ratingEl.textContent = info.elo != null ? `(${info.elo} Elo)` : '';
        ratingEl.style.color = '';
      }
      setAvatar($(pos + 'Avatar'), info, c);
    }
    const diff = material[c] - material[opposite(c)];
    const capKey = skin + '|' + capturedBy[c].join(',') + '|' + diff;
    if (slot.cap !== capKey) {
      slot.cap = capKey;
      const box = $(pos + 'Captured');
      box.innerHTML = '';
      let prev = '';
      for (const p of capturedBy[c]) {
        const img = document.createElement('img');
        // Bộ quân vẽ có lửa, lá, tinh thể sau lưng: ở cỡ 20px thành một cụm không đọc được, nên dùng hình gọn
        img.src = ART_SKINS.has(skin) ? `pieces/${p}.svg` : pieceSrc(p);
        img.alt = '';
        if (p[1] !== prev) img.className = 'group';
        prev = p[1];
        box.appendChild(img);
      }
      if (diff > 0) box.insertAdjacentHTML('beforeend', `<b>+${diff}</b>`);
    }
    $(pos + 'Player').classList.toggle('active', game.turn === c && !game.isGameOver() && !playResult && mode !== 'learn');
  };
  const bottom = flipped ? 'b' : 'w';
  fill('bottom', bottom);
  fill('top', opposite(bottom));
}

function renderHeader() {
  const me = Profile.me();
  $('meName').innerHTML = nameHtml(me.name, me.title);
  const rank = Profile.rankOf(me.exp);
  const medal = rankMedalOnly(rank);
  // Nút Rank: ngôi sao như bản gốc (không dùng huy hiệu tròn)
  const iconEl = $('meRankIcon');
  if (iconEl) iconEl.innerHTML = `<svg class="ic rank-star-ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2 3 6.5 7 .9-5.1 4.8 1.3 7-6.2-3.4-6.2 3.4 1.3-7L2 9.4l7-.9L12 2Z"/></svg>`;
  const badgeEl = $('meRankBadge');
  if (badgeEl) badgeEl.innerHTML = medal;
  const ratingEl = $('meRating');
  if (ratingEl) ratingEl.innerHTML = Profile.isGuest() ? '<span class="me-rank-line">Chế độ khách</span>'
    : `<span class="me-rank-line"><span style="color:${rank.color}">${rank.text}</span></span> · ${me.elo} Elo`;
  const rankBtn = $('rankBtn');
  if (rankBtn) rankBtn.title = `${rank.name} · ${me.elo} Elo`;
  setAvatar($('meAvatar'), { name: me.name, photo: me.photo, me: true, uid: Profile.uid() }, 'w');
  document.body.dataset.board = Profile.prefs().board;
  document.body.dataset.pieces = pieceSkin();
  preloadSkin(pieceSkin());
  document.body.dataset.coords = Profile.prefs().coords === false ? 'off' : 'on';
  document.body.dataset.dots = Profile.prefs().dots === false ? 'off' : 'on';
  const view = boardView();
  document.body.dataset.relief = view === 'flat' ? 'off' : 'on'; // bàn cờ nổi 3D (mặc định bật)
  document.body.dataset.tilt = view === 'tilt' ? 'on' : 'off';    // góc nhìn nghiêng 3D (mặc định tắt), luôn kèm khung nổi
  applyTilt();
  // Chủ web và admin thấy tab Admin (admin có mute chat, cấp danh hiệu và thông báo toàn web); admin có nút Gợi ý Stockfish 19 khi đấu với máy
  const staff = Profile.isAdmin();
  $('adminTab').hidden = !staff;
  if ($('keyEngine')) $('keyEngine').hidden = !Profile.isAdmin(); // phím A (bảng phân tích): chỉ admin
}

// ---------------- Mũi tên trên bàn cờ ----------------
// Mũi tên người chơi vẽ (chuột phải kéo) và mũi tên xanh "nước tốt nhất" khi xem lại bản phân tích.
const OFF_BY_DEFAULT = new Set(['autoQueen', 'tilt']); // các tuỳ chọn trong Cài đặt mặc định tắt
let arrowLayer = null, arrowKey = '', bestArrow = { key: '', move: null };
let boardGlow = null; // quầng sáng của bàn toả sáng (CSS .board-glow), đặt đúng chỗ bàn cờ cùng lúc với lớp mũi tên

function arrowSVG(from, to, color, w) {
  const c = i => { const [r, col] = rowCol(i); return [col + 0.5, r + 0.5]; };
  const [x1, y1] = c(from), [x2, y2] = c(to);
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  if (!len) return '';
  const ux = dx / len, uy = dy / len, head = 0.42, hw = w * 2.3;
  const bx = x2 - ux * head, by = y2 - uy * head;          // gốc đầu mũi tên
  const sx = x1 + ux * 0.28, sy = y1 + uy * 0.28;          // bắt đầu cách tâm ô một chút
  const px = -uy, py = ux;
  const pts = [[sx + px * w / 2, sy + py * w / 2], [bx + px * w / 2, by + py * w / 2], [bx + px * hw / 2, by + py * hw / 2], [x2, y2],
    [bx - px * hw / 2, by - py * hw / 2], [bx - px * w / 2, by - py * w / 2], [sx - px * w / 2, sy - py * w / 2]];
  return `<polygon points="${pts.map(p => p.map(v => v.toFixed(3)).join(',')).join(' ')}" fill="${color}"/>`;
}

function renderArrows(rv, rvPly) {
  if (!arrowLayer) {
    arrowLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrowLayer.setAttribute('class', 'arrow-layer');
    arrowLayer.setAttribute('viewBox', '0 0 8 8');
    arrowLayer.setAttribute('aria-hidden', 'true');
    boardEl.parentElement.appendChild(arrowLayer);
    boardGlow = document.createElement('div');
    boardGlow.className = 'board-glow';
    boardGlow.setAttribute('aria-hidden', 'true');
    boardEl.parentElement.insertBefore(boardGlow, boardEl); // trước bàn cờ: vẽ phía dưới bàn
  }
  // Nước tốt nhất ở thế trước nước đang xem (bản phân tích): tính lại từ SAN, nhớ kết quả
  let best = null;
  const san = rv && rvPly > 0 && rvPly <= rv.upto ? rv.best[rvPly - 1] : '';
  if (san) {
    const k = `${rv.startFen}|${rvPly}|${san}`;
    if (bestArrow.key !== k) {
      const g = boardAt(rvPly - 1), legal = g.legalMoves(), want = san.replace(/[+#]/g, '');
      bestArrow = { key: k, move: legal.find(m => g._san(m, legal) === want) || null };
    }
    best = bestArrow.move;
  }
  const user = [...marks].filter(x => typeof x === 'string').map(x => x.split('>').map(Number));
  // Nước tốt nhất của bảng phân tích Stockfish 19 (luôn ứng với thế cờ đang xem, xem renderEngine)
  const eu = engineLive.lines.length && (engineLive.depth >= 6 || engineLive.done) ? engineLive.lines[0].move : '';
  const eng = eu ? [sqIndex(eu.slice(0, 2)), sqIndex(eu.slice(2, 4))] : null;
  const tu = engineLive.threat && engineLive.threat.lines && engineLive.threat.lines.length ? engineLive.threat.lines[0].move : '';
  const thr = tu ? [sqIndex(tu.slice(0, 2)), sqIndex(tu.slice(2, 4))] : null; // đe doạ của đối thủ (mũi tên đỏ)
  const key = `${flipped}|${best ? best.from + '-' + best.to : ''}|${eng ? eng.join('-') : ''}|${thr ? thr.join('-') : ''}|${user.map(a => a.join('-')).join(',')}`;
  // Khớp vị trí với bàn cờ (bàn nằm cạnh thanh đánh giá trong .board-wrap)
  const box = { left: boardEl.offsetLeft + 'px', top: boardEl.offsetTop + 'px', width: boardEl.offsetWidth + 'px', height: boardEl.offsetHeight + 'px' };
  Object.assign(arrowLayer.style, box);
  Object.assign(boardGlow.style, box);
  if (key === arrowKey) return;
  arrowKey = key;
  arrowLayer.innerHTML = (best ? arrowSVG(best.from, best.to, '#81b64cd9', 0.2) : '')
    + (eng && !(best && best.from === eng[0] && best.to === eng[1]) ? arrowSVG(eng[0], eng[1], '#4d9cffcc', 0.2) : '')
    + (thr ? arrowSVG(thr[0], thr[1], '#e2533fc0', 0.16) : '') + user.map(([a, b]) => arrowSVG(a, b, '#f0a024d0', 0.17)).join('');
}
window.addEventListener('resize', () => { if (arrowLayer) renderArrows(activeReview(), isLiveView() ? game.history.length : viewPly); });

// ---------------- Tự lưu ván đang dở ----------------
// Ván đấu máy / 2 người / ván tập đang đánh được lưu sau mỗi nước; tải lại trang hay tắt trình duyệt rồi vào lại
// thì ván được khôi phục (ván tính Elo vẫn tính Elo, nên không "thoát hiểm" bằng cách tải lại trang được).
const savedKey = () => 'rg-saved-game:' + (Profile.uid() || 'guest');
let savedSig = null;
function autosave() {
  if (!entered) return;
  const puzzle = typeof Puzzles !== 'undefined' && Puzzles.isActive();
  const live = mode === 'play' && !puzzle && !ratedDone && game.history.length > 0 && !game.isGameOver() && !playResult;
  const sig = live ? `${game.startFen}|${game.history.map(h => h.san).join(' ')}|${aiColor}|${gameLevel}|${assisted}|${practice}` : '';
  if (sig === savedSig) return;
  savedSig = sig;
  try {
    if (!live) { localStorage.removeItem(savedKey()); return; }
    localStorage.setItem(savedKey(), JSON.stringify({
      at: Date.now(), startFen: game.startFen,
      moves: game.history.map(h => sqName(h.move.from) + sqName(h.move.to) + (h.move.promotion || '')),
      aiColor, level: gameLevel, elo: BOT_ELO[gameLevel], practice, assisted, flipped,
      clock: clock ? { base: clock.base, inc: clock.inc, w: clockLeft('w'), b: clockLeft('b') } : null,
    }));
  } catch {}
}

let restoringGame = false;
function restoreSavedGame() {
  restoringGame = true;
  try { return restoreSavedGameNow(); } finally { restoringGame = false; }
}
function restoreSavedGameNow() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(savedKey())); } catch {}
  if (!s || !Array.isArray(s.moves) || Date.now() - s.at > 7 * 86400000 || mode !== 'play' || game.history.length) return false;
  $('mode').value = ['w', 'b', 'none'].includes(s.aiColor) ? s.aiColor : 'none';
  $('level').value = String([1, 2, 3, 4, 5].includes(s.level) ? s.level : 2);
  if (s.level === 5 && s.elo) BOT_ELO[5] = clampCustomElo(s.elo); // máy Elo tuỳ chỉnh: đúng mức Elo của ván đã lưu
  newGame();
  try { game.load(s.startFen || START_FEN); } catch { game.reset(); }
  for (const u of s.moves) {
    if (!game.move({ from: sqIndex(u.slice(0, 2)), to: sqIndex(u.slice(2, 4)), promotion: u[4] || undefined })) break;
  }
  if (!game.history.length || game.isGameOver()) { game.reset(); render(); return false; }
  practice = !!s.practice;
  assisted = !!s.assisted;
  ratedDone = false;
  flipped = !!s.flipped;
  // Đồng hồ: giữ thời gian còn lại, dừng tới nước đi tiếp theo
  if (s.clock && s.clock.base) clock = { base: s.clock.base, inc: s.clock.inc || 0, w: s.clock.w, b: s.clock.b, turn: game.turn, at: 0 };
  else clockOff();
  seenLen = game.history.length;
  seenMove = game.history[seenLen - 1].move;
  renderRatedNote();
  render();
  maybeAiMove();
  toast(`Đã khôi phục ván đang dở (${Math.ceil(game.history.length / 2)} nước)`);
  return true;
}

// ---------------- Thao tác trên bàn cờ ----------------

function canHumanMove() {
  if (!isLiveView()) return false; // đang xem lại biên bản thì không đi nước
  if (mode === 'learn') return Learn.canMove();
  if (mode === 'online') return Online.canMove();
  return !thinking && !playResult && !waitingStart() && game.turn !== aiColor && !game.isGameOver();
}

function select(i) {
  selected = i;
  selectedMoves = game.legalMoves().filter(m => m.from === i);
}

function onSquare(i, dragged = false) {
  if (!canHumanMove()) return;
  let matches = selectedMoves.filter(m => m.to === i);
  // Cờ 960: bấm ô đích của Vua (c/g) cũng nhập thành được, ngoài cách bấm lên Xe
  if (!matches.length && game.c960) matches = selectedMoves.filter(m => m.kingTo === i && m.kingTo !== m.from);
  if (matches.length) {
    // "Tự phong Hậu" chỉ áp dụng khi đánh ván: bài học / câu đố có thể yêu cầu phong Mã (phong dưới cấp)
    const autoQueen = Profile.prefs().autoQueen && mode !== 'learn' && !(typeof Puzzles !== 'undefined' && Puzzles.isActive());
    if (matches.length > 1 && autoQueen) play(matches.find(m => m.promotion === 'Q') || matches[0], dragged);
    else if (matches.length > 1) askPromotion(matches, dragged);
    else play(matches[0], dragged);
    return;
  }
  const p = game.board[i];
  if (p && p[0] === game.turn && i !== selected) select(i);
  else clearSelection();
  render();
}

function clearSelection() {
  selected = -1;
  selectedMoves = [];
}

// ----- Đi trước nước (premove): chưa tới lượt vẫn chọn sẵn được một nước, tới lượt thì tự đi nếu còn hợp lệ -----
let premove = null;   // { from, to, ply }: ply = số nước lúc đặt, dùng để bỏ qua nếu ván đã đổi (đi lại, ván mới)
let preFrom = -1;     // ô đã chọn, chưa chọn ô đến
let preDownAt = -1;   // đang nhấn ở ô này (để kéo thả cũng đặt được)
const premoveSide = () => mode === 'online' ? Online.myColor() : opposite(aiColor);
function premoveAllowed() {
  if (Profile.prefs().premove === false || !isLiveView() || game.isGameOver()) return false;
  if (typeof Puzzles !== 'undefined' && Puzzles.isActive()) return false;
  if (mode === 'online') return Online.inGame() && game.turn !== Online.myColor();
  return mode === 'play' && !playResult && !waitingStart() && (aiColor === 'w' || aiColor === 'b') && game.turn === aiColor;
}
// Quân có thể tới ô đó theo hình dạng nước đi (chưa biết thế cờ khi tới lượt nên không xét quân cản)
function premoveReach(p, from, to) {
  const dr = (to >> 3) - (from >> 3), dc = (to & 7) - (from & 7), ar = Math.abs(dr), ac = Math.abs(dc);
  switch (p[1]) {
    case 'N': return (ar === 1 && ac === 2) || (ar === 2 && ac === 1);
    case 'B': return ar === ac;
    case 'R': return ar === 0 || ac === 0;
    case 'Q': return ar === ac || ar === 0 || ac === 0;
    case 'K': return Math.max(ar, ac) === 1 || (ar === 0 && ac === 2 && (from >> 3) === (p[0] === 'w' ? 7 : 0));
    default: {
      const f = p[0] === 'w' ? -1 : 1;
      if (dr !== f && !(dr === 2 * f && ac === 0 && (from >> 3) === (p[0] === 'w' ? 6 : 1))) return false;
      return ac <= 1;
    }
  }
}
function premoveCancel() {
  if (!premove && preFrom < 0) return false;
  premove = null; preFrom = -1;
  return true;
}
function premoveTap(i) {
  const side = premoveSide(), own = !!game.board[i] && game.board[i][0] === side;
  if (premove) { premove = null; preFrom = -1; if (!own) { render(); return; } }
  if (preFrom < 0) { if (own) preFrom = i; render(); return; }
  if (i === preFrom) { preFrom = -1; render(); return; }
  if (premoveReach(game.board[preFrom], preFrom, i)) {
    premove = { from: preFrom, to: i, ply: game.history.length };
    preFrom = -1;
  } else preFrom = own ? i : -1;
  render();
}
// Gọi sau mỗi lần vẽ bàn: tới lượt thì thực hiện nước đã đặt
function premoveFlush() {
  if (!premove && preFrom < 0) return;
  if (game.isGameOver() || playResult || (mode === 'online' && (Online.outcome() || !Online.connected()))) { premoveCancel(); return; }
  if (!canHumanMove()) return;
  const pm = premove, pf = preFrom;
  premove = null; preFrom = -1;
  setTimeout(() => {
    if (!canHumanMove()) return;
    if (!pm) { if (pf >= 0 && game.board[pf] && game.board[pf][0] === game.turn) select(pf); render(); return; }
    const ms = pm.ply + 1 === game.history.length ? game.legalMoves().filter(m => m.from === pm.from && m.to === pm.to) : [];
    if (!ms.length) { render(); return; } // quân đã bị ăn / nước không còn hợp lệ: bỏ qua
    clearSelection();
    play(ms.find(m => m.promotion === 'Q') || ms[0]);
  }, 0);
}

// Bàn nghiêng 3D (Hồ sơ › Cài đặt): toạ độ màn hình không còn tỉ lệ thẳng với ô, nên tìm ô ngay dưới con trỏ
// Góc nhìn bàn cờ (Hồ sơ › Cài đặt): 'flat' phẳng | 'relief' nổi 3D | 'tilt' nghiêng 3D (kèm khung nổi)
const boardView = () => Profile.prefs().tilt ? 'tilt' : Profile.prefs().relief === false ? 'flat' : 'relief';
const tiltOn = () => document.body.dataset.tilt === 'on' && (mode === 'play' || mode === 'online');
// Gắn class .tilt thẳng lên khối bàn (CSS dựa vào class này, không dựa vào data-tilt của <body>: Safari bỏ sót)
function applyTilt() {
  const on = tiltOn();
  const wrap = boardEl.parentElement;
  if (wrap && wrap.classList.contains('tilt') !== on) wrap.classList.toggle('tilt', on);
  return on;
}
function squareAt(e) {
  if (tiltOn()) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const sq = el && el.closest && el.closest('#board > .sq');
    const k = sq ? Array.prototype.indexOf.call(boardEl.children, sq) : -1;
    return k < 0 ? -1 : flipped ? 63 - k : k;
  }
  const r = boardEl.getBoundingClientRect();
  const col = Math.floor((e.clientX - r.left) / r.width * 8);
  const row = Math.floor((e.clientY - r.top) / r.height * 8);
  if (col < 0 || col > 7 || row < 0 || row > 7) return -1;
  const k = row * 8 + col;
  return flipped ? 63 - k : k;
}

function setDragOver(i) {
  if (drag.over === i) return;
  if (drag.over >= 0) boardEl.children[disp(drag.over)].classList.remove('drag-over');
  if (i >= 0) boardEl.children[disp(i)].classList.add('drag-over');
  drag.over = i;
}

function endDrag() {
  if (drag && drag.ghost) drag.ghost.remove();
  drag = null;
}

boardEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.isPrimary) return; // ngón tay thứ hai trên màn cảm ứng: bỏ qua
  if (drag) endDrag(); // không để sót quân "bóng ma" của lần kéo trước
  Sound.unlock();
  const i = squareAt(e);
  if (i < 0) return;
  if (mode === 'learn' && Learn.tapMode()) return Learn.tap(i); // bài "bấm vào ô"
  if (marks.size) { marks.clear(); render(); }
  if (waitingStart()) { toast('Bấm "Bắt đầu ván" để bắt đầu'); return; }
  if (!canHumanMove()) {
    if (premoveAllowed()) { premoveTap(i); preDownAt = i; }
    return;
  }
  const p = game.board[i];
  if (!p || p[0] !== game.turn) return onSquare(i);
  const wasSelected = selected === i;
  if (!wasSelected) { select(i); render(); }
  drag = { from: i, x: e.clientX, y: e.clientY, moved: false, wasSelected, over: -1, ghost: null };
  boardEl.setPointerCapture(e.pointerId);
  e.preventDefault();
});

boardEl.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    drag.moved = true;
    const size = boardEl.getBoundingClientRect().width / 8;
    const ghost = document.createElement('img');
    ghost.className = 'drag-ghost';
    ghost.src = pieceSrc(game.board[drag.from]);
    ghost.style.width = ghost.style.height = size + 'px';
    document.body.appendChild(ghost);
    drag.ghost = ghost;
    const img = boardEl.children[disp(drag.from)].querySelector('.piece');
    if (img) img.classList.add('dragging');
  }
  drag.ghost.style.left = e.clientX + 'px';
  drag.ghost.style.top = e.clientY + 'px';
  setDragOver(squareAt(e));
});

boardEl.addEventListener('pointerup', e => { // kéo thả để đặt premove
  if (preDownAt < 0) return;
  const d = preDownAt, t = squareAt(e);
  preDownAt = -1;
  if (t >= 0 && t !== d && preFrom === d && premoveAllowed()) premoveTap(t);
});
boardEl.addEventListener('pointerup', e => {
  if (!drag) return;
  const d = drag;
  endDrag();
  const i = squareAt(e);
  if (d.moved) {
    if (selectedMoves.some(m => m.to === i)) onSquare(i, true);
    else render(); // thả ra ngoài: quân về chỗ cũ, vẫn giữ chọn
  } else if (d.wasSelected) {
    clearSelection();
    render();
  }
});

boardEl.addEventListener('pointercancel', () => { endDrag(); render(); });

// Chuột phải: đánh dấu ô (như khi phân tích)
// Chuột phải: bấm vào một ô = đánh dấu ô, kéo từ ô này sang ô khác = vẽ mũi tên (như khi phân tích trên lichess / chess.com).
// Mũi tên lưu chung trong `marks` dưới dạng chuỗi "từ>tới", nên bấm chuột trái / đi nước là xoá hết như các ô đánh dấu.
let rightFrom = -1;
boardEl.addEventListener('contextmenu', e => e.preventDefault());
boardEl.addEventListener('pointerdown', e => {
  if (e.button !== 2) return;
  rightFrom = squareAt(e);
  if (premoveCancel()) render(); // chuột phải: huỷ nước đi trước
});
boardEl.addEventListener('pointerup', e => {
  if (e.button !== 2) return;
  const from = rightFrom, to = squareAt(e);
  rightFrom = -1;
  if (from < 0 || to < 0) return;
  const k = from === to ? from : `${from}>${to}`;
  if (marks.has(k)) marks.delete(k); else marks.add(k);
  render();
});

function askPromotion(moves, dragged) {
  const modal = $('promo');
  const box = $('promoChoices');
  box.innerHTML = '';
  const ply = game.history.length;
  for (const m of moves) {
    const btn = document.createElement('button');
    btn.innerHTML = `<img src="${pieceSrc(m.piece[0] + m.promotion)}" alt="${m.promotion}">`;
    btn.addEventListener('click', () => {
      modal.hidden = true;
      // Trong lúc chọn quân, ván có thể đã đổi (hết giờ, đối thủ xin thua, ván mới…): bỏ nước này
      if (game.history.length !== ply || !canHumanMove()) { clearSelection(); render(); return; }
      play(m, dragged);
    });
    box.appendChild(btn);
  }
  modal.hidden = false;
}

function play(m, dragged = false) {
  clearSelection();
  hint = null;
  marks.clear();
  skipAnim = dragged;
  viewPly = null; // về live khi đi nước mới
  redoStack = []; // nước mới → hết nhánh redo
  if (mode === 'learn') return Learn.onMove(m);
  if (!game.move(m)) { render(); return; } // nước không còn hợp lệ: không gửi cho đối thủ
  if (typeof Puzzles !== 'undefined' && Puzzles.isActive()) {
    Puzzles.onMove();
    render();
    return;
  }
  if (mode === 'online') Online.sendMove(m);
  render();
  maybeAiMove();
}

// Gợi ý nước đi (Stockfish 16), chỉ ở chế độ Chơi; ván Online không có Gợi ý cho ai cả.
// Ai dùng trong ván đấu máy tính Elo (kể cả admin, chủ web) thì ván không tính Elo. Admin xem bảng phân tích
// Stockfish 19 thay cho Gợi ý; bảng phân tích không làm ván mất Elo / rank.
async function showHint() {
  if (puzzleBusy()) return;
  if (mode !== 'play' || !canHumanMove()) return;
  if (isRatedBotGame() && !assisted) {
    if (!confirm('Dùng Gợi ý thì ván này sẽ không tính Elo. Tiếp tục?')) return;
    assisted = true;
    renderRatedNote();
  }
  // Stockfish depth ~18; fallback ai.js nếu engine chưa sẵn sàng
  if (typeof toast === 'function') toast('Đang tính gợi ý (Stockfish 16)…');
  const id = gameId, ply = game.history.length;
  let m = null;
  try {
    if (typeof Engine !== 'undefined' && Engine.hintMove) m = await Engine.hintMove(game);
  } catch (e) { console.warn('hint engine', e); }
  if (id !== gameId || ply !== game.history.length) return; // thế cờ đã đổi trong lúc tính: gợi ý cũ không còn đúng
  if (!m && typeof findBestMove === 'function') m = findBestMove(game, 3);
  if (m) {
    hint = { from: m.from, to: m.to };
    if (typeof toast === 'function') toast('Gợi ý đã sẵn sàng');
  } else if (typeof toast === 'function') {
    toast('Không tính được gợi ý');
  }
  render();
}

function maybeAiMove() {
  if (mode !== 'play' || waitingStart() || game.turn !== aiColor || game.isGameOver() || playResult) return;
  thinking = true;
  render();
  const id = gameId;
  // Stockfish theo level (Khó ~ depth 16 / skill 20); fallback ai.js
  setTimeout(async () => {
    if (id !== gameId || game.turn !== aiColor || game.isGameOver() || playResult) { if (id === gameId) { thinking = false; render(); } return; }
    let m = null;
    try {
      if (typeof Engine !== 'undefined' && Engine.botMove) m = await Engine.botMove(game, gameLevel, BOT_ELO[gameLevel]);
    } catch (e) { console.warn('bot engine', e); }
    if (id !== gameId) return;
    if (!m && typeof findBestMove === 'function') m = findBestMove(game, gameLevel);
    thinking = false;
    if (m && game.move(m)) redoStack = []; // máy đi nước mới: nhánh "Đi tiếp" cũ không còn dùng được
    render();
  }, 200);
}

// ---------------- Ván đấu & rank ----------------

function startRatedGame() {
  showBoard();
  gameReview = null; // ván mới (kể cả ván Online chơi lại): bỏ bản phân tích của ván trước
  coachRun = null;
  ratedDone = false;
  assisted = false;
  playResult = null;
  $('resultModal').hidden = true;
}

// Đang đấu với máy (ván có thể tính Elo)
function isRatedBotGame() {
  return mode === 'play' && aiColor !== 'none' && !practice && !Profile.isGuest() && !ratedDone && !playResult && !game.isGameOver();
}

// Bỏ ván giữa chừng khi đấu với máy bị tính thua (như chess.com). Trả về false nếu người chơi hủy.
function abandonBotGame() {
  if (!isRatedBotGame() || assisted || game.history.length < MIN_RANKED_PLIES) return true;
  if (!confirm('Bỏ ván giữa chừng sẽ bị tính thua và mất Elo. Tiếp tục?')) return false;
  ratedDone = true;
  Profile.recordBot(0, BOT_ELO[gameLevel]);
  return true;
}

function renderRatedNote() {
  const el = $('ratedNote');
  const rated = aiColor !== 'none';
  el.classList.toggle('off', !rated || assisted || practice || Profile.isGuest());
  el.textContent = Profile.isGuest() ? 'Chế độ khách: không tính Elo, không xếp hạng · đăng nhập để có Elo và rank'
    : practice ? 'Ván tập từ Thư viện · không tính Elo'
    : !rated ? '2 người cùng máy không tính Elo'
    : assisted ? 'Ván này không tính Elo vì đã dùng Gợi ý / Đi lại'
    : ''; // ván đấu máy tính Elo bình thường: không cần dòng ghi chú
}

// start = false: chỉ dọn bàn theo lựa chọn mới, chờ người chơi bấm "Bắt đầu ván" (máy cầm Trắng chưa tự đi)
function newGame(start = true) {
  if (!abandonBotGame()) return false;
  premoveCancel();
  if (typeof Puzzles !== 'undefined') { try { Puzzles.showBanner(false); } catch {} }
  gameId++;
  thinking = false;
  practice = false;
  if (variantPick() === '960') game.load(Chess.fen960()); // Cờ 960: mỗi ván một thế xuất phát ngẫu nhiên
  else game.reset();
  clearSelection();
  hint = null;
  marks.clear();
  viewPly = null;
  redoStack = [];
  gameReview = null;
  $('promo').hidden = true;
  aiColor = $('mode').value;
  gameLevel = Number($('level').value);
  flipped = aiColor === 'w';
  awaitingStart = !start;
  startRatedGame();
  clockReset();
  renderRatedNote();
  render();
  maybeAiMove();
  return true;
}

// Đổi chế độ / độ khó giữa ván: nếu người chơi hủy thì trả ô chọn về như cũ
function changeSetup() {
  if (!newGame(false)) {
    $('mode').value = aiColor;
    $('level').value = String(gameLevel);
  }
}

// Đang giải câu đố: các nút Đi lại / Đi tiếp / Gợi ý / Xin thua của bàn chính làm lệch tiến độ câu đố,
// nên tạm khoá (câu đố có nút Gợi ý / Đáp án riêng)
function puzzleBusy() {
  if (mode !== 'play' || typeof Puzzles === 'undefined' || !Puzzles.isActive()) return false;
  toast('Đang giải câu đố: dùng nút Gợi ý hoặc Đáp án trong khung câu đố.');
  return true;
}

function undo() {
  if (thinking || playResult || !game.history.length) return;
  if (mode !== 'play' || puzzleBusy()) return; // online / học cờ không đi lại
  if (isRatedBotGame() && !assisted) {
    if (!confirm('Đi lại thì ván này sẽ không tính Elo. Tiếp tục?')) return;
    assisted = true;
    renderRatedNote();
  }
  hint = null;
  viewPly = null;
  // Lưu nước để "Đi tiếp"
  const pulled = [];
  const h1 = game.undo();
  if (h1) pulled.push(h1.move || h1);
  // Khi đấu với máy, lùi thêm nước của máy để về lượt người
  if (aiColor !== 'none' && game.history.length && game.turn === aiColor) {
    const h2 = game.undo();
    if (h2) pulled.push(h2.move || h2);
  }
  // pulled = [nước mới nhất, nước trước đó]: đẩy nước mới nhất vào trước để đỉnh ngăn xếp là nước đi tiếp đầu tiên
  for (const m of pulled) redoStack.push(m);
  clearSelection();
  render();
  // Không gọi maybeAiMove — đã về lượt người (hoặc 2 người)
}

function redo() {
  if (thinking || playResult || !redoStack.length) return;
  if (mode !== 'play' || puzzleBusy()) return;
  hint = null;
  viewPly = null;
  // Đi lại nước vừa lùi; đấu máy thì đi lại luôn nước của máy để về lượt người như trước khi bấm Đi lại
  do {
    const m = redoStack.pop();
    if (!game.move({ from: m.from, to: m.to, promotion: m.promotion || undefined })) { redoStack = []; break; }
  } while (redoStack.length && aiColor !== 'none' && game.turn === aiColor);
  clearSelection();
  render();
  maybeAiMove(); // hết nước để đi tiếp mà tới lượt máy: máy tự tính nước mới
}

function resignPlay() {
  if (playResult || game.isGameOver() || !game.history.length || puzzleBusy()) return;
  const loser = aiColor === 'none' ? game.turn : opposite(aiColor);
  if (!confirm(aiColor === 'none' ? `${COLOR_NAME[loser]} xin thua?` : 'Bạn chắc chắn muốn xin thua?')) return;
  gameId++;
  thinking = false;
  playResult = { winner: opposite(loser), reason: `${COLOR_NAME[loser]} xin thua`, score: aiColor === 'none' ? null : 0 };
  render();
}

function gameOutcome() {
  if (mode === 'online') {
    const o = Online.outcome();
    return o && { ...o, reason: o.reason || REASONS[game.status()] };
  }
  if (mode !== 'play') return null;
  const human = aiColor === 'none' ? null : opposite(aiColor);
  if (playResult) return { ...playResult };
  const s = game.status();
  if (s === 'playing') return null;
  const winner = s === 'checkmate' ? opposite(game.turn) : null;
  return { winner, reason: REASONS[s], score: human ? (winner ? (winner === human ? 1 : 0) : 0.5) : null };
}

function checkResult() {
  if (ratedDone) return;
  const o = gameOutcome();
  if (!o) return;
  ratedDone = true;
  // Ván Online: tính rank (exp) và Elo. Ván đấu với máy: chỉ tính Elo. 2 người cùng máy: không tính.
  let change = null, note = null;
  if (o.score != null) {
    if (mode === 'play' && practice) note = 'Ván tập từ Thư viện không tính Elo';
    else if (Profile.isGuest()) note = 'Chế độ khách không tính Elo';
    else if (mode === 'play' && assisted) note = 'Ván có dùng Gợi ý / Đi lại nên không tính Elo';
    else if (mode === 'online' && Online.selfGame()) note = 'Ván với chính tài khoản của bạn nên không tính rank và Elo';
    else if (typeof FairPlay !== 'undefined' && FairPlay.selfBanned()) note = 'Tài khoản đang bị khoá xếp hạng do vi phạm fair-play nên ván không tính Elo';
    else if (mode === 'online' && typeof FairPlay !== 'undefined' && FairPlay.oppBanned(Online.oppUid())) note = 'Đối thủ đang bị khoá xếp hạng do vi phạm fair-play nên ván không tính rank và Elo';
    else if (game.c960) note = 'Ván Cờ 960 không tính Elo (chơi để luyện tư duy, không cần thuộc khai cuộc)';
    else if (game.history.length < MIN_RANKED_PLIES) note = mode === 'online' ? 'Ván quá ngắn nên không tính rank và Elo' : 'Ván quá ngắn nên không tính Elo';
    else change = mode === 'online' ? Profile.record(o.score, Online.oppElo()) : Profile.recordBot(o.score, BOT_ELO[gameLevel]);
    // Ván ghép trong contest: cộng điểm contest (thắng +2, hòa +1, thua 0)
    if (change && mode === 'online' && Online.contest()) {
      const c = contestById.get(Online.contest());
      if (c) change.contest = Contest.record(c, o.score, Online.startedAt());
    }
  }
  if (mode === 'online' && Online.contest()) Auto.doneAt = Date.now(); // đếm giờ tự ghép ván contest tiếp theo
  let histId = null;
  // Lưu nhật ký ván (cục bộ)
  try {
    if (typeof GameHistory !== 'undefined' && game.history.length >= 2 && typeof gameToPGN === 'function') {
      let result = '*';
      if (o.score === 1) result = '1-0';
      else if (o.score === 0) result = '0-1';
      else if (o.score === 0.5) result = '1/2-1/2';
      else if (o.winner === 'w') result = '1-0';
      else if (o.winner === 'b') result = '0-1';
      else if (game.status() !== 'playing') result = '1/2-1/2';
      const title = mode === 'online' ? 'Online'
        : (aiColor !== 'none' ? ('Máy · ' + (LEVEL_NAME[gameLevel] || '')) : '2 người');
      const human = humanColorForReview();
      const opp = human ? playerInfo(opposite(human)) : null;
      histId = GameHistory.save({
        mode, result, title,
        opp: opp ? `${opp.name}${opp.elo ? ` (${opp.elo})` : ''}` : '',
        color: human || '',
        elo: change && change.elo ? change.elo.delta : undefined,
        moves: Math.ceil(game.history.length / 2),
        pgn: gameToPGN(),
        fen: typeof gameToFEN === 'function' ? gameToFEN() : '',
        note: o.reason || '',
      });
    }
  } catch (e) { console.warn('history save', e); }
  startCoach(histId);
  if (!quietResult) setTimeout(() => showResult(o, change, note), 600);
}

// ---------------- Nhận xét tự động sau ván ----------------
const PIECE_VN = { K: 'Vua', Q: 'Hậu', R: 'Xe', B: 'Tượng', N: 'Mã', P: 'Tốt' };
const VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };

function humanColorForReview() {
  if (mode === 'online') {
    try {
      // Online.player('w').me / 'b'
      if (Online.player('w') && Online.player('w').me) return 'w';
      if (Online.player('b') && Online.player('b').me) return 'b';
    } catch {}
    return null;
  }
  if (mode === 'play' && aiColor !== 'none') return opposite(aiColor);
  return null; // 2 người cùng máy: nhận xét trung lập
}

function materialOf(board, color) {
  let s = 0;
  for (const p of board) if (p && p[0] === color) s += VAL[p[1]] || 0;
  return s;
}

function buildGameReview(o) {
  const hist = game.history;
  if (!hist.length) return null;

  let g;
  try { g = new Chess(game.startFen || START_FEN); } catch { g = new Chess(); } // ván tập tàn cuộc bắt đầu từ thế riêng
  const human = humanColorForReview();
  const tags = [];
  const lines = [];
  let checks = 0, captures = 0, promotions = 0;
  let queenLostBy = { w: 0, b: 0 }; // nước (ply) đầu tiên mất hậu (0 = chưa)
  let bigSwing = null; // { ply, san, drop, side }
  let prevEval = 0;
  let maxMaterialLead = 0;
  let earlyQueenOut = null; // { side, ply, san }
  let castled = { w: false, b: false };
  let checksOnHuman = 0;

  for (let i = 0; i < hist.length; i++) {
    const entry = hist[i];
    if (!entry || !entry.move) continue;
    const m = entry.move;
    const san = entry.san || '';
    if (!m.piece) continue;
    const side = m.piece[0];
    // early queen development
    if (m.piece[1] === 'Q' && i < 8 && !earlyQueenOut) earlyQueenOut = { side, ply: i + 1, san };

    const applied = g.move({ from: m.from, to: m.to, promotion: m.promotion || undefined });
    if (!applied) continue; // lịch sử lệch thì bỏ qua nước này, không làm hỏng cả nhận xét

    if (m.captured) {
      captures++;
      if (m.captured[1] === 'Q' && !queenLostBy[m.captured[0]]) queenLostBy[m.captured[0]] = i + 1;
    }
    if (m.promotion) promotions++;
    if (san.includes('+') || san.includes('#')) {
      checks++;
      if (human && side !== human) checksOnHuman++;
    }
    if (m.flag === 'castleK' || m.flag === 'castleQ' || (m.piece[1] === 'K' && Math.abs((m.from & 7) - (m.to & 7)) === 2)) castled[side] = true;

    const matW = materialOf(g.board, 'w');
    const matB = materialOf(g.board, 'b');
    maxMaterialLead = Math.max(maxMaterialLead, Math.abs(matW - matB));

    const moverVal = VAL[m.piece[1]] || 0;
    const capVal = m.captured ? (VAL[m.captured[1]] || 0) : 0;
    // Đổi quân bất lợi: quân lớn ăn quân nhỏ rồi bị ăn lại ngay ở nước sau (và không gỡ lại được ở nước tiếp theo).
    // Không bị ăn lại (ăn quân treo, ăn lại sau khi đối thủ ăn trước) thì không phải đổi quân bất lợi.
    if (m.captured && moverVal > capVal + 1) {
      const next = hist[i + 1] && hist[i + 1].move, back = hist[i + 2] && hist[i + 2].move;
      if (next && next.to === m.to && next.captured) {
        const regained = back && back.to === m.to && back.captured ? (VAL[back.captured[1]] || 0) : 0;
        const drop = moverVal - capVal - regained;
        if (drop >= 4 && (!bigSwing || drop > bigSwing.drop)) bigSwing = { ply: i + 1, san, drop, side, kind: m.piece[1] === 'Q' ? 'queen' : 'trade' };
      }
    }
  }

  const plies = hist.length;
  const moves = Math.ceil(plies / 2);
  const status = game.status();
  const matW = materialOf(game.board, 'w');
  const matB = materialOf(game.board, 'b');

  // --- Headline summary ---
  let summary;
  if (status === 'checkmate') {
    const winner = opposite(game.turn);
    const winName = COLOR_NAME[winner];
    if (human) {
      summary = human === winner
        ? `Bạn thắng bằng chiếu hết sau ${moves} nước. Kết thúc gọn!`
        : `Bạn bị chiếu hết sau ${moves} nước. Hãy chú ý an toàn vua ở tàn cuộc.`;
      tags.push(human === winner ? { t: 'Chiến thắng', c: 'good' } : { t: 'Thất bại', c: 'bad' });
    } else {
      summary = `${winName} thắng bằng chiếu hết sau ${moves} nước.`;
      tags.push({ t: 'Chiếu hết', c: 'mid' });
    }
  } else if (o && o.score === 0 && o.reason && /xin thua|rời/i.test(o.reason)) {
    summary = `Ván kết thúc sớm (${moves} nước): ${o.reason}.`;
    tags.push({ t: 'Kết thúc sớm', c: 'mid' });
  } else if (status === 'stalemate') {
    summary = `Hòa vì hết nước đi (pat) sau ${moves} nước — vua không bị chiếu nhưng không còn nước hợp lệ.`;
    tags.push({ t: 'Pat', c: 'mid' });
  } else if (status !== 'playing') {
    summary = `Hòa sau ${moves} nước (${o && o.reason ? o.reason : REASONS[status] || status}).`;
    tags.push({ t: 'Hòa', c: 'mid' });
  } else {
    summary = `Ván dừng sau ${moves} nước.`;
  }
  lines.push(summary);

  // --- Opening ---
  if (moves <= 12) {
    lines.push('Ván khá ngắn: khai cuộc chưa kịp triển khai hết quân. Cố gắng nhập thành sớm và phát triển Mã/Tượng trước khi tấn công.');
    tags.push({ t: 'Ván ngắn', c: 'mid' });
  } else if (moves <= 25) {
    lines.push('Đấu ở mức trung bình về độ dài — hai bên đã qua giai đoạn khai cuộc.');
  } else {
    lines.push(`Ván dài ${moves} nước: có sự giằng co ở trung cuộc/tàn cuộc.`);
    tags.push({ t: 'Ván dài', c: 'good' });
  }

  // --- Castling ---
  if (human) {
    if (!castled[human] && moves >= 12) {
      lines.push(`Bạn chưa nhập thành trong ván này. Nhập thành giúp vua an toàn và đưa Xe vào trận sớm hơn.`);
      tags.push({ t: 'Chưa nhập thành', c: 'bad' });
    } else if (castled[human]) {
      tags.push({ t: 'Đã nhập thành', c: 'good' });
    }
  } else {
    if (!castled.w || !castled.b) {
      const who = [!castled.w && 'Trắng', !castled.b && 'Đen'].filter(Boolean).join(' và ');
      lines.push(`${who} chưa nhập thành — vua dễ bị tấn công giữa bàn.`);
    }
  }

  // --- Queen early ---
  if (earlyQueenOut && earlyQueenOut.ply <= 6) {
    const who = human && earlyQueenOut.side === human ? 'Bạn' : COLOR_NAME[earlyQueenOut.side];
    lines.push(`${who} đưa Hậu ra rất sớm (nước ${Math.ceil(earlyQueenOut.ply / 2)}: <span class="rv-move">${earlyQueenOut.san}</span>). Hậu dễ bị quấy rồi mất nhịp triển khai.`);
    if (human && earlyQueenOut.side === human) tags.push({ t: 'Hậu ra sớm', c: 'mid' });
  }

  // --- Hậu: đổi Hậu / thí Hậu để chiếu hết / mất Hậu thật ---
  const mateBy = status === 'checkmate' ? opposite(game.turn) : null;
  const queenFate = c => {
    const at = queenLostBy[c];
    if (!at) return null;
    const other = queenLostBy[opposite(c)];
    if (other && Math.abs(other - at) <= 3) return 'trade';            // hai bên cùng mất Hậu trong vài nước
    if (mateBy === c && plies - at <= 6) return 'sac';                  // mất Hậu rồi chiếu hết ngay sau đó: thí Hậu
    return 'lost';
  };
  if (human) {
    const mine = queenFate(human), theirs = queenFate(opposite(human));
    if (mine === 'trade') {
      lines.push(`Hai bên đổi Hậu ở nước ${Math.ceil(queenLostBy[human] / 2)}: ván cờ chuyển sang thế ít quân, Vua có thể tham chiến sớm hơn.`);
      tags.push({ t: 'Đổi Hậu', c: 'mid' });
    } else if (mine === 'sac') {
      lines.push(`Bạn thí Hậu ở nước ${Math.ceil(queenLostBy[human] / 2)} để chiếu hết. Đòn kết thúc rất đẹp!`);
      tags.push({ t: 'Thí Hậu', c: 'good' });
    } else if (mine === 'lost') {
      lines.push(`Bạn mất Hậu ở nước thứ ${Math.ceil(queenLostBy[human] / 2)}. Đây thường là bước ngoặt — hãy kiểm tra ô bị tấn công trước khi để Hậu đứng trên đường nguy hiểm.`);
      tags.push({ t: 'Mất Hậu', c: 'bad' });
    }
    if (theirs === 'lost' && mine !== 'trade') {
      lines.push(`Đối thủ mất Hậu ở nước ${Math.ceil(queenLostBy[opposite(human)] / 2)} — bạn đã tận dụng tốt cơ hội.`);
      tags.push({ t: 'Ăn Hậu', c: 'good' });
    } else if (theirs === 'sac') {
      lines.push(`Đối thủ thí Hậu ở nước ${Math.ceil(queenLostBy[opposite(human)] / 2)} để chiếu hết: khi Vua bị vây, luôn kiểm tra các nước chiếu bằng thí quân của đối thủ.`);
    }
  }

  // --- Checks ---
  if (checks >= 5) {
    lines.push(`Có tới ${checks} lần chiếu trong ván — nhịp tấn công khá cao.`);
  } else if (human && checksOnHuman >= 3 && o && o.score === 0) {
    lines.push('Bạn bị chiếu khá nhiều. Khi bị chiếu, ưu tiên nước an toàn, tránh bỏ quân khi chạy vua.');
  }

  // --- Material ---
  const lead = matW - matB;
  if (Math.abs(lead) >= 5 && status === 'checkmate') {
    const ahead = lead > 0 ? 'w' : 'b';
    lines.push(ahead === mateBy
      ? `${COLOR_NAME[ahead]} hơn ${Math.abs(lead)} điểm quân khi kết thúc (${matW}–${matB}).`
      : `Dù kém ${Math.abs(lead)} điểm quân (${matW}–${matB}), ${COLOR_NAME[mateBy]} vẫn chiếu hết được: hoạt động của quân và an toàn của Vua quan trọng hơn số quân.`);
  }

  // --- Bad trade ---
  // Nước "đổi quân bất lợi" ngay trước khi chính bên đó chiếu hết là thí quân có tính toán, không nhắc
  if (bigSwing && bigSwing.drop >= 4 && !(mateBy === bigSwing.side && plies - bigSwing.ply <= 6)) {
    const who = human && bigSwing.side === human ? 'Bạn' : COLOR_NAME[bigSwing.side];
    if (bigSwing.kind === 'queen') {
      lines.push(`Điểm đáng chú ý: ${who} dùng Hậu ăn quân nhỏ tại <span class="rv-move">${bigSwing.san}</span> (nước ${Math.ceil(bigSwing.ply / 2)}) rồi bị ăn lại Hậu ngay, thiệt khoảng ${bigSwing.drop} điểm quân.`);
    } else {
      lines.push(`Nước <span class="rv-move">${bigSwing.san}</span> (nước ${Math.ceil(bigSwing.ply / 2)}) của ${who} đổi quân bất lợi: quân ăn bị ăn lại ngay, thiệt khoảng ${bigSwing.drop} điểm quân.`);
    }
    if (human && bigSwing.side === human) tags.push({ t: 'Nước đáng tiếc', c: 'bad' });
  }

  // --- Tip ---
  const tips = [];
  if (human && !castled[human]) tips.push('Ưu tiên nhập thành trong 8–12 nước đầu.');
  if (human && earlyQueenOut && earlyQueenOut.side === human && earlyQueenOut.ply <= 6) tips.push('Triển khai Mã và Tượng trước, Hậu ra sau.');
  if (captures < 2 && moves > 15) tips.push('Chủ động tìm cách mở đường và trao đổi quân khi bị động.');
  if (status === 'checkmate' && o && o.score === 0) tips.push('Khi bị tấn công, kiểm tra tất cả nước chiếu và ô thoát của vua.');
  if (status === 'checkmate' && o && o.score === 1) tips.push('Ván thắng cũng nên xem lại: tìm 1–2 chỗ đối thủ có thể phòng thủ tốt hơn để lần sau tấn công chắc hơn.');
  if (!tips.length) tips.push('Mỗi ván hãy xem lại 1–2 nước then chốt — tiến bộ sẽ rất nhanh.');
  lines.push('Gợi ý: ' + tips[0]);

  if (plies < 4) {
    return {
      tags: [{ t: 'Ván rất ngắn', c: 'mid' }],
      lines: ['Ván quá ngắn để nhận xét sâu. Chơi thêm vài nước nữa để có phân tích hữu ích hơn.'],
    };
  }

  return { tags, lines };
}

function renderGameReview(o) {
  const box = $('resultReview');
  const body = $('resultReviewBody');
  if (!box || !body) return;
  const rev = buildGameReview(o);
  if (!rev) { box.hidden = true; body.innerHTML = ''; return; }
  box.hidden = false;
  // Câu đầu là tóm tắt (in đậm), các ý giữa thành danh sách, câu "Gợi ý: …" thành ô riêng
  const tagsHtml = rev.tags.map(x => `<span class="rv-tag ${x.c}">${x.t}</span>`).join('');
  const [lead, ...rest] = rev.lines;
  const tip = rest.find(t => /^Gợi ý: /.test(t));
  const points = rest.filter(t => t !== tip);
  body.innerHTML = (tagsHtml ? `<div class="rv-tags">${tagsHtml}</div>` : '')
    + (lead ? `<p class="rv-lead">${lead}</p>` : '')
    + (points.length ? `<ul class="rv-points">${points.map(t => `<li>${t}</li>`).join('')}</ul>` : '')
    + (tip ? `<div class="rv-tip"><svg class="ic"><use href="#i-bulb"/></svg><span><b>Gợi ý</b>${tip.replace(/^Gợi ý: /, '')}</span></div>` : '');
}

// ---------------- Sổ luyện lỗi: phân tích ván vừa xong (coach.js) ----------------
// ---------------- Phân tích ván kiểu chess.com: xếp loại từng nước, xem lại trên bàn ----------------

// Nhận dữ liệu `review` của coach.js (hoặc bản lưu trong Nhật ký) cho ván đang trên bàn
function setReview(rev) {
  if (!rev || typeof rev.cls !== 'string' || typeof Coach === 'undefined' || !Coach.BY_CODE) { gameReview = null; return; }
  gameReview = {
    startFen: game.startFen,
    sans: game.history.slice(0, rev.cls.length).map(h => h.san),
    cls: [...rev.cls].map(c => (Coach.BY_CODE[c] || Coach.CLASS.good).id),
    evals: Array.isArray(rev.evals) ? rev.evals : [],
    best: Array.isArray(rev.best) ? rev.best : [],
    acc: rev.acc || {},
  };
}

// Bản phân tích còn khớp ván trên bàn tới nước thứ `upto` (đi lại rồi đi nước khác thì phần sau không còn đúng)
function activeReview() {
  const r = gameReview;
  if (!r || (mode !== 'play' && mode !== 'online') || game.startFen !== r.startFen) return null;
  if (typeof Puzzles !== 'undefined' && Puzzles.isActive()) return null;
  let upto = 0;
  const n = Math.min(r.sans.length, game.history.length);
  while (upto < n && game.history[upto].san === r.sans[upto]) upto++;
  return upto ? { ...r, upto } : null;
}

// Biểu tượng loại nước (giống chess.com): chữ !! ! ?! ? ?? hoặc hình nhỏ
const CLS_SVG = {
  best: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6-4.8-4.6 6.6-.9z"/></svg>',
  excellent: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M2.5 10.2h3.6V20H2.5zM7.6 20h9a2 2 0 0 0 2-1.6l1.3-6.3a2 2 0 0 0-2-2.4h-4.1l.6-3.7A2 2 0 0 0 11 4.4L7.6 9.8z"/></svg>',
  good: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="m5.5 12.5 4.2 4.2L18.5 7.8"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3.5 5.6c2.7-1.2 5.8-1 8.5.6 2.7-1.6 5.8-1.8 8.5-.6v13.2c-2.7-1-5.8-.8-8.5.7-2.7-1.5-5.8-1.7-8.5-.7z"/></svg>',
  miss: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" d="M7 7l10 10M17 7 7 17"/></svg>',
  forced: '<svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="3"/></svg>',
};
function clsBadge(id, extra = '') {
  const c = typeof Coach !== 'undefined' && Coach.CLASS && Coach.CLASS[id];
  if (!c) return '';
  return `<span class="mvc mvc-${id}${extra ? ' ' + extra : ''}" title="${c.name}">${CLS_SVG[id] || `<i>${c.sym}</i>`}</span>`;
}

// Lời nhận xét cho từng loại nước
const CLS_SAY = {
  brilliant: 'là nước thiên tài!', great: 'là nước tuyệt vời: nước duy nhất giữ được thế cờ', best: 'là nước tốt nhất',
  excellent: 'là nước xuất sắc', good: 'là nước tốt', book: 'là nước lý thuyết khai cuộc', inaccuracy: 'là nước thiếu chính xác',
  mistake: 'là một sai lầm', miss: 'bỏ lỡ cơ hội trừng phạt sai lầm của đối thủ', blunder: 'là nước hớ', forced: 'là nước bắt buộc (duy nhất)',
};

// Điểm (góc Trắng) → nhãn hiển thị: +1.3, −0.4, M3 (chiếu hết sau 3 nước)
function fmtEval(cp) {
  if (Math.abs(cp) >= 9000) return (cp > 0 ? '' : '−') + 'M' + Math.max(1, Math.round((10000 - Math.abs(cp)) / 10));
  const v = cp / 100;
  return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
}

// Đồ thị đánh giá cả ván (phần trắng = lợi thế Trắng), chấm màu ở các nước thiên tài / hớ / sai; bấm để nhảy tới nước đó
const GRAPH_DOT = { brilliant: '#26c2a3', great: '#5c8bb0', miss: '#ee6b55', mistake: '#e58f2a', blunder: '#ca3431' };
function evalGraphHTML(rv, current = null) {
  const ev = rv.evals;
  if (!ev || ev.length < 2) return '';
  const W = 320, H = 64, n = ev.length - 1;
  const x = i => (W * i / n).toFixed(1);
  const y = cp => (H / 2 - (H / 2 - 2) * Math.max(-1, Math.min(1, cp / 800))).toFixed(1);
  const pts = ev.map((cp, i) => `${x(i)},${y(cp)}`).join(' ');
  const dots = rv.cls.map((c, i) => GRAPH_DOT[c] ? `<circle cx="${x(i + 1)}" cy="${y(ev[i + 1] || 0)}" r="3.2" fill="${GRAPH_DOT[c]}" stroke="#1d1c19" stroke-width="1"/>` : '').join('');
  const cur = current != null && current <= n ? `<line x1="${x(current)}" x2="${x(current)}" y1="0" y2="${H}" class="cur"/>` : '';
  return `<svg class="rv-graph" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-n="${n}">
    <rect width="${W}" height="${H}" class="blk"/><polygon points="0,${H} ${pts} ${W},${H}" class="wht"/>
    <line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" class="mid"/>${cur}${dots}</svg>`;
}
function bindGraph(box) {
  const svg = box && box.querySelector('.rv-graph');
  if (!svg) return;
  svg.addEventListener('click', e => {
    const r = svg.getBoundingClientRect(), n = Number(svg.dataset.n);
    const ply = Math.max(0, Math.min(n, Math.round((e.clientX - r.left) / r.width * n)));
    enterReview(ply);
  });
}

// Bảng tổng kết kiểu chess.com: độ chính xác hai bên + số nước mỗi loại
function reviewSummaryHTML(rv) {
  const cnt = { w: {}, b: {} };
  const first = new Chess(rv.startFen).turn;
  rv.cls.forEach((c, i) => {
    const side = i % 2 === 0 ? first : opposite(first);
    cnt[side][c] = (cnt[side][c] || 0) + 1;
  });
  const name = c => escapeHtml((playerInfo(c) || {}).name || COLOR_NAME[c]);
  const ring = (v, c) => {
    const C = 2 * Math.PI * 22, a = v == null ? 0 : v;
    return `<div class="rv-acc-side ${c}"><span class="rv-who"><span class="pz-side ${c}"></span>${name(c)}</span>
      <span class="rv-ring"><svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="22" class="track"/><circle cx="27" cy="27" r="22" class="fill" stroke-dasharray="${(C * a / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 27 27)"/></svg><b>${v == null ? '–' : v}</b></span></div>`;
  };
  const rows = Coach.CLASSES.filter(c => c.id !== 'forced' || cnt.w.forced || cnt.b.forced).map(c =>
    `<tr class="${(cnt.w[c.id] || cnt.b[c.id]) ? '' : 'zero'}"><td class="n w">${cnt.w[c.id] || 0}</td><td class="k">${clsBadge(c.id)}<span>${c.name}</span></td><td class="n b">${cnt.b[c.id] || 0}</td></tr>`).join('');
  return `<div class="rv-acc">${ring(rv.acc.w, 'w')}<span class="rv-acc-label">Độ chính xác</span>${ring(rv.acc.b, 'b')}</div>
    <table class="rv-table"><tbody>${rows}</tbody></table>`;
}

// Vào chế độ xem lại từng nước trên bàn (bắt đầu từ nước `ply`)
function enterReview(ply = 1) {
  const rv = activeReview();
  if (!rv) return;
  $('resultModal').hidden = true;
  const human = humanColorForReview();
  if (human) flipped = human === 'b';
  setViewPly(Math.max(0, Math.min(ply, game.history.length)));
  const box = $('reviewBox');
  if (box && window.innerWidth < 900) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// Khung nhận xét nước đang xem (cạnh biên bản)
let reviewBoxKey = '';
function renderReviewBox() {
  const box = $('reviewBox');
  if (!box) return;
  const rv = activeReview();
  const ply = isLiveView() ? game.history.length : viewPly;
  const key = rv ? `${rv.cls.join('')}|${rv.upto}|${ply}|${flipped}` : '';
  if (key === reviewBoxKey) return;
  reviewBoxKey = key;
  box.hidden = !rv;
  if (!rv) { box.innerHTML = ''; return; }
  let body;
  if (ply === 0 || ply > rv.upto) {
    body = ply === 0 ? '<p class="rvb-say">Thế xuất phát · bấm Nước sau hoặc phím → để xem từng nước</p>'
      : '<p class="rvb-say">Nước này chưa được phân tích</p>';
  } else {
    const id = rv.cls[ply - 1], h = game.history[ply - 1];
    const side = h.move.piece[0];
    const s0 = new Chess(rv.startFen);
    const no = s0.fullmove + Math.floor((ply - 1 + (s0.turn === 'b' ? 1 : 0)) / 2);
    const best = rv.best[ply - 1];
    body = `<div class="rvb-move mvc-text-${id}">${clsBadge(id, 'lg')}<b>${no}${side === 'w' ? '.' : '...'} ${escapeHtml(h.san)}</b><span class="rvb-say">${CLS_SAY[id] || ''}</span>
        ${rv.evals[ply] != null ? `<span class="rvb-eval ${rv.evals[ply] >= 0 ? 'w' : 'b'}">${fmtEval(rv.evals[ply])}</span>` : ''}</div>
      ${best ? `<p class="rvb-best"><span>Nước tốt nhất:</span> <b>${escapeHtml(best)}</b></p>` : ''}`;
  }
  box.innerHTML = `<div class="rvb-head"><b>Phân tích ván</b><span class="rvb-acc"><span class="pz-side w"></span>${rv.acc.w ?? '–'} · <span class="pz-side b"></span>${rv.acc.b ?? '–'}</span>
      <button type="button" class="rvb-close" title="Tắt phân tích"><svg class="ic"><use href="#i-close"/></svg></button></div>
    ${evalGraphHTML(rv, ply)}${body}`;
  bindGraph(box);
  box.querySelector('.rvb-close').addEventListener('click', () => { gameReview = null; render(); });
}

let coachRun = null; // { progress, report, done, failed }

function startCoach(histId) {
  coachRun = null;
  if (typeof Coach === 'undefined' || quietResult) return;
  const puzzle = typeof Puzzles !== 'undefined' && Puzzles.isActive();
  const human = humanColorForReview(); // null = 2 người cùng máy: vẫn phân tích, không lưu thẻ ôn
  if (puzzle || game.history.length < 8 || (mode !== 'play' && mode !== 'online')) return;
  const label = mode === 'online'
    ? `Online với ${(Online.player(opposite(human)) || {}).name || 'đối thủ'}`
    : practice ? 'Ván tập từ Thư viện' : !human ? '2 người' : `Máy ${LEVEL_NAME[gameLevel]}`;
  const run = coachRun = { progress: 0, report: null, done: false };
  // Fair-play: chụp lại số liệu ván Online (đối thủ, thời gian suy nghĩ, PGN) để chấm nước đối thủ khi phân tích xong
  let fpCtx = null;
  if (mode === 'online' && typeof FairPlay !== 'undefined') {
    try { const o = gameOutcome(); fpCtx = FairPlay.snapshot({ pgn: typeof gameToPGN === 'function' ? gameToPGN() : '', score: o ? o.score : null }); } catch {}
  }
  const sansAtEnd = game.history.map(h => h.san).join(' '), fenAtEnd = game.startFen;
  setTimeout(() => renderEval(null, ''), 0); // bắt đầu phân tích: hiện thanh đánh giá (ván Online)
  Coach.analyse({
    startFen: game.startFen,
    moves: game.history.map(h => ({ from: h.move.from, to: h.move.to, promotion: h.move.promotion || undefined })),
    human, label,
    onProgress: f => { run.progress = f; if (coachRun === run) renderCoachResult(); },
  }).then(r => {
    run.report = r; run.done = true; run.failed = !r;
    if (r && fpCtx) FairPlay.review(r, fpCtx).catch(() => {});
    if (r && r.review) {
      const { cls, evals, best, acc } = r.review;
      if (histId) GameHistory.update(histId, { ...(r.accuracy != null ? { acc: r.accuracy } : {}), rev: { cls, evals, best, acc } });
      // Ván trên bàn vẫn là ván vừa phân tích: gắn bản phân tích để xem lại từng nước
      if (game.startFen === fenAtEnd && game.history.map(h => h.san).join(' ') === sansAtEnd) { setReview(r.review); render(); }
    }
    if (coachRun === run) renderCoachResult();
  })
    .catch(() => { run.done = true; run.failed = true; if (coachRun === run) renderCoachResult(); });
}

function renderCoachResult() {
  const box = $('resultCoach');
  if (!box) return;
  const run = coachRun;
  box.hidden = !run;
  if (!run) return;
  if (!run.done) {
    box.innerHTML = `<div class="rc-loading"><span class="spinner"></span><span>Stockfish 19 đang phân tích từng nước của ván (độ sâu 22)…</span><b>${Math.round(run.progress * 100)}%</b></div>
      <div class="progress"><div class="progress-bar" style="width:${Math.round(run.progress * 100)}%"></div></div>`;
    return;
  }
  const r = run.report;
  if (!r) { box.innerHTML = '<p class="rc-note">Không phân tích được ván này (chưa tải được Stockfish).</p>'; return; }
  const rv = activeReview();
  box.innerHTML = (rv ? reviewSummaryHTML(rv) + evalGraphHTML(rv) : '')
    + (r.accuracy != null ? (r.worst ? `<p class="rc-note">Lỗi đáng tiếc nhất của bạn: nước ${r.worst.no} ${r.worst.san}, nên đi <b>${r.worst.best}</b>.</p>` : '<p class="rc-note">Bạn không có nước hớ hay sai lầm nào. Rất tốt!</p>') : '')
    + (rv ? '<button type="button" id="rcReview" class="primary rc-review"><svg class="ic"><use href="#i-search"/></svg>Xem lại từng nước</button>' : '')
    + (r.added ? `<button type="button" id="rcTrain" class="rc-train"><svg class="ic"><use href="#i-target"/></svg>Đã thêm ${r.added} thế cờ vào Sổ luyện lỗi · Ôn ngay</button>` : '');
  bindGraph(box);
  const rb = $('rcReview');
  if (rb) rb.addEventListener('click', () => enterReview(1));
  const b = $('rcTrain');
  if (b) b.addEventListener('click', () => { $('resultModal').hidden = true; Puzzles.startReview(); });
}

function updateCoachBadge() {
  const el = $('puzzleBadge');
  if (!el || typeof Coach === 'undefined') return;
  const n = Profile.signedIn() || Profile.isGuest() ? Coach.due().length : 0;
  el.hidden = !n;
  el.textContent = n > 9 ? '9+' : n;
}
if (typeof Coach !== 'undefined') Coach.onChange(updateCoachBadge);
setInterval(updateCoachBadge, 60000);

function showResult(o, change, note) {
  const title = o.score == null
    ? (o.winner ? `${COLOR_NAME[o.winner]} thắng!` : 'Hòa!')
    : o.score === 1 ? 'Bạn thắng!' : o.score === 0 ? 'Bạn thua' : 'Hòa!';
  const kind = o.score == null ? (o.winner ? 'win' : 'draw') : o.score === 1 ? 'win' : o.score === 0 ? 'loss' : 'draw';
  $('resultIcon').className = 'result-icon ' + kind;
  $('resultIcon').innerHTML = `<svg class="ic"><use href="#i-${kind === 'win' ? 'trophy' : kind === 'loss' ? 'flag' : 'handshake'}"/></svg>`;
  $('resultTitle').textContent = title;
  $('resultReason').textContent = o.reason || '';
  const box = $('resultRating');
  box.innerHTML = '';
  if (change) {
    if (change.before) { // ván Online: có đổi rank
      const { before, after } = change;
      const sign = change.delta > 0 ? '+' : '';
      box.innerHTML = `<span class="muted">Rank</span>
        <span class="player-rank">${rankMedalOnly(before)}<b style="color:${before.color}">${before.text}</b></span>
        →
        <span class="player-rank">${rankMedalOnly(after)}<b style="color:${after.color}">${after.text}</b></span>
        <span class="delta ${change.delta > 0 ? 'up' : change.delta < 0 ? 'down' : ''}">${sign}${change.delta} exp</span>`;
      if (after.tier > before.tier) box.insertAdjacentHTML('beforeend', `<div class="rank-up">Lên rank ${after.name}!</div>`);
      else if (after.tier < before.tier) box.insertAdjacentHTML('beforeend', `<div class="rank-down">Xuống rank ${after.name}</div>`);
    }
    const e = change.elo;
    const es = e.delta > 0 ? '+' : '';
    box.insertAdjacentHTML('beforeend', `<div class="elo-line"><span class="muted">Elo</span> <b>${e.before}</b> → <b>${e.after}</b>
      <span class="delta ${e.delta > 0 ? 'up' : e.delta < 0 ? 'down' : ''}">${es}${e.delta}</span></div>`);
    if (change.contest) {
      const line = document.createElement('div');
      line.className = 'elo-line';
      line.innerHTML = '<span class="muted">Contest</span> <b></b> <span class="delta"></span>';
      line.querySelector('b').textContent = change.contest.name;
      const d = line.querySelector('.delta');
      d.textContent = `+${change.contest.pts} điểm` + (change.contest.hot ? ' 🔥 chuỗi thắng' : '');
      if (change.contest.pts > 0) d.classList.add('up');
      box.appendChild(line);
    }
  } else if (note) {
    box.innerHTML = `<span class="muted">${note}</span>`;
  }
  const inContest = mode === 'online' && !!Online.contest();
  const swissC = inContest ? contestById.get(Online.contest()) : null;
  if (swissC && swissC.format === 'swiss') {
    const k = Contest.roundOf(swissC);
    box.insertAdjacentHTML('beforeend', `<div class="elo-line muted">${k >= 0 && k + 1 < swissC.rounds ? `Vòng ${k + 2} bắt đầu lúc ${fmtDate(Contest.roundStart(swissC, k + 1))}, web sẽ tự đưa bạn vào trận` : 'Đây là vòng cuối, chờ các ván khác kết thúc để chốt kết quả'}</div>`);
  } else if (inContest) box.insertAdjacentHTML('beforeend', `<div class="elo-line muted">Web sẽ tự ghép ván contest tiếp theo sau ${AUTO_NEXT / 1000} giây</div>`);
  $('resultAgain').textContent = swissC && swissC.format === 'swiss' ? 'Xem bảng ghép' : inContest ? 'Ván contest tiếp theo' : mode === 'online' ? 'Mời chơi ván mới' : 'Ván mới';
  $('resultAgain').hidden = mode === 'online' && !inContest && !Online.connected();
  try { renderGameReview(o); } catch (e) { const b = $('resultReview'); if (b) b.hidden = true; }
  renderCoachResult();
  // Trợ lý Royal Gambit nhận xét ván vừa chơi (khi máy chủ trò chuyện đã cài)
  $('resultAsk').hidden = !(typeof Assistant !== 'undefined' && Assistant.chatReady() && Assistant.canReviewLatest());
  $('resultModal').hidden = false;
  if (o.score === 1) celebrate();
}

// ---------------- Chuyển chế độ ----------------

function setMode(m) {
  if (m === 'online' && Profile.isGuest()) { guestBlocked('chơi Online'); return; }
  showBoard();
  if (m === mode) return;
  if (mode === 'online' && Online.inGame() && game.history.length >= 2 &&
      !confirm('Rời phòng giữa ván sẽ bị tính thua. Tiếp tục?')) return;
  if (mode === 'play' && m !== 'play' && !abandonBotGame()) return;
  if (mode === 'online' && Auto.running) Auto.paused.add(Auto.running); // tự rời Online: tạm dừng tự ghép contest
  quietResult = true;
  if (mode === 'online') Online.leave();
  if (mode === 'learn') Learn.leave();
  // Rời chế độ Chơi khi đang giải câu đố: tắt câu đố, nếu không mọi nước đi Online bị câu đố chặn lại và hoàn tác
  if (mode === 'play' && typeof Puzzles !== 'undefined') { try { Puzzles.showBanner(false); } catch {} }
  quietResult = false;
  mode = m;
  premoveCancel();
  gameId++;
  thinking = false;
  aiColor = 'none';
  hint = null;
  marks.clear();
  ratedDone = true;
  playResult = null;
  // Xóa hết trạng thái kéo/chọn/hiệu ứng của ván cũ (đặc biệt khi rời Học cờ)
  if (drag && drag.ghost) drag.ghost.remove();
  drag = null;
  selected = -1;
  selectedMoves = [];
  seenMove = null;
  seenLen = 0;
  skipAnim = true;
  viewPly = null;
  flipped = false;
  assisted = false;
  redoStack = [];
  gameReview = null;
  $('resultModal').hidden = true;
  $('promo').hidden = true;
  document.body.dataset.mode = m;
  applyTilt(); // bàn nghiêng chỉ có ở Chơi / Online
  practice = false;
  clockOff();
  // Luôn xóa data-learn để CSS không còn ẩn/hiện bàn theo bài học
  if (m !== 'learn') document.body.dataset.learn = '';
  if (m === 'online') Profile.refreshAdmin(); // người vừa được cấp quyền admin thấy nút Gợi ý ngay
  for (const tab of document.querySelectorAll('.tab[data-mode]')) tab.setAttribute('aria-selected', tab.dataset.mode === m);
  $('playPanel').hidden = m !== 'play';
  $('onlinePanel').hidden = m !== 'online';
  $('learnPanel').hidden = m !== 'learn';
  if (m === 'play') newGame(false);
  else if (m === 'learn') Learn.enter();
  else {
    // Rời Học cờ / Chơi → Online: luôn về bàn cờ chuẩn, không giữ thế bài học
    game.reset();
    clearSelection();
    hint = null;
    marks.clear();
    flipped = false;
    ratedDone = true;
    playResult = null;
    render();
    renderPlayers();
    renderStatus();
  }
  // Ẩn modal bài học nếu còn sót
  const ld = $('learnDone');
  if (ld) ld.hidden = true;
}

// ---------------- PGN / FEN / xem lại / phím tắt ----------------
// annotated: kèm bản phân tích của ván — điểm Stockfish [%eval], ký hiệu !! ! ?! ? ?? (NAG)
// và nước nên đi ở các nước hỏng. Lichess / chess.com đọc được các chú thích này.
const PGN_NAG = { brilliant: '$3', great: '$1', inaccuracy: '$6', mistake: '$2', miss: '$2', blunder: '$4' };
function pgnEval(cp) {
  if (Math.abs(cp) >= 9000) return (cp > 0 ? '#' : '#-') + Math.max(1, Math.round((10000 - Math.abs(cp)) / 10));
  return (cp / 100).toFixed(2);
}
function gameToPGN(annotated = false) {
  const h = game.history;
  const rv = annotated ? activeReview() : null;
  const me = Profile.me();
  const date = new Date();
  const ymd = `${date.getFullYear()}.${String(date.getMonth()+1).padStart(2,'0')}.${String(date.getDate()).padStart(2,'0')}`;
  let white = 'White', black = 'Black';
  if (mode === 'play') {
    if (aiColor === 'b') { white = me.name; black = 'Máy'; }
    else if (aiColor === 'w') { white = 'Máy'; black = me.name; }
    else { white = 'Người chơi Trắng'; black = 'Người chơi Đen'; }
  } else if (mode === 'online') {
    try {
      const w = Online.player('w'), b = Online.player('b');
      white = (w && w.name) || white;
      black = (b && b.name) || black;
    } catch {}
  }
  let result = '*';
  const s = game.status();
  const online = mode === 'online' ? Online.outcome() : null;
  const me2 = online ? humanColorForReview() : null;
  if (s === 'checkmate') result = game.turn === 'b' ? '1-0' : '0-1';
  else if (s !== 'playing') result = '1/2-1/2';
  else if (playResult) result = !playResult.winner ? '1/2-1/2' : playResult.winner === 'w' ? '1-0' : '0-1';
  else if (online && me2) { // ván Online kết thúc vì xin thua / hòa thỏa thuận / bỏ ván
    const winner = online.score === 1 ? me2 : online.score === 0 ? opposite(me2) : null;
    result = !winner ? '1/2-1/2' : winner === 'w' ? '1-0' : '0-1';
  }

  const startFen = game.startFen || START_FEN;
  const tags = [
    `[Event "Royal Gambit"]`,
    `[Site "Royal Gambit"]`,
    `[Date "${ymd}"]`,
    `[White "${white.replace(/"/g, '')}"]`,
    `[Black "${black.replace(/"/g, '')}"]`,
    `[Result "${result}"]`,
  ];
  // Ván bắt đầu từ thế riêng (tàn cuộc trong Thư viện, câu đố…): ghi kèm FEN để mở lại được ở web khác
  if (game.c960) tags.push('[Variant "Chess960"]');
  if (startFen !== START_FEN) tags.push('[SetUp "1"]', `[FEN "${startFen}"]`);
  if (rv) tags.push(`[Annotator "${Engine.name()} · Royal Gambit"]`);
  let no = 1, side = 'w';
  try { const s0 = new Chess(startFen); no = s0.fullmove; side = s0.turn; } catch {}
  const moves = [];
  let afterComment = false; // sau một chú thích, nước của Đen phải ghi lại số nước ("12...")
  for (let i = 0; i < h.length; i++) {
    if (side === 'w') moves.push(`${no}.`);
    else if (i === 0 || afterComment) moves.push(`${no}...`);
    moves.push(h[i].san);
    afterComment = false;
    if (rv && i < rv.upto) {
      const cls = rv.cls[i];
      if (PGN_NAG[cls]) moves.push(PGN_NAG[cls]);
      const e = rv.evals[i + 1];
      let note = e != null && Math.abs(e) < 10000 ? `[%eval ${pgnEval(e)}]` : ''; // ±10000 = đã chiếu hết trên bàn
      if (PGN_NAG[cls] && rv.best[i] && cls !== 'brilliant' && cls !== 'great') {
        note += ' ' + I18N.t(`${Coach.CLASS[cls].name}. Nên đi ${rv.best[i]}.`);
      }
      if (note) { moves.push(`{${note.trim()}}`); afterComment = true; }
    }
    if (side === 'b') no++;
    side = opposite(side);
  }
  moves.push(result);
  return tags.join('\n') + '\n\n' + moves.join(' ') + '\n';
}

// FEN của thế đang xem (hoặc live)
function gameToFEN() {
  return (isLiveView() ? game : boardAt(viewPly)).fen();
}

async function copyText(text, okMsg) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast(okMsg || 'Đã sao chép');
  } catch {
    toast('Không sao chép được — hãy thử lại');
  }
}

function bindRecordTools() {
  const pgn = $('copyPgn');
  const fen = $('copyFen');
  if (pgn) pgn.addEventListener('click', () => {
    if (!game.history.length) return toast('Chưa có nước đi');
    copyText(gameToPGN(), 'Đã sao chép PGN');
  });
  // PGN có chú thích Stockfish: tải file .pgn và sao chép luôn
  if ($('copyPgnAn')) $('copyPgnAn').addEventListener('click', () => {
    if (!activeReview()) return toast('Ván này chưa có bản phân tích');
    const text = gameToPGN(true);
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/x-chess-pgn' }));
    a.download = `royal-gambit-phan-tich-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.pgn`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    copyText(text, 'Đã tải và sao chép PGN có chú thích');
  });
  if (fen) fen.addEventListener('click', () => copyText(gameToFEN(), 'Đã sao chép FEN'));
  const go = (fn) => () => {
    if (!game.history.length) return;
    fn();
  };
  if ($('navStart')) $('navStart').addEventListener('click', go(() => setViewPly(0)));
  if ($('navPrev')) $('navPrev').addEventListener('click', go(() => {
    const cur = isLiveView() ? game.history.length : viewPly;
    setViewPly(Math.max(0, cur - 1));
  }));
  if ($('navNext')) $('navNext').addEventListener('click', go(() => {
    if (isLiveView()) return;
    setViewPly(viewPly + 1);
  }));
  if ($('navEnd') || $('navLive')) {
    const toLive = go(() => setViewPly(null));
    if ($('navEnd')) $('navEnd').addEventListener('click', toLive);
    if ($('navLive')) $('navLive').addEventListener('click', toLive);
  }
}

bindRecordTools();

// Phím tắt: Z đi lại · H gợi ý · F xoay · N ván mới · ← → xem lại · Esc về live
document.addEventListener('keydown', e => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === 'z' || k === 'Z') { e.preventDefault(); if (mode === 'play') undo(); }
  else if (k === 'y' || k === 'Y') { e.preventDefault(); if (mode === 'play') redo(); }
  else if (k === 'h' || k === 'H') { e.preventDefault(); if ($('hint') && !$('hint').hidden) showHint(); }
  else if (k === 'f' || k === 'F') { e.preventDefault(); flipped = !flipped; render(); }
  else if (k === 'a' || k === 'A') { e.preventDefault(); toggleEngine(); }
  else if (k === 'n' || k === 'N') { e.preventDefault(); if (mode === 'play') newGameButton(); }
  else if (k === 'ArrowLeft') { e.preventDefault(); if (game.history.length) { const cur = isLiveView() ? game.history.length : viewPly; setViewPly(Math.max(0, cur - 1)); } }
  else if (k === 'ArrowRight') { e.preventDefault(); if (!isLiveView()) setViewPly(viewPly + 1); }
  else if (k === 'Escape') { if (!isLiveView()) { e.preventDefault(); setViewPly(null); } }
  else if (k === '?') { e.preventDefault(); openModal('keysModal'); }
});

// ---------------- Hộp thoại ----------------

function openModal(id) {
  $(id).hidden = false;
  // Ẩn banner câu đố khi mở modal khác
  if (id !== 'puzzleModal' && typeof Puzzles !== 'undefined' && Puzzles.isActive && !Puzzles.isActive()) {
    document.querySelectorAll('#puzzleBanner, .puzzle-banner, .puzzle-banner-panel').forEach(el => el.remove());
  }
}

for (const modal of document.querySelectorAll('.modal:not(.auth-gate)')) {
  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('[data-close]')) modal.hidden = true;
  });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') for (const m of document.querySelectorAll('.modal:not(.auth-gate)')) m.hidden = true;
});

$('resultCoachAsk').addEventListener('click', () => { $('resultModal').hidden = true; Assistant.reviewLatest(); });
$('resultAgain').addEventListener('click', () => {
  $('resultModal').hidden = true;
  if (mode === 'online' && Online.contest()) autoNow();
  else if (mode === 'online') Online.rematch();
  else newGame();
});

// ---------------- Huy hiệu rank (SVG classic) ----------------
// Mỗi rank một biểu tượng kim loại phù hợp giao diện tối cổ điển của web.
let _medalUid = 0;
// Huy hiệu rank kiểu classic (khiên / chevron — cảm hứng Free Fire, không dùng hình tròn)
function rankMedalSVG(icon, color, glow) {
  const c = color || '#f5b83d';
  const g = glow || c;
  const id = 'rm' + (++_medalUid);
  const defs = `
    <defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${c}"/>
        <stop offset="45%" stop-color="${c}"/>
        <stop offset="100%" stop-color="${g}"/>
      </linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff" stop-opacity="0.45"/>
        <stop offset="50%" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" flood-color="#000" flood-opacity="0.55"/>
      </filter>
    </defs>`;
  // Khung khiên classic (đỉnh phẳng, đáy nhọn)
  const shield = `
    <path filter="url(#${id}f)" fill="url(#${id}g)" stroke="${g}" stroke-width="1.5" stroke-linejoin="round"
      d="M32 4 L54 12 V30 C54 44 44 54 32 60 C20 54 10 44 10 30 V12 Z"/>
    <path fill="url(#${id}s)" d="M32 4 L54 12 V28 C54 28 42 20 32 18 C22 20 10 28 10 28 V12 Z" opacity="0.55"/>
    <path fill="none" stroke="#fff" stroke-opacity="0.2" stroke-width="1"
      d="M32 8 L50 14 V30 C50 42 42 50 32 55 C22 50 14 42 14 30 V14 Z"/>`;

  const icons = {
    // Đồng — 1 chevron
    bronze: `${shield}
      <path d="M20 28 L32 22 L44 28 L32 34 Z" fill="#1a1916" opacity="0.35"/>
      <path d="M22 30 L32 25 L42 30 L32 35 Z" fill="#fff" opacity="0.9"/>`,
    // Bạc — 2 chevron
    silver: `${shield}
      <path d="M22 24 L32 19 L42 24 L32 29 Z" fill="#fff" opacity="0.95"/>
      <path d="M22 32 L32 27 L42 32 L32 37 Z" fill="#fff" opacity="0.75"/>`,
    // Vàng — 3 chevron + ngôi sao nhỏ
    gold: `${shield}
      <path d="M22 20 L32 15 L42 20 L32 25 Z" fill="#1a1916" opacity="0.25"/>
      <path d="M22 22 L32 17 L42 22 L32 27 Z" fill="#fff" opacity="0.95"/>
      <path d="M22 30 L32 25 L42 30 L32 35 Z" fill="#fff" opacity="0.8"/>
      <path d="M22 38 L32 33 L42 38 L32 43 Z" fill="#fff" opacity="0.65"/>`,
    // Bạch Kim — kim cương trong khiên
    platinum: `${shield}
      <path d="M32 18 L42 28 L32 44 L22 28 Z" fill="#fff" opacity="0.92"/>
      <path d="M32 22 L38 28 L32 38 L26 28 Z" fill="${g}" opacity="0.5"/>`,
    // Kim Cương — double diamond
    diamond: `${shield}
      <path d="M32 16 L44 28 L32 48 L20 28 Z" fill="none" stroke="#fff" stroke-width="2" opacity="0.95"/>
      <path d="M32 22 L38 28 L32 40 L26 28 Z" fill="#fff" opacity="0.85"/>`,
    // Cao Thủ — vương miện
    master: `${shield}
      <path d="M18 36 H46 V40 H18 Z" fill="#fff" opacity="0.85"/>
      <path d="M20 36 L24 22 L32 30 L40 22 L44 36 Z" fill="#fff" opacity="0.95"/>
      <circle cx="24" cy="22" r="2.2" fill="#fff"/><circle cx="32" cy="20" r="2.2" fill="#fff"/><circle cx="40" cy="22" r="2.2" fill="#fff"/>`,
    // Thách Đấu — ngôi sao lớn
    challenger: `${shield}
      <path d="M32 16l3.2 8.8h9.2l-7.4 5.4 2.8 8.8L32 34.2l-7.8 5.8 2.8-8.8-7.4-5.4h9.2z"
        fill="#fff" opacity="0.95"/>`,
  };
  const body = icons[icon] || icons.bronze;
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${defs}${body}</svg>`;
}

function rankBadgeHTML(rankOrTier, size) {
  // rankOrTier: object from rankOf() or RANKS[i] or {name,color,icon,glow}
  let r = rankOrTier;
  if (typeof rankOrTier === 'number') r = Profile.RANKS[rankOrTier] || Profile.RANKS[0];
  if (!r) return '';
  const icon = r.icon || (Profile.RANKS[r.tier] && Profile.RANKS[r.tier].icon) || 'bronze';
  const color = r.color || '#f5b83d';
  const glow = r.glow || color;
  const name = r.name || '';
  const sz = size || '';
  const cls = 'rank-badge' + (sz ? ' ' + sz : '');
  return `<span class="${cls}" style="--rk:${color};--rk2:${glow}" title="${name}">
    <span class="rb-medal">${rankMedalSVG(icon, color, glow)}</span>
    ${name ? `<span class="rb-name">${name}</span>` : ''}
  </span>`;
}

function rankMedalOnly(rankOrTier) {
  let r = rankOrTier;
  if (typeof rankOrTier === 'number') r = Profile.RANKS[rankOrTier] || Profile.RANKS[0];
  if (!r) return '';
  const icon = r.icon || (Profile.RANKS[r.tier] && Profile.RANKS[r.tier].icon) || 'bronze';
  const color = r.color || '#f5b83d';
  const glow = r.glow || color;
  return `<span class="rb-medal" style="--rk:${color}" title="${r.name || ''}">${rankMedalSVG(icon, color, glow)}</span>`;
}

// Hộp thoại rank: rank hiện tại, luật cộng/trừ exp và danh sách các rank
function openRank() {
  const R = Profile.rules;
  const me = Profile.me();
  const r = Profile.rankOf(me.exp);
  const stars = r.top
    ? `<span class="on">★</span> × ${r.stars}`
    : Array.from({ length: R.starsPerRank }, (_, i) => `<span class="${i < r.stars ? 'on' : ''}">★</span>`).join('');
  const note = r.top
    ? `Rank cao nhất · Tổng ${r.exp} exp`
    : `${r.inStar}/${R.perStar} exp tới sao tiếp theo · Tổng ${r.exp} exp`;
  const cur = $('rankCurrent');
  cur.style.setProperty('--rk', r.color);
  cur.innerHTML = `${rankBadgeHTML(r)}
    <div class="rk-stars">${stars}</div>
    <div class="progress"><div class="progress-bar" style="width:${100 * r.inStar / R.perStar}%;background:${r.color}"></div></div>
    <p class="muted">${note}</p>`;

  const fmt = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  $('rankRules').innerHTML = `<span class="up">Thắng<b>${fmt(R.win)}</b></span>
    <span>Hòa<b>${fmt(R.draw)}</b></span>
    <span class="down">Thua<b>${fmt(R.loss)}</b></span>`;
  $('rankHint').textContent = `Rank chỉ tính ván Online · ${R.perStar} exp = 1 sao · đủ ${R.starsPerRank} sao thì lên rank tiếp theo.`;

  const list = $('rankTiers');
  list.innerHTML = '';
  Profile.RANKS.forEach((t, i) => {
    const li = document.createElement('li');
    li.className = i === r.tier ? 'cur' : i < r.tier ? 'done' : 'locked';
    li.style.setProperty('--rk', t.color);
    li.innerHTML = `${rankMedalOnly(t)}<b></b><small></small>`;
    li.querySelector('b').textContent = t.name;
    li.querySelector('small').textContent = i === 0 ? 'Khởi đầu' : `từ ${i * R.perRank} exp`;
    list.appendChild(li);
  });
  openModal('rankModal');
}

// ---------------- Trang hồ sơ ----------------
// #profile = hồ sơ của mình (kèm cài đặt), #profile/<uid> = hồ sơ người khác
// (bấm tên trên bảng xếp hạng hoặc bảng điểm contest). Huy chương bấm được để mở contest đó.

const ELO_CLASSES = [[0, 'Người mới'], [700, 'Cơ bản'], [1000, 'Trung cấp'], [1200, 'Expert'], [1500, 'Cao thủ'], [1800, 'Chuyên gia'], [2100, 'Huyền thoại']];
function eloClass(elo) {
  let name = ELO_CLASSES[0][1];
  for (const [min, n] of ELO_CLASSES) if (elo >= min) name = n;
  return name;
}

let pfView = null;  // { p, hist }: hồ sơ đang xem (hist = null khi đang tải lịch sử contest)
let pfToken = 0;    // bỏ qua kết quả tải của lần mở trước

function renderProfileAvatar() {
  if (!pfView || !pfView.p.me) return;
  const me = Profile.me();
  pfView.p.photo = me.photo;
  setAvatar($('profileAvatar'), { name: me.name, photo: me.photo, me: true, uid: Profile.uid() }, 'w');
  $('avatarRemove').hidden = !me.photo;
}

// uid trong địa chỉ trang, '' = của mình, null = không ở trang hồ sơ
function profileRoute() {
  const m = /^#profile(?:\/([^/?#]+))?$/.exec(location.hash);
  if (!m) return null;
  return m[1] ? decodeURIComponent(m[1]) : '';
}

function openProfile(uid) {
  const target = uid && uid !== Profile.uid() ? '#profile/' + encodeURIComponent(uid) : '#profile';
  if (location.hash === target) routeProfile();
  else location.hash = target;
}

function closeProfilePage() {
  if (profileRoute() == null && $('profilePage').hidden) return;
  if (profileRoute() != null) history.pushState(null, '', location.pathname + location.search);
  routeProfile();
}

function routeProfile() {
  const route = entered ? profileRoute() : null;
  const page = $('profilePage');
  if (route == null) {
    page.hidden = true;
    document.body.dataset.page = '';
    pfView = null;
    pfToken++;
    applyHome();
    return;
  }
  for (const m of document.querySelectorAll('.modal:not(.auth-gate)')) m.hidden = true;
  page.hidden = false;
  document.body.dataset.page = 'profile';
  applyHome();
  window.scrollTo(0, 0);
  loadProfilePage(route || Profile.uid());
}
window.addEventListener('hashchange', routeProfile);

// ---------------- Trang chủ ----------------
// Trang chủ che bàn cờ (giống trang hồ sơ). Mọi lối vào bàn cờ (đổi chế độ, ván mới, ván online bắt đầu) gọi showBoard().

let entered = false; // đã qua màn đăng nhập
let homeOpen = false;
let coachOpen = false; // trang Trợ lý Royal Gambit (assistant.js), che bàn cờ giống Trang chủ
let homeTimer = null;
const homeCache = { contests: null, contestsAt: 0, top: null, topAt: 0 };
const homeVisible = () => !$('homePage').hidden;

function applyHome() {
  const coach = coachOpen && entered && profileRoute() == null;
  const show = homeOpen && !coach && entered && profileRoute() == null;
  $('homePage').hidden = !show;
  const cp = $('coachPage');
  const coachWas = !cp.hidden;
  cp.hidden = !coach;
  if (document.body.dataset.page !== 'profile') document.body.dataset.page = coach ? 'coach' : show ? 'home' : '';
  $('homeTab').setAttribute('aria-selected', String(show));
  $('aiTab').setAttribute('aria-selected', String(coach));
  for (const tab of document.querySelectorAll('.tab[data-mode]')) tab.setAttribute('aria-selected', String(!show && !coach && document.body.dataset.page !== 'profile' && tab.dataset.mode === mode));
  if (coach && !coachWas && typeof Assistant !== 'undefined') Assistant.render();
  clearInterval(homeTimer);
  homeTimer = null;
  if (show) {
    renderHome();
    homeTimer = setInterval(tickHome, 1000);
  }
}

function openHome() {
  if (!entered) return;
  homeOpen = true;
  coachOpen = false;
  if (profileRoute() != null) closeProfilePage();
  else applyHome();
  window.scrollTo(0, 0);
}

function leaveHome() {
  if (!homeOpen && !coachOpen) return;
  homeOpen = coachOpen = false;
  applyHome();
}

// Trang Trợ lý Royal Gambit
function openCoach() {
  if (!entered) return;
  coachOpen = true;
  homeOpen = false;
  if (profileRoute() != null) closeProfilePage();
  else applyHome();
  window.scrollTo(0, 0);
}

// Đưa người chơi về bàn cờ (đóng Trang chủ / trang hồ sơ)
function showBoard() {
  if (!entered || restoringGame) return; // đang khôi phục ván lúc vào web: giữ Trang chủ / trang được mở bằng link
  leaveHome();
  closeProfilePage();
}

function renderHome() {
  const me = Profile.me();
  const rank = Profile.rankOf(me.exp);
  const R = Profile.rules;
  setAvatar($('hmAvatar'), { name: me.name, photo: me.photo, me: true, uid: Profile.uid() }, 'w');
  const h = new Date().getHours();
  $('hmGreet').textContent = h < 5 ? 'Chúc một đêm nhiều nước hay' : h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  $('hmName').innerHTML = nameHtml(me.name, me.title);
  const pct = rank.top ? 100 : Math.round(100 * rank.inStar / R.perStar);
  $('hmRank').innerHTML = `<button type="button" class="hm-rank-btn" title="Xem luật rank">${rankMedalOnly(rank)}
      <span class="hm-rank-text"><b style="color:${rank.color}">${rank.name}</b><span class="rk-stars">${starsHTML(rank)}</span></span></button>
    <span class="hm-exp" title="Exp tới ngôi sao tiếp theo"><span class="hm-exp-bar"><i style="width:${pct}%;background:${rank.color}"></i></span>
      <small>${rank.top ? '<span>Rank cao nhất</span>' : `${rank.inStar}/${R.perStar} exp`}</small></span>`;
  $('hmRank').querySelector('.hm-rank-btn').addEventListener('click', openRank);
  // Chế độ khách: không có rank / Elo, mời đăng nhập
  let gb = $('hmGuest');
  if (Profile.isGuest()) {
    $('hmRank').innerHTML = '<span class="hm-guest-chip">Chế độ khách</span>';
    if (!gb) {
      gb = document.createElement('div');
      gb.id = 'hmGuest';
      gb.className = 'hm-guest';
      gb.innerHTML = '<span><b>Bạn đang chơi với tư cách khách</b><small>Đăng nhập (hoặc dùng Google) để có rank, Elo, chơi Online, tham gia contest và đồng bộ nhật ký giữa các máy.</small></span><button type="button" class="primary">Đăng nhập / Đăng ký</button>';
      gb.querySelector('button').addEventListener('click', leaveGuest);
      $('hmStats').before(gb);
    }
    gb.hidden = false;
  } else if (gb) gb.hidden = true;

  const hist = typeof GameHistory !== 'undefined' ? GameHistory.read() : [];
  const res = hist.map(g => GameHistory.outcome(g)); // ván 2 người không tính vào tỉ lệ thắng
  const wins = res.filter(c => c === 'win').length;
  const decided = res.filter(c => c).length;
  const learn = typeof Learn !== 'undefined' && Learn.summary ? Learn.summary() : null;
  const pz = typeof Puzzles !== 'undefined' && Puzzles.summary ? Puzzles.summary() : null;
  const stat = (ic, val, label, cls = '', title = '') =>
    `<div class="hm-stat ${cls}"${title ? ` title="${title}"` : ''}><svg class="ic"><use href="#${ic}"/></svg><b>${val}</b><small>${label}</small></div>`;
  $('hmStats').innerHTML =
    stat('i-star', Profile.isGuest() ? '—' : me.elo, 'Elo', 'gold', 'Elo hiện tại') +
    stat('i-swords', hist.length, 'Ván đã chơi', '', 'Số ván trong nhật ký trên máy này') +
    stat('i-trophy', decided ? Math.round(100 * wins / decided) + '%' : '—', 'Tỉ lệ thắng', 'green') +
    stat('i-flame', learn ? learn.streak : 0, 'Chuỗi ngày học', 'flame') +
    stat('i-puzzle', pz ? `${pz.solved}<small>/${pz.total}</small>` : '—', 'Câu đố đã giải', 'blue');

  renderHomeResume();
  renderHomeDaily(pz);
  renderHomeTodo(pz, learn, hist);
  renderHomeRecent(hist);
  renderHomeOpening();
  if (typeof Assistant !== 'undefined') Assistant.homeCard($('hmCoach'));
  if (typeof PWA !== 'undefined') PWA.render();
  loadHomeContests();
  loadHomeTop();
}

// Ván đang dở: nhắc quay lại bàn cờ
function renderHomeResume() {
  const box = $('hmResume');
  let title = '', sub = '';
  const n = Math.ceil(game.history.length / 2);
  if (mode === 'online' && Online.inGame()) { title = 'Ván Online đang diễn ra'; sub = $('topName').textContent; }
  else if (mode === 'learn' && Learn.inLesson()) { title = 'Bài học đang dở'; }
  else if (mode === 'play' && typeof Puzzles !== 'undefined' && Puzzles.isActive()) { title = 'Câu đố đang giải'; }
  else if (mode === 'play' && game.history.length && !playResult && !game.isGameOver()) {
    title = aiColor === 'none' ? 'Ván 2 người đang dở' : 'Ván đấu máy đang dở';
    if (aiColor !== 'none') sub = $('topName').textContent;
  }
  box.hidden = !title;
  if (!title) { box.innerHTML = ''; return; }
  box.innerHTML = `<span class="hm-resume-board lib-card-board lib-frame">${Library.fenBoard(gameToFEN(), flipped)}</span>
    <span class="hm-resume-main"><span class="hm-live-dot"></span><b>${title}</b>
      <small>${sub ? `<span class="hm-resume-opp"></span> · ` : ''}${mode === 'learn' ? '' : `<span>${n}</span> <span>nước</span>`}</small></span>
    <button type="button" class="primary hm-resume-go"><svg class="ic"><use href="#i-play"/></svg>Tiếp tục</button>`;
  const opp = box.querySelector('.hm-resume-opp');
  if (opp) opp.textContent = sub;
  box.querySelector('.hm-resume-go').addEventListener('click', showBoard);
}

const PZ_LV = { 'Dễ': 1, 'Trung bình': 2, 'Khó': 3 };
function renderHomeDaily(pz) {
  const box = $('hmDaily');
  if (!pz) { box.hidden = true; return; }
  const d = pz.daily;
  const now = new Date();
  box.innerHTML = `<button type="button" class="hm-daily-btn${pz.doneToday ? ' done' : ''}">
      <span class="pz-board lib-card-board lib-frame gold">${pz.board}</span>
      <span class="hm-daily-main">
        <span class="pz-ribbon"><svg class="ic"><use href="#i-star"/></svg>Câu đố hôm nay · ${p2(now.getDate())}/${p2(now.getMonth() + 1)}</span>
        <b class="hm-daily-title"></b>
        <span class="pz-chips"><span class="pz-lv lv-${PZ_LV[d.level] || 2}">${d.level}</span><span class="pz-chip"><span class="pz-side ${pz.side}"></span>${pz.side === 'w' ? 'Trắng đi' : 'Đen đi'}</span><span class="pz-chip">${pz.moves} nước</span></span>
        <span class="hm-daily-theme"></span>
        <span class="hm-daily-foot">
          <span class="pz-go">${pz.doneToday ? '✓ Đã giải hôm nay · giải lại' : 'Giải ngay'}</span>
          <span class="hm-daily-streak" title="Số ngày liên tiếp giải câu đố hôm nay"><svg class="ic"><use href="#i-flame"/></svg><b>${pz.streak}</b> ngày</span>
        </span>
      </span>
    </button>`;
  box.querySelector('.hm-daily-title').textContent = d.title;
  box.querySelector('.hm-daily-theme').textContent = 'Chủ đề: ' + d.theme;
  box.querySelector('button').addEventListener('click', () => Puzzles.playDaily());
}

function renderHomeTodo(pz, learn, hist) {
  const today = new Date().toDateString();
  const playedToday = hist.filter(g => new Date(g.at).toDateString() === today).length;
  const due = typeof Coach !== 'undefined' ? Coach.due().length : 0;
  const items = [];
  if (pz) items.push({ done: pz.doneToday, ic: 'i-puzzle', t: 'Giải câu đố hôm nay', s: pz.doneToday ? 'Đã xong' : 'Mỗi ngày một thế cờ mới', go: () => Puzzles.playDaily() });
  if (learn) items.push({ done: learn.today >= learn.goal, ic: 'i-cap', t: 'Đạt mục tiêu học hằng ngày', s: `${Math.min(learn.today, learn.goal)}/${learn.goal} XP`, pct: Math.min(1, learn.today / learn.goal), go: () => { leaveHome(); setMode('learn'); } });
  items.push({ done: !due, ic: 'i-target', t: 'Ôn sổ luyện lỗi', s: due ? `${due} thế cờ đến hạn` : 'Không có thế cờ nào đến hạn', go: () => (due ? Puzzles.startReview() : Puzzles.open()) });
  items.push({ done: playedToday > 0, ic: 'i-swords', t: 'Chơi ít nhất 1 ván', s: playedToday ? `${playedToday} ván hôm nay` : 'Đấu máy hoặc Online', go: () => { leaveHome(); setMode('play'); } });
  const done = items.filter(x => x.done).length;
  $('hmTodoCount').innerHTML = `<b>${done}</b>/${items.length}`;
  const box = $('hmTodo');
  box.innerHTML = '';
  for (const it of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hm-todo-item' + (it.done ? ' done' : '');
    b.innerHTML = `<span class="hm-check"><svg class="ic"><use href="#${it.done ? 'i-check' : it.ic}"/></svg></span>
      <span class="hm-todo-text"><b>${it.t}</b><small>${it.s}</small>${it.pct != null ? `<span class="hm-mini-bar"><i style="width:${Math.round(100 * it.pct)}%"></i></span>` : ''}</span>
      <svg class="ic hm-chev"><use href="#i-chevron-right"/></svg>`;
    b.addEventListener('click', it.go);
    box.appendChild(b);
  }
  box.closest('.hm-card').classList.toggle('all-done', done === items.length);
}

function renderHomeRecent(hist) {
  const box = $('hmRecent');
  if (!hist.length) {
    box.innerHTML = `<div class="hm-empty"><p>Chưa có ván nào. Chơi ván đầu tiên nhé!</p><button type="button" class="primary" data-go="play"><svg class="ic"><use href="#i-play"/></svg>Chơi ngay</button></div>`;
    return;
  }
  box.innerHTML = '';
  for (const g of hist.slice(0, 5)) {
    const r = GameHistory.label(g);
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'hm-game';
    const elo = Number.isFinite(g.elo) && g.elo ? `<span class="hm-elo ${g.elo > 0 ? 'up' : 'down'}">${g.elo > 0 ? '+' : ''}${g.elo}</span>` : '';
    row.innerHTML = `<span class="hm-res ${r.c}">${r.t}</span>
      <span class="hm-game-main"><b></b><small><svg class="ic"><use href="#${g.mode === 'online' ? 'i-globe' : g.mode === 'import' ? 'i-download' : 'i-cpu'}"/></svg><span>${g.mode === 'online' ? 'Online' : g.mode === 'import' ? 'Ván nhập' : /^2 người/.test(g.title || '') ? '2 người' : 'Đấu máy'}</span> · <span>${g.moves || 0}</span> <span>nước</span>${Number.isFinite(g.acc) ? ` · <span>${Math.round(g.acc)}%</span>` : ''}</small></span>
      ${elo}<span class="hm-when">${timeAgo(g.at)}</span>`;
    row.querySelector('b').textContent = g.opp ? (g.color === 'b' ? '♚ ' : '♔ ') + g.opp : g.title;
    row.addEventListener('click', () => GameHistory.open());
    box.appendChild(row);
  }
}

function renderHomeOpening() {
  const box = $('hmOpening');
  const day = typeof Library !== 'undefined' && Library.ofDay ? Library.ofDay() : null;
  if (!day) { box.hidden = true; return; }
  const o = day.o;
  box.innerHTML = `<header class="hm-card-head"><h2><svg class="ic"><use href="#i-library"/></svg>Khai cuộc hôm nay</h2><button type="button" class="hm-link" data-go="library">Thư viện<svg class="ic"><use href="#i-chevron-right"/></svg></button></header>
    <button type="button" class="hm-open-btn">
      <span class="lib-card-board lib-frame">${day.board}</span>
      <span class="hm-open-main"><span class="lib-tag ${o.cat}">${day.cat}</span><b></b><small class="hm-open-en"></small><code class="hm-open-moves"></code><span class="hm-open-desc"></span></span>
    </button>`;
  box.querySelector('b').textContent = o.nameVi;
  box.querySelector('.hm-open-en').textContent = o.name;
  box.querySelector('.hm-open-moves').textContent = o.moves;
  box.querySelector('.hm-open-desc').textContent = o.desc;
  box.querySelector('.hm-open-btn').addEventListener('click', () => Library.show(o.id));
}

async function loadHomeContests() {
  const box = $('hmContest');
  if (!homeCache.contests || Date.now() - homeCache.contestsAt > 60000) {
    if (!homeCache.contests) box.innerHTML = '<p class="hm-muted">Đang tải…</p>';
    try {
      homeCache.contests = await Contest.list();
      homeCache.contestsAt = Date.now();
    } catch {
      if (!homeCache.contests) box.innerHTML = '<p class="hm-muted error">Không tải được danh sách contest.</p>';
      return;
    }
  }
  if (!homeVisible()) return;
  const now = Date.now();
  const live = homeCache.contests.filter(c => Contest.phase(c, now) === 'live').sort((a, b) => a.end - b.end);
  const next = homeCache.contests.filter(c => Contest.phase(c, now) === 'upcoming').sort((a, b) => a.start - b.start);
  const show = live.concat(next).slice(0, 2);
  if (!show.length) {
    box.innerHTML = `<div class="hm-empty small"><svg class="ic"><use href="#i-calendar"/></svg><p>Chưa có contest nào sắp diễn ra.</p></div>`;
    return;
  }
  box.innerHTML = '';
  for (const c of show) {
    const ph = Contest.phase(c, now);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hm-ct ' + ph;
    b.innerHTML = `<span class="hm-ct-badge">${ph === 'live' ? '<span class="hm-live-dot"></span>Đang diễn ra' : 'Sắp diễn ra'}</span>
      <b></b>
      <span class="hm-ct-time"><svg class="ic"><use href="#i-clock"/></svg><span>${ph === 'live' ? 'Kết thúc sau' : 'Bắt đầu sau'}</span> <b data-cd="${ph === 'live' ? c.end : c.start}">${fmtSpan((ph === 'live' ? c.end : c.start) - now)}</b></span>`;
    b.querySelector('b').textContent = c.name;
    b.addEventListener('click', () => openContestById(c.id));
    box.appendChild(b);
  }
}

async function loadHomeTop() {
  const box = $('hmTop');
  if (!homeCache.top || Date.now() - homeCache.topAt > 120000) {
    if (!homeCache.top) box.innerHTML = '<p class="hm-muted">Đang tải…</p>';
    try {
      homeCache.top = (await Profile.leaderboard('elo')).slice().sort((a, b) => (b.elo || 0) - (a.elo || 0));
      homeCache.topAt = Date.now();
    } catch {
      if (!homeCache.top) box.innerHTML = '<p class="hm-muted">Không tải được bảng xếp hạng.</p>';
      return;
    }
  }
  if (!homeVisible()) return;
  const rows = homeCache.top;
  if (!rows.length) { box.innerHTML = '<p class="hm-muted">Chưa có ai trên bảng xếp hạng.</p>'; return; }
  box.innerHTML = '';
  const meIdx = rows.findIndex(r => r.me);
  const add = (r, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hm-top-row' + (r.me ? ' me' : '') + (i < 3 ? ' p' + (i + 1) : '');
    b.innerHTML = `<span class="hm-top-pos">${i + 1}</span><span class="avatar"></span><span class="hm-top-name"></span><span class="hm-top-elo">${r.elo || 0}</span>`;
    // Dòng của mình: lấy ảnh mới nhất (danh sách được giữ 2 phút, có thể tải trước khi đồng bộ xong ảnh)
    setAvatar(b.querySelector('.avatar'), { name: r.name, photo: (r.me && Profile.me().photo) || r.photo, me: r.me, uid: r.uid }, 'w');
    b.querySelector('.hm-top-name').innerHTML = nameHtml(r.name, r.title);
    b.addEventListener('click', () => openProfile(r.uid));
    box.appendChild(b);
  };
  rows.slice(0, 5).forEach(add);
  if (meIdx >= 5) {
    box.insertAdjacentHTML('beforeend', '<div class="hm-top-gap">⋯</div>');
    add(rows[meIdx], meIdx);
  }
}

function tickHome() {
  if (!homeVisible()) return;
  const now = Date.now();
  let ended = false;
  for (const el of $('hmContest').querySelectorAll('[data-cd]')) {
    const left = Number(el.dataset.cd) - now;
    if (left <= 0) ended = true;
    el.textContent = fmtSpan(left);
  }
  if (ended) loadHomeContests();
}

const HOME_GO = {
  play: () => { showBoard(); setMode('play'); },
  online: () => { showBoard(); setMode('online'); },
  learn: () => { showBoard(); setMode('learn'); },
  puzzle: () => Puzzles.open(),
  history: () => GameHistory.open(),
  library: () => Library.open(),
  contest: () => openContests(),
  leaderboard: () => openLeaderboard(),
  ai: () => Assistant.open(),
};
$('homePage').addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b && HOME_GO[b.dataset.go]) HOME_GO[b.dataset.go]();
});
$('homeTab').addEventListener('click', openHome);
document.querySelector('.topbar .brand').addEventListener('click', e => {
  if (!entered) return;
  e.preventDefault();
  openHome();
});

const selfPlayer = () => ({ ...Profile.me(), uid: Profile.uid(), me: true, owner: Profile.isOwner(), admin: Profile.isGrantedAdmin(), lastGame: 0 });

async function loadProfilePage(id, fresh = false) {
  const token = ++pfToken;
  const self = id === Profile.uid();
  $('pfError').hidden = true;
  $('pfBody').hidden = false;
  if (self) renderProfilePage(selfPlayer(), null);
  else if (!pfView || pfView.p.uid !== id) renderProfileSkeleton();
  let p = null, hist = [];
  try {
    [p, hist] = await Promise.all([
      self ? selfPlayer() : Profile.player(id),
      Contest.history(id, fresh).catch(() => []),
    ]);
  } catch { p = null; }
  if (token !== pfToken) return;
  if (!p) {
    $('pfHero').hidden = true;
    $('pfBody').hidden = true;
    $('pfError').hidden = false;
    $('pfError').textContent = 'Không tìm thấy người chơi này, hoặc không tải được dữ liệu. Kiểm tra mạng rồi bấm Tải lại.';
    return;
  }
  renderProfilePage(p, hist);
  if (typeof Friends !== 'undefined') Friends.profileButtons(id, p.name);
}

function renderProfileSkeleton() {
  $('pfHero').hidden = false;
  $('pfName').textContent = 'Đang tải…';
  for (const id of ['pfChips', 'pfRankLine', 'pfMedalStrip', 'pfElo', 'pfEloClass', 'pfTiles', 'pfWdl', 'pfMedalCounts', 'pfMedals', 'pfContests', 'pfRankCard']) $(id).innerHTML = '';
  $('profileAvatar').innerHTML = '';
  $('profileAvatar').style.background = '';
}

function starsHTML(r) {
  const R = Profile.rules;
  if (r.top) return `<span class="on">★</span><small>×${r.stars}</small>`;
  return Array.from({ length: R.starsPerRank }, (_, i) => `<span class="${i < r.stars ? 'on' : ''}">★</span>`).join('');
}

function timeAgo(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 90) return 'vừa xong';
  if (s < 3600) return `${Math.round(s / 60)} phút trước`;
  if (s < 86400) return `${Math.round(s / 3600)} giờ trước`;
  if (s < 30 * 86400) return `${Math.round(s / 86400)} ngày trước`;
  const d = new Date(t);
  return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function renderProfilePage(p, hist) {
  pfView = { p, hist };
  const rank = Profile.rankOf(p.exp);
  const medals = (hist || []).filter(h => h.medal);
  const counts = Contest.count(medals.map(m => ({ place: m.medal })));

  // ----- Phần đầu trang -----
  const hero = $('pfHero');
  hero.hidden = false;
  hero.style.setProperty('--rk', rank.color);
  setAvatar($('profileAvatar'), { name: p.name, photo: p.photo, me: true, uid: p.uid, frame: p.me ? undefined : p.frame }, 'w');
  $('profileAvatar').classList.toggle('editable', !!p.me);
  $('profileAvatar').title = p.me ? 'Đổi ảnh đại diện' : '';
  $('pfAvatarEdit').hidden = !p.me;
  $('pfName').innerHTML = nameHtml(p.name, p.title);
  const chips = [];
  if (p.owner) chips.push('<span class="role-badge">Chủ web</span>');
  else if (p.admin) chips.push('<span class="role-badge">Admin</span>');
  if (p.me) chips.push('<span class="pf-chip">Bạn</span>');
  $('pfChips').innerHTML = chips.join('');
  $('pfRankLine').innerHTML = `${rankMedalOnly(rank)}<b style="color:${rank.color}">${rank.name}</b>
    <span class="pf-stars">${starsHTML(rank)}</span><span class="pf-dot">·</span><span>${rank.exp} exp</span>`
    + (p.lastGame ? `<span class="pf-dot">·</span><span>Hoạt động ${timeAgo(p.lastGame)}</span>` : '');
  const strip = $('pfMedalStrip');
  strip.innerHTML = '';
  counts.forEach((n, k) => { if (n) strip.appendChild(medalChip(k + 1, n)); });
  $('pfElo').textContent = p.elo;
  $('pfEloClass').textContent = p.placed ? eloClass(p.elo) : 'Chưa chọn trình độ';

  // ----- Ô số liệu -----
  const winRate = p.games ? Math.round(100 * p.wins / p.games) : null;
  const acc = p.me && typeof Coach !== 'undefined' ? Coach.averageAccuracy() : null;
  const tiles = [
    acc != null ? ['Độ chính xác', acc + '%', 'trung bình 10 ván gần nhất'] : ['Ván tính Elo', p.eloGames, 'cả ván đấu máy'],
    ['Ván Online', p.games, 'tính rank'],
    ['Tỉ lệ thắng', winRate == null ? '–' : winRate + '%', 'ván Online'],
    ['Contest đã dự', hist ? hist.length : '…', medals.length ? `${medals.length} huy chương` : 'chưa có huy chương'],
  ];
  $('pfTiles').innerHTML = tiles.map(([k, v, s]) => `<div class="pf-tile"><span>${k}</span><b>${v}</b><small>${s}</small></div>`).join('');

  // ----- Thắng / hòa / thua -----
  const wdl = $('pfWdl');
  if (!p.games) {
    wdl.innerHTML = `<p class="pf-empty">${p.me ? 'Bạn chưa chơi ván Online nào.' : 'Người chơi này chưa chơi ván Online nào.'}</p>`;
    $('pfWdlNote').textContent = '';
  } else {
    const parts = [['win', 'Thắng', p.wins], ['draw', 'Hòa', p.draws], ['loss', 'Thua', p.losses]];
    const pct = n => Math.round(100 * n / p.games);
    wdl.innerHTML = `<div class="pf-wdl-bar">${parts.filter(x => x[2]).map(([c, , n]) => `<span class="${c}" style="flex:${n}"></span>`).join('')}</div>
      <div class="pf-wdl-legend">${parts.map(([c, t, n]) => `<span class="${c}"><i></i>${t}<b>${n}</b><small>${pct(n)}%</small></span>`).join('')}</div>`;
    $('pfWdlNote').textContent = `${p.games} ván`;
  }

  // ----- Biểu đồ Elo (chỉ của mình: lịch sử lưu trên máy này) -----
  $('pfEloCard').hidden = !p.me;
  if (p.me) renderEloChart();

  renderProfileMedals(p, hist, medals, counts);
  renderProfileContests(p, hist);
  renderProfileSide(p, rank);
}

// Biểu đồ đường Elo theo từng ván, có đường dóng và chú thích khi rê chuột / chạm
function renderEloChart() {
  const box = $('pfEloChart');
  const me = Profile.me();
  const pts = Profile.eloHistory();
  if (!pts.length || pts[pts.length - 1][1] !== me.elo) pts.push([Date.now(), me.elo]);
  const vals = pts.map(x => x[1]);
  const hi = Math.max(...vals), lo = Math.min(...vals);
  $('pfEloNote').textContent = pts.length > 1 ? `Cao nhất ${hi} · Thấp nhất ${lo}` : '';
  if (pts.length < 2) {
    box.innerHTML = '<p class="pf-empty">Chơi vài ván tính Elo (Online hoặc đấu máy) để thấy biểu đồ. Lịch sử Elo được lưu trên máy này.</p>';
    return;
  }
  const W = Math.max(280, box.clientWidth || 560), H = 190;
  const pad = { l: 40, r: 14, t: 14, b: 26 };
  let yMin = Math.floor((lo - 20) / 50) * 50, yMax = Math.ceil((hi + 20) / 50) * 50;
  if (yMax - yMin < 100) yMax = yMin + 100;
  const step = (yMax - yMin) / 50 > 6 ? Math.ceil((yMax - yMin) / 4 / 50) * 50 : 50;
  const x = i => pad.l + (W - pad.l - pad.r) * (i / (pts.length - 1));
  const y = v => pad.t + (H - pad.t - pad.b) * (1 - (v - yMin) / (yMax - yMin));
  let grid = '';
  for (let v = yMin; v <= yMax; v += step) {
    grid += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${pad.l - 8}" y="${y(v) + 4}" class="axis" text-anchor="end">${v}</text>`;
  }
  const line = pts.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(q[1]).toFixed(1)}`).join('');
  const area = `${line}L${x(pts.length - 1).toFixed(1)},${H - pad.b}L${pad.l},${H - pad.b}Z`;
  const fmtDay = t => { const d = new Date(t); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`; };
  const last = pts.length - 1;
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Elo qua ${pts.length} lần ghi, từ ${vals[0]} tới ${me.elo}">
      <defs><linearGradient id="pfEloFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
      ${grid}
      <path d="${area}" fill="url(#pfEloFill)"/>
      <path d="${line}" class="ln"/>
      <circle cx="${x(last)}" cy="${y(vals[last])}" r="4.5" class="end"/>
      <text x="${pad.l}" y="${H - 6}" class="axis">${fmtDay(pts[0][0])}</text>
      <text x="${W - pad.r}" y="${H - 6}" class="axis" text-anchor="end">${fmtDay(pts[last][0])}</text>
      <line class="cross" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/>
      <circle class="hot" r="5" visibility="hidden"/>
      <rect class="hit" x="${pad.l}" y="0" width="${W - pad.l - pad.r}" height="${H}" fill="transparent"/>
    </svg><div class="pf-tip" hidden></div>`;
  const svg = box.querySelector('svg'), tip = box.querySelector('.pf-tip');
  const cross = svg.querySelector('.cross'), hot = svg.querySelector('.hot');
  const show = e => {
    const r = svg.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    const i = Math.max(0, Math.min(last, Math.round((px - pad.l) / (W - pad.l - pad.r) * last)));
    const cx = x(i), cy = y(vals[i]);
    cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
    hot.setAttribute('cx', cx); hot.setAttribute('cy', cy); hot.setAttribute('visibility', 'visible');
    const d = i ? vals[i] - vals[i - 1] : 0;
    tip.innerHTML = `<b>${vals[i]} Elo</b>${i ? ` <span class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : '−'}${Math.abs(d)}</span>` : ''}<small>${fmtDate(pts[i][0])}</small>`;
    tip.hidden = false;
    const left = cx * (r.width / W);
    tip.style.left = Math.max(4, Math.min(r.width - tip.offsetWidth - 4, left - tip.offsetWidth / 2)) + 'px';
    tip.style.top = Math.max(0, cy * (r.height / H) - tip.offsetHeight - 12) + 'px';
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); hot.setAttribute('visibility', 'hidden'); };
  const hit = svg.querySelector('.hit');
  hit.addEventListener('pointermove', show);
  hit.addEventListener('pointerdown', show);
  hit.addEventListener('pointerleave', hide);
}

let pfResizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(pfResizeTimer);
  pfResizeTimer = setTimeout(() => { if (pfView && pfView.p.me && !$('profilePage').hidden) renderEloChart(); }, 150);
});

function renderProfileMedals(p, hist, medals, counts) {
  const countsBox = $('pfMedalCounts');
  countsBox.innerHTML = '';
  [1, 2, 3].forEach(place => {
    const n = counts[place - 1];
    const card = document.createElement('div');
    card.className = 'pf-medal-count ' + MEDAL_CLS[place] + (n ? '' : ' none');
    card.appendChild(medalEl(place));
    card.insertAdjacentHTML('beforeend', `<b>${n}</b><span>${MEDAL_NAME[place]}</span>`);
    countsBox.appendChild(card);
  });
  const box = $('pfMedals');
  box.innerHTML = '';
  if (!hist) { box.innerHTML = '<p class="pf-empty">Đang tải huy chương…</p>'; return; }
  if (!medals.length) {
    box.innerHTML = `<p class="pf-empty">${p.me ? 'Bạn chưa có huy chương nào. Lọt top 3 một contest để nhận huy chương Vàng, Bạc hoặc Đồng!' : 'Người chơi này chưa có huy chương nào.'}</p>`;
    return;
  }
  for (const m of medals) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf-medal-tile ' + MEDAL_CLS[m.medal];
    b.title = `Mở contest "${m.name}"`;
    b.appendChild(medalEl(m.medal));
    b.insertAdjacentHTML('beforeend', `<span class="pf-mt-main"><b></b><small>Hạng ${m.place}/${m.total} · ${m.pts} điểm · ${fmtDate(m.end)}</small></span>
      <svg class="ic pf-go"><use href="#i-chevron-right"/></svg>`);
    b.querySelector('b').textContent = m.name;
    b.addEventListener('click', () => openContestById(m.id));
    box.appendChild(b);
  }
}

function renderProfileContests(p, hist) {
  const box = $('pfContests');
  box.innerHTML = '';
  $('pfContestNote').textContent = hist && hist.length ? `${hist.length} contest` : '';
  if (!hist) { box.innerHTML = '<p class="pf-empty">Đang tải…</p>'; return; }
  if (!hist.length) {
    box.innerHTML = `<p class="pf-empty">${p.me ? 'Bạn chưa tham gia contest nào.' : 'Người chơi này chưa tham gia contest nào.'}</p>`;
    if (p.me) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pf-link';
      b.innerHTML = '<svg class="ic"><use href="#i-trophy"/></svg>Xem các contest sắp diễn ra';
      b.addEventListener('click', openContests);
      box.appendChild(b);
    }
    return;
  }
  for (const h of hist) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf-contest-row ' + h.phase;
    const place = document.createElement('span');
    place.className = 'pf-cr-place';
    if (h.medal) place.appendChild(medalEl(h.medal));
    else place.textContent = h.phase === 'upcoming' ? '–' : '#' + h.place;
    b.appendChild(place);
    const status = h.phase === 'live' ? '<span class="pf-tag live">Đang diễn ra</span>'
      : h.phase === 'upcoming' ? '<span class="pf-tag soon">Đã đăng ký</span>'
      : !h.final ? '<span class="pf-tag">Đang chốt kết quả</span>'
      : `<span class="pf-tag">Hạng ${h.place}/${h.total}</span>`;
    b.insertAdjacentHTML('beforeend', `<span class="pf-cr-main"><b></b><small>${fmtDate(h.start)} · ${fmtDuration(h.end - h.start)}</small></span>
      ${status}
      <span class="pf-cr-pts"><b>${h.pts}</b><small>điểm</small></span>
      <span class="wdl pf-cr-wdl"><i class="w">${h.wins}</i> / ${h.draws} / <i class="l">${h.losses}</i></span>
      <svg class="ic pf-go"><use href="#i-chevron-right"/></svg>`);
    b.querySelector('b').textContent = h.name;
    b.addEventListener('click', () => openContestById(h.id));
    box.appendChild(b);
  }
}

function renderProfileSide(p, rank) {
  const R = Profile.rules;
  // Rank
  const next = !rank.top ? Profile.RANKS[rank.tier + 1] : null;
  const toNext = next ? (rank.tier + 1) * R.perRank - rank.exp : 0;
  const card = $('pfRankCard');
  card.style.setProperty('--rk', rank.color);
  card.innerHTML = `<div class="pf-card-head"><h2>Rank</h2><small>chỉ tính ván Online</small></div>
    <div class="pf-rank-body">${rankBadgeHTML(rank)}
      <div class="rk-stars">${starsHTML(rank)}</div>
      <div class="progress"><div class="progress-bar" style="width:${100 * rank.inStar / R.perStar}%;background:${rank.color}"></div></div>
      <p class="pf-rank-note">${rank.top ? `Rank cao nhất · ${rank.exp} exp` : `${rank.inStar}/${R.perStar} exp tới sao tiếp theo · còn ${toNext} exp lên <b style="color:${next.color}">${next.name}</b>`}</p>
    </div>`;
  if (p.me) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf-link';
    b.innerHTML = '<svg class="ic"><use href="#i-crown"/></svg>Xem các bậc rank';
    b.addEventListener('click', openRank);
    card.appendChild(b);
  }

  // So sánh với mình (khi xem hồ sơ người khác)
  const vs = $('pfVsCard');
  vs.hidden = !!p.me;
  if (!p.me) {
    const me = Profile.me();
    const exp = 1 / (1 + Math.pow(10, (p.elo - me.elo) / 400));
    const pv = Profile.preview(p.elo);
    const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
    vs.innerHTML = `<div class="pf-card-head"><h2>Nếu bạn đấu với ${escapeHtml(p.name)}</h2></div>
      <div class="pf-vs">
        <div><span>Bạn</span><b>${me.elo}</b></div>
        <svg class="ic"><use href="#i-swords"/></svg>
        <div><span>${escapeHtml(p.name)}</span><b>${p.elo}</b></div>
      </div>
      <div class="pf-vs-bar" title="Khả năng thắng theo Elo"><span style="width:${Math.round(exp * 100)}%"></span></div>
      <p class="pf-rank-note">Kỳ vọng điểm của bạn: <b>${Math.round(exp * 100)}%</b></p>
      <div class="elo-rules"><span>Thắng<b class="up">${sign(pv.win)}</b></span><span>Hòa<b>${sign(pv.draw)}</b></span><span>Thua<b class="down">${sign(pv.loss)}</b></span></div>`;
  }

  // Học cờ (của mình)
  const learn = $('pfLearnCard');
  learn.hidden = !p.me || typeof Learn === 'undefined' || !Learn.summary;
  if (!learn.hidden) {
    const s = Learn.summary();
    learn.innerHTML = `<div class="pf-card-head"><h2>Học cờ</h2><small>${s.done}/${s.total} bài</small></div>
      <div class="pf-learn">
        <span title="Chuỗi ngày học"><svg class="ic flame"><use href="#i-flame"/></svg><b>${s.streak}</b><small>ngày liên tiếp</small></span>
        <span title="Tổng XP"><svg class="ic bolt"><use href="#i-bolt"/></svg><b>${s.xp}</b><small>XP</small></span>
        <span title="Hôm nay"><svg class="ic target"><use href="#i-target"/></svg><b>${Math.min(s.today, s.goal)}/${s.goal}</b><small>XP hôm nay</small></span>
      </div>
      <div class="progress"><div class="progress-bar" style="width:${100 * s.done / Math.max(1, s.total)}%"></div></div>`;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf-link';
    b.innerHTML = '<svg class="ic"><use href="#i-cap"/></svg>' + (s.done ? 'Học tiếp' : 'Bắt đầu học');
    b.addEventListener('click', () => { closeProfilePage(); setMode('learn'); });
    learn.appendChild(b);
  }

  // Ván gần đây (nhật ký trên máy này)
  const gamesCard = $('pfGamesCard');
  const games = p.me && typeof GameHistory !== 'undefined' ? GameHistory.read().slice(0, 5) : [];
  gamesCard.hidden = !p.me;
  if (p.me) {
    $('pfGames').innerHTML = games.length ? games.map(g => {
      const { t, c } = GameHistory.label(g);
      return `<div class="pf-game"><span class="pf-res ${c}">${t}</span><span class="pf-g-main"><b>${escapeHtml(g.title)}</b><small>${g.moves} nước · ${timeAgo(g.at)}</small></span></div>`;
    }).join('') : '<p class="pf-empty">Chưa có ván nào trong nhật ký.</p>';
  }

  // Cài đặt (của mình)
  $('pfSettings').hidden = !p.me;
  if (p.me) {
    $('avatarRemove').hidden = !p.photo;
    $('soundToggle').checked = Profile.prefs().sound;
    for (const box of document.querySelectorAll('#pfSettings [data-pref]')) {
      const k = box.dataset.pref;
      box.checked = OFF_BY_DEFAULT.has(k) ? !!Profile.prefs()[k] : Profile.prefs()[k] !== false;
    }
    $('notifyToggle').checked = !!Profile.prefs().notify && typeof Notification !== 'undefined' && Notification.permission === 'granted';
    renderRecovery();
    $('pwBtn').hidden = Profile.isGuest() || (Profile.remote && Profile.provider() === 'google');
    renderThemes();
    renderFrameChoices();
    for (const b of document.querySelectorAll('#viewSeg button')) b.classList.toggle('on', b.dataset.view === boardView());
  }
}

// ----- Huy chương contest (hạng 1 / 2 / 3 khi contest kết thúc) -----

const MEDAL_NAME = { 1: 'Vàng', 2: 'Bạc', 3: 'Đồng' };
const MEDAL_CLS = { 1: 'gold', 2: 'silver', 3: 'bronze' };
const MEDAL_TONES = {
  1: ['#fff1b0', '#f5c03d', '#a86e0e', '#4a3203'],
  2: ['#ffffff', '#c9d1d9', '#6f7a85', '#2b3138'],
  3: ['#ffd9b0', '#d08a4c', '#7f4519', '#3a1f08'],
};

// Huy chương có dây đeo: đĩa kim loại khắc số hạng
function medalSVG(place) {
  const id = 'md' + (++_medalUid);
  const [c1, c2, c3, ink] = MEDAL_TONES[place] || MEDAL_TONES[1];
  return `<svg viewBox="0 0 40 48" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient></defs>
    <path d="M8 0h8l8 18h-8z" fill="#45753c"/>
    <path d="M32 0h-8l-8 18h8z" fill="#81b64c"/>
    <path d="M22.4 0h1.6l-7.2 16.2-.8-1.8z" fill="#ffffff" opacity=".35"/>
    <circle cx="20" cy="32" r="14.5" fill="url(#${id})" stroke="${c3}" stroke-width="1.5"/>
    <circle cx="20" cy="32" r="10.5" fill="none" stroke="${ink}" stroke-opacity=".25" stroke-width="1.2"/>
    <path d="M10.5 26a11 11 0 0 1 9-8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
    <text x="20" y="37" text-anchor="middle" font-size="14" font-weight="800" fill="${ink}" font-family="Be Vietnam Pro, system-ui, sans-serif">${place}</text>
  </svg>`;
}

function medalEl(place) {
  const m = document.createElement('span');
  m.className = 'medal ' + MEDAL_CLS[place];
  m.title = `Huy chương ${MEDAL_NAME[place]}`;
  m.innerHTML = medalSVG(place);
  return m;
}

// Huy chương nhỏ kèm số lượng (bảng xếp hạng, đầu trang hồ sơ)
function medalChip(place, n) {
  const c = document.createElement('span');
  c.className = 'medal-chip ' + MEDAL_CLS[place];
  c.title = `${n} huy chương ${MEDAL_NAME[place]}`;
  c.appendChild(medalEl(place));
  if (n > 1) c.insertAdjacentHTML('beforeend', `<b>×${n}</b>`);
  return c;
}

// Mở thẳng bảng điểm một contest (bấm huy chương, thanh thông báo contest…)
async function openContestById(id) {
  await openContests();
  if (contestById.has(id)) openContestDetail(id);
  else toast('Contest này không còn tồn tại (có thể admin đã xóa).');
}

// ----- Link chia sẻ ván: cả PGN nằm trong #game/<base64url>, không cần máy chủ -----
function shareUrl() {
  const bytes = new TextEncoder().encode(gameToPGN());
  let bin = '';
  for (const x of bytes) bin += String.fromCharCode(x);
  return location.href.split(/[?#]/)[0] + '#game/' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function shareGame() {
  if (!game.history.length) { toast('Chưa có nước đi'); return; }
  const url = shareUrl();
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: I18N.t('Ván cờ trên Royal Gambit'), url }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  copyText(url, 'Đã sao chép link ván cờ');
}
function routeSharedGame() {
  const m = /^#game\/([A-Za-z0-9_-]{4,60000})$/.exec(location.hash);
  if (!m || !entered) return;
  history.replaceState(null, '', location.pathname + location.search);
  let pgn = '';
  try {
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    pgn = new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0)));
  } catch { toast('Link ván cờ bị hỏng hoặc không đọc được.'); return; }
  if (GameHistory.loadOnBoard({ pgn, color: 'w' }) === false) return; // người chơi không muốn bỏ ván đang dở
  if (!game.history.length) { toast('Link ván cờ bị hỏng hoặc không đọc được.'); return; }
  showBoard();
  const tag = k => (new RegExp(`\\[${k} "([^"]*)"\\]`).exec(pgn) || [])[1] || '?';
  toast(`Ván được chia sẻ: ${tag('White')} – ${tag('Black')}`);
}
window.addEventListener('hashchange', routeSharedGame);

function setBoardSkin(key) {
  Profile.setPref('board', key);
  document.body.dataset.board = key;
}
function setPieceSkin(key) {
  Profile.setPref('pieces', key);
  document.body.dataset.pieces = key;
  preloadSkin(key);
  render(); // vẽ lại quân trên bàn bằng bộ quân mới
}
function renderSkinPreview() {
  const box = $('skinPreview');
  if (!box) return;
  const P = ['bK', 'bQ', 'bN', 'bB', 'bP', '', 'wN', '', 'wK', 'wQ', 'wR', 'wB'];
  box.innerHTML = P.map((p, i) => {
    const r = Math.floor(i / 4), c = i % 4;
    const cls = 'sq ' + ((r + c) % 2 ? 'dark' : 'light') + (i === 6 || i === 10 ? ' last' : '') + (i === 7 ? ' target' : '');
    return `<div class="${cls}">${p ? `<img class="piece" src="${pieceSrc(p)}" alt="" draggable="false">` : ''}</div>`;
  }).join('');
}
function openSkinModal() {
  openModal('skinModal');
  renderThemes();
}
// Vẽ bảng chọn ở mọi nơi đang có (Studio giao diện, Hồ sơ › Cài đặt)
function renderThemes() {
  fillThemes($('themeChoices'));
  if (!$('skinModal').hidden) { fillThemes($('skinBody')); renderSkinPreview(); }
}
function fillThemes(box) {
  box.innerHTML = '';
  const prefs = Profile.prefs();

  const comboTitle = document.createElement('div');
  comboTitle.className = 'skin-section';
  comboTitle.innerHTML = '<h4>Bộ đôi đẹp nhất</h4>';
  box.appendChild(comboTitle);
  const comboGrid = document.createElement('div');
  comboGrid.className = 'skin-combos';
  for (const [name, board, pieces] of SKIN_COMBOS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme combo' + (prefs.board === board && pieceSkin() === pieces ? ' on' : '');
    b.title = name;
    b.innerHTML = `<span data-tex="${board}"><img src="${skinSrc(pieces, 'wN')}" alt=""><img src="${skinSrc(pieces, 'bN')}" alt=""></span><small>${name}</small>`;
    b.addEventListener('click', () => {
      setBoardSkin(board);
      setPieceSkin(pieces);
      renderThemes();
    });
    comboGrid.appendChild(b);
  }
  box.appendChild(comboGrid);

  const boardTitle = document.createElement('div');
  boardTitle.className = 'skin-section';
  boardTitle.innerHTML = '<h4>Bàn cờ</h4>';
  box.appendChild(boardTitle);
  const boardGrid = document.createElement('div');
  boardGrid.className = 'themes';
  for (const [key, name, light, dark, tex] of THEMES) {
    const b = document.createElement('button');
    b.className = 'theme' + (prefs.board === key ? ' on' : '') + (GLOW_BOARDS.has(key) ? ' glow' : '');
    b.title = name;
    const bg = light.startsWith('linear')
      ? `background-image:${light},${dark};background-size:50% 100%,50% 100%;background-position:0 0,100% 0;background-repeat:no-repeat`
      : `background:linear-gradient(135deg, ${light} 50%, ${dark} 50%)`;
    b.innerHTML = `<span ${tex ? `data-tex="${key}"` : `style="${bg}"`}></span><small>${name}</small>`;
    b.addEventListener('click', () => {
      setBoardSkin(key);
      renderThemes();
    });
    boardGrid.appendChild(b);
  }
  box.appendChild(boardGrid);

  const pieceTitle = document.createElement('div');
  pieceTitle.className = 'skin-section';
  pieceTitle.innerHTML = '<h4>Quân cờ</h4>';
  box.appendChild(pieceTitle);
  const pieceGrid = document.createElement('div');
  pieceGrid.className = 'themes';
  for (const [key, name] of PIECE_SKINS) {
    const b = document.createElement('button');
    b.className = 'theme' + (pieceSkin() === key ? ' on' : '');
    b.title = name;
    b.innerHTML = `<div class="piece-preview${SVG_SKINS.has(key) ? ' pair' : ''}" data-pieces="${key}"><img src="${skinSrc(key, 'wN')}" alt="">${SVG_SKINS.has(key) ? `<img src="${skinSrc(key, 'bN')}" alt="">` : ''}</div><small>${name}</small>`;
    b.addEventListener('click', () => {
      setPieceSkin(key);
      renderThemes();
    });
    pieceGrid.appendChild(b);
  }
  box.appendChild(pieceGrid);
}

$('logoutBtn').addEventListener('click', async () => {
  const midGame = mode === 'online' && Online.inGame() && game.history.length >= 2;
  if (midGame && !confirm('Đăng xuất giữa ván online sẽ bị tính thua. Tiếp tục?')) return;
  quietResult = true;
  if (mode === 'online') Online.leave(); // rời ván giữa chừng được ghi thua trước khi đăng xuất
  quietResult = false;
  $('logoutBtn').disabled = true;
  await Profile.logout();
  history.replaceState(null, '', location.pathname + location.search); // không mở lại trang hồ sơ cho tài khoản sau
  location.reload();
});
$('avatarUpload').addEventListener('click', () => $('avatarFile').click());
$('profileAvatar').addEventListener('click', () => { if (pfView && pfView.p.me) $('avatarFile').click(); });
$('pfAvatarEdit').addEventListener('click', () => $('avatarFile').click());
$('pfBack').addEventListener('click', () => closeProfilePage());
$('pfRefresh').addEventListener('click', () => { if (pfView) loadProfilePage(pfView.p.uid, true); });
$('pfGamesAll').addEventListener('click', () => GameHistory.open());
$('avatarFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = ''; // cho phép chọn lại cùng một file
  if (!file) return;
  try {
    await Profile.setPhoto(file);
    $('profileMsg').textContent = '';
  } catch (err) {
    $('profileMsg').textContent = err.message === 'size' ? 'Ảnh quá lớn (tối đa 10 MB).'
      : err.message === 'type' ? 'Chỉ nhận ảnh PNG, JPG, WebP hoặc GIF.'
      : 'Không đọc được ảnh này.';
  }
  renderProfileAvatar();
});
$('avatarRemove').addEventListener('click', () => { Profile.removePhoto(); renderProfileAvatar(); });
$('soundToggle').addEventListener('change', e => Profile.setPref('sound', e.target.checked));
for (const box of document.querySelectorAll('#pfSettings [data-pref]')) {
  box.addEventListener('change', () => { Profile.setPref(box.dataset.pref, box.checked); render(); });
}
for (const btn of document.querySelectorAll('#viewSeg button')) {
  btn.addEventListener('click', () => {
    const v = btn.dataset.view;
    Profile.setPref('relief', v !== 'flat');
    Profile.setPref('tilt', v === 'tilt');
    for (const b of document.querySelectorAll('#viewSeg button')) b.classList.toggle('on', b === btn);
    render();
  });
}
$('keysBtn').addEventListener('click', () => openModal('keysModal'));
$('notifyToggle').addEventListener('change', async e => {
  const want = e.target.checked;
  $('profileMsg').textContent = '';
  if (want && typeof Notification === 'undefined') {
    e.target.checked = false;
    $('profileMsg').textContent = 'Trình duyệt này không hỗ trợ thông báo.';
    return;
  }
  if (want && Notification.permission !== 'granted') {
    let r = 'denied';
    try { r = await Notification.requestPermission(); } catch {}
    if (r !== 'granted') {
      e.target.checked = false;
      $('profileMsg').textContent = 'Trình duyệt đang chặn thông báo của web này. Hãy cho phép trong cài đặt trang (biểu tượng ổ khoá cạnh địa chỉ web).';
      return;
    }
  }
  Profile.setPref('notify', want);
  if (want) toast('Đã bật thông báo: web sẽ nhắc khi contest bạn đăng ký sắp bắt đầu (cần mở web trong trình duyệt).');
});

Profile.onChange(() => {
  renderHeader();
  if (entered && homeVisible()) renderHome();
  // Trang hồ sơ của mình đang mở: vẽ lại với số liệu mới (giữ lịch sử contest đã tải)
  if (pfView && pfView.p.me && !$('profilePage').hidden) renderProfilePage(selfPlayer(), pfView.hist);
  renderPlayers();
  renderRatedNote();
  if (entered && needsPlacement()) openPlacement(); // server báo chưa chọn trình độ
  if (adminRows.length && !$('adminModal').hidden) {
    const photo = Profile.me().photo;
    for (const p of adminRows) if (p.me) p.photo = photo;
    renderAdminList();
  }
});

// ---------------- Nút bấm ----------------

for (const tab of document.querySelectorAll('.tab[data-mode]')) tab.addEventListener('click', () => { closeProfilePage(); setMode(tab.dataset.mode); });
$('lbTab').addEventListener('click', openLeaderboard);
$('libTab').addEventListener('click', () => Library.open());
Library.bind();
if ($('puzzleTab')) $('puzzleTab').addEventListener('click', () => Puzzles.open());
if ($('histTab')) $('histTab').addEventListener('click', () => GameHistory.open());
if (typeof GameHistory !== 'undefined') GameHistory.bind();
if (typeof Assistant !== 'undefined') Assistant.bind();
if (typeof PWA !== 'undefined') PWA.bind();

$('contestTab').addEventListener('click', openContests);
$('lbRefresh').addEventListener('click', () => { lbData[lbBy] = null; loadLeaderboard(); });
const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
// Nút chính: đang chọn thiết lập → "Bắt đầu ván"; đang đấu → "Ván mới" (về màn chọn máy / màu, chưa đi ngay)
function newGameButton() {
  if (gameLive()) return newGame(false);
  // Chọn "Ngẫu nhiên": mỗi ván mới bốc lại màu
  if ($('mode').value !== 'none' && colorPick === 'r' && mode === 'play') $('mode').value = pickBotSide();
  return newGame();
}
on('newGame', newGameButton);
on('hint', () => { showHint().catch(e => console.warn(e)); });
on('engineToggle', toggleEngine);
for (const b of document.querySelectorAll('#engineMulti button')) {
  b.addEventListener('click', () => { Profile.setPref('engineLines', Number(b.dataset.n)); render(); });
}
on('engineThreat', () => { Profile.setPref('engineThreat', !Profile.prefs().engineThreat); render(); });
on('adminTab', openAdmin);
on('adminRefresh', openAdmin);
if ($('adminSearch')) $('adminSearch').addEventListener('input', renderAdminList);
on('undo', undo);
on('redo', redo);
on('playResign', resignPlay);
on('flip', () => { flipped = !flipped; render(); });
on('onlineFlip', () => { flipped = !flipped; render(); }); // ván Online / contest
on('toolSound', () => {
  const onSound = !(Profile.prefs().sound);
  Profile.setPref('sound', onSound);
  const btn = $('toolSound');
  if (btn) {
    btn.classList.toggle('on', onSound);
    btn.title = onSound ? 'Tắt âm thanh' : 'Bật âm thanh';
    const use = btn.querySelector('use');
    if (use) use.setAttribute('href', onSound ? '#i-volume' : '#i-mute');
  }
  if (typeof toast === 'function') toast(onSound ? 'Đã bật âm' : 'Đã tắt âm');
});
on('toolEval', () => {
  const bar = $('evalBar');
  if (!bar) return;
  const hide = !bar.hidden;
  bar.hidden = hide;
  const btn = $('toolEval');
  if (btn) btn.classList.toggle('on', !hide);
  if (!hide) render();
  // Đang đánh: thanh vẫn bị che (chỉ hiện khi xem lại / phân tích ván đã xong) – báo rõ để người chơi khỏi tưởng nút hỏng
  const waiting = !hide && bar.classList.contains('concealed');
  if (typeof toast === 'function') toast(hide ? 'Ẩn thanh đánh giá' : waiting ? 'Thanh đánh giá sẽ hiện khi xem lại / phân tích ván đã xong' : 'Hiện thanh đánh giá');
});
on('toolSkin', openSkinModal);
on('skinBtn', openSkinModal);
on('shareGame', shareGame);
on('resultShare', shareGame);
if ($('mode')) $('mode').addEventListener('change', changeSetup);
if ($('level')) $('level').addEventListener('change', changeSetup);
if ($('mode') && colorPick !== 'w') $('mode').value = pickBotSide(); // nhớ màu quân đã chọn lần trước
if ($('clockSel')) {
  try { const v = Profile.prefs().clock; if (v && [...$('clockSel').options].some(o => o.value === v)) $('clockSel').value = v; } catch {}
  $('clockSel').addEventListener('change', () => {
    const prev = Profile.prefs().clock || 'none';
    if (newGame(false)) Profile.setPref('clock', $('clockSel').value);
    else $('clockSel').value = prev;
  });
}
// Đồng bộ nút Âm lúc khởi động
(() => {
  const btn = $('toolSound');
  if (!btn) return;
  const onSound = !!Profile.prefs().sound;
  btn.classList.toggle('on', onSound);
  const use = btn.querySelector('use');
  if (use) use.setAttribute('href', onSound ? '#i-volume' : '#i-mute');
})();
$('rankBtn').addEventListener('click', openRank);
$('profileBtn').addEventListener('click', () => (Profile.isGuest() ? guestBlocked('có hồ sơ, rank và Elo') : openProfile()));
$('promo').addEventListener('click', e => {
  if (e.target === $('promo')) $('promo').hidden = true;
});

// Mở bằng link mời (?room=MÃ) thì vào thẳng phòng online
const room = new URLSearchParams(location.search).get('room');
renderHeader();
newGame(false);
// Tải sẵn Stockfish (~2 MB) khi trình duyệt rảnh, không tranh băng thông với lúc mở trang.
// Nếu người chơi cần máy đi / gợi ý trước đó thì engine.js tự tải ngay lúc ấy.
if (typeof Engine !== 'undefined' && Engine.load) {
  const preload = () => Engine.load().catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 4000 });
  else setTimeout(preload, 1500);
}

// ---------------- Ngôn ngữ (i18n.js) ----------------
// Tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó (data-raw: bộ dịch bỏ qua)
function langOptions(sel) {
  if (!sel || sel.options.length === I18N.LANGS.length) return;
  sel.innerHTML = '';
  for (const [code, name] of I18N.LANGS) {
    const option = document.createElement('option');
    option.value = option.lang = code;
    option.dir = I18N.rtl(code) ? 'rtl' : 'ltr';
    option.textContent = name;
    sel.appendChild(option);
  }
}
function renderLang() {
  if (typeof I18N === 'undefined') return;
  const l = I18N.lang();
  const label = $('langLabel');
  if (label) {
    label.lang = l;
    label.dir = I18N.rtl() ? 'rtl' : 'ltr';
    label.textContent = I18N.name(l);
  }
  for (const sel of document.querySelectorAll('#langSel, .auth-lang select')) { langOptions(sel); sel.value = l; }
}
// Nút quả địa cầu: mở danh sách ngôn ngữ (21 ngôn ngữ)
function toggleLangMenu() {
  const old = $('langMenu');
  if (old) { old.remove(); return; }
  const btn = $('langBtn'), m = document.createElement('div');
  m.id = 'langMenu'; m.className = 'lang-menu'; m.setAttribute('role', 'menu'); m.dataset.raw = '';
  for (const [code, name] of I18N.LANGS) {
    const b = document.createElement('button');
    b.type = 'button'; b.lang = code; b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', code === I18N.lang());
    const label = document.createElement('bdi');
    label.dir = I18N.rtl(code) ? 'rtl' : 'ltr';
    label.textContent = name;
    b.appendChild(label);
    if (code === I18N.lang()) b.classList.add('on');
    b.addEventListener('click', () => { m.remove(); I18N.setLang(code); });
    m.appendChild(b);
  }
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  // Giới hạn toạ độ dọc trong khung nhìn để có thể chọn đủ 21 ngôn ngữ ở cửa sổ thấp
  const idealTop = r.bottom + 6;
  const maxTop = window.innerHeight - h - 8;
  m.style.top = Math.round(Math.max(8, Math.min(idealTop, maxTop))) + 'px';
  m.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - w - 8, I18N.rtl() ? r.left : r.right - w))) + 'px';
  const close = e => { if (!m.contains(e.target) && !btn.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', close, true); } };
  document.addEventListener('pointerdown', close, true);
}
if (typeof I18N !== 'undefined') {
  on('langBtn', toggleLangMenu);
  for (const sel of document.querySelectorAll('#langSel, .auth-lang select')) sel.addEventListener('change', e => I18N.setLang(e.target.value));
  I18N.onChange(() => { renderLang(); if (pfView && !$('profilePage').hidden) renderProfilePage(pfView.p, pfView.hist); if (entered && homeVisible()) renderHome(); });
  renderLang();
}

// ---------------- Đăng nhập / đăng ký ----------------

const AUTH_ERRORS = {
  NAME: 'Tên đăng nhập 3–20 ký tự, chỉ gồm chữ không dấu, số và dấu _',
  WEAK: 'Mật khẩu cần ít nhất 6 ký tự',
  MISMATCH: 'Hai mật khẩu không khớp',
  EXISTS: 'Tên đăng nhập này đã có người dùng',
  RESERVED: 'Tên bắt đầu bằng "admin" chỉ dành cho chủ web, hãy chọn tên khác',
  BAD_LOGIN: 'Sai tên đăng nhập hoặc mật khẩu',
  TOO_MANY: 'Thử quá nhiều lần, hãy đợi một lúc rồi thử lại',
  NETWORK: 'Không kết nối được máy chủ. Kiểm tra mạng Internet.',
  NOT_ALLOWED: 'Máy chủ chưa bật cách đăng nhập này (Firebase Console › Authentication › Sign-in method, xem README).',
  POPUP: 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Bấm lại nút "Đăng nhập bằng Google" (hoặc cho phép cửa sổ bật lên trong cài đặt trình duyệt).',
  IN_APP: 'Google không cho đăng nhập trong trình duyệt của Zalo / Facebook / Messenger… Hãy mở web bằng Chrome hoặc Safari (hướng dẫn bên dưới).',
  STORAGE: 'Trình duyệt đang chặn bộ nhớ web (chế độ ẩn danh hoặc chặn cookie). Tắt chế độ đó rồi thử lại.',
  REDIRECT_LOST: 'Trình duyệt không giữ được kết quả đăng nhập Google. Hãy thử lại; nếu vẫn lỗi, chủ web nên đăng web lên Firebase Hosting (xem README).',
  DOMAIN: 'Tên miền của web chưa được thêm vào Firebase (Authentication › Settings › Authorized domains).',
  SESSION: 'Phiên đăng nhập đã hết, hãy đăng nhập lại.',
  NO_REMOTE: 'Đăng nhập bằng Google cần cấu hình Firebase (xem README).',
  DENIED: 'Máy chủ từ chối truy cập, kiểm tra lại luật Firebase (xem README).',
  BAD_OLD: 'Mật khẩu hiện tại không đúng',
  SAME: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  GOOGLE: 'Tài khoản Google không dùng mật khẩu riêng ở đây. Đổi mật khẩu trong tài khoản Google của bạn.',
  EXPIRED: 'Mã đã hết hạn hoặc nhập sai quá nhiều lần. Bấm "Gửi lại mã" để nhận mã mới.',
  BAD_CODE: 'Mã xác nhận không đúng',
  NO_EMAIL: 'Tài khoản này chưa thêm Gmail khôi phục nên không gửi mã được. Hãy nhờ admin hỗ trợ.',
  NO_ACCOUNT: 'Không tìm thấy tài khoản có tên này',
  GOOGLE_ACC: 'Tài khoản này đăng nhập bằng Google, hãy bấm "Đăng nhập bằng Google".',
  WAIT: 'Vừa gửi mã rồi, đợi 1 phút rồi thử lại.',
  QUOTA: 'Hôm nay máy chủ đã gửi hết lượt email, hãy thử lại vào ngày mai.',
  BAD_EMAIL: 'Địa chỉ email không hợp lệ',
  NO_MAIL_API: 'Chủ web chưa bật máy chủ email (mailApi trong config.js, xem README).',
};
// Lỗi từ máy chủ email (kèm số lần thử còn lại khi sai mã)
const mailErr = err => err.message === 'BAD_CODE' && err.left ? `Mã xác nhận không đúng (còn ${err.left} lần thử)`
  : err.message === 'SESSION' ? 'Không xác minh được tài khoản. Hãy đăng xuất rồi đăng nhập lại; nếu vẫn lỗi, chủ web cần dán firebase-rules.json mới (mục "recovery") vào Firebase rồi bấm Publish.'
  : err.message === 'NETWORK' ? 'Không kết nối được máy chủ email, kiểm tra mạng rồi thử lại.'
  : err.message === 'SERVER' ? 'Máy chủ email đang lỗi hoặc chưa cài xong (Apps Script), thử lại sau.'
  : AUTH_ERRORS[err.message] || 'Có lỗi xảy ra, thử lại sau.';
let authMode = 'login';

function setAuthMode(m) {
  authMode = m;
  const reg = m === 'register';
  $('authTabLogin').classList.toggle('on', !reg);
  $('authTabRegister').classList.toggle('on', reg);
  document.querySelector('.auth-tabs').classList.toggle('reg', reg);
  $('authPass2Wrap').hidden = !reg;
  $('authMsg').classList.remove('ok');
  $('authPass2').required = reg;
  $('authPass').autocomplete = reg ? 'new-password' : 'current-password';
  $('authSubmit').textContent = reg ? 'Tạo tài khoản' : 'Đăng nhập';
  $('authWelcome').textContent = reg ? 'Tạo tài khoản miễn phí để có rank, Elo và chơi Online.' : 'Chào mừng trở lại! Đăng nhập để tiếp tục.';
  $('authSwitch').innerHTML = reg
    ? '<span>Đã có tài khoản?</span> <button type="button" class="auth-link" data-go="login">Đăng nhập</button>'
    : '<span>Chưa có tài khoản?</span> <button type="button" class="auth-link" data-go="register">Đăng ký miễn phí</button>';
  $('authMsg').textContent = '';
  const form = $('authForm');
  form.classList.remove('swap'); void form.offsetWidth; form.classList.add('swap'); // hiệu ứng nhẹ khi đổi chế độ
  $('authForgotLink').hidden = m !== 'login' || !Profile.canRecover();
  authLive();
}

// Kiểm tra ngay khi gõ: tên đăng nhập, độ mạnh mật khẩu (đăng ký), hai mật khẩu khớp nhau
function authLive() {
  const reg = authMode === 'register';
  const name = $('authUser').value.trim(), pass = $('authPass').value, pass2 = $('authPass2').value;
  const hint = $('authUserHint');
  let ok = false, text = '3–20 ký tự: chữ không dấu, số và dấu _', bad = false;
  if (name) {
    if (!/^[A-Za-z0-9_]*$/.test(name)) { text = 'Chỉ dùng chữ không dấu, số và dấu _ (không dấu cách)'; bad = true; }
    else if (name.length < 3) text = `Cần ít nhất 3 ký tự (còn thiếu ${3 - name.length})`;
    else if (reg && /^admin/i.test(name) && name.toLowerCase() !== 'admin') { text = 'Tên bắt đầu bằng "admin" chỉ dành cho chủ web'; bad = true; }
    else { ok = true; text = reg ? 'Tên hợp lệ' : ''; }
  }
  hint.textContent = text;
  hint.className = 'auth-hint' + (bad ? ' bad' : ok ? ' good' : '');
  $('authUserOk').hidden = !(ok && reg);
  // Độ mạnh mật khẩu
  showStrength($('authStrength'), reg ? pass : '');
  $('authPass2Ok').hidden = !(reg && pass2 && pass2 === pass && pass.length >= 6);
}

// Thanh độ mạnh mật khẩu (4 vạch); pass rỗng thì ẩn
function showStrength(box, pass) {
  box.hidden = !pass;
  if (!pass) return;
  let sc = 0;
  if (pass.length >= 6) sc++;
  if (pass.length >= 10) sc++;
  if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) sc++;
  if (/\d/.test(pass) && /[^A-Za-z0-9]/.test(pass)) sc++;
  else if (/\d/.test(pass) && sc < 4) sc += pass.length >= 8 ? 1 : 0;
  sc = pass.length < 6 ? 0 : Math.max(1, Math.min(4, sc));
  const lv = ['Quá ngắn (cần ít nhất 6 ký tự)', 'Yếu', 'Tạm được', 'Mạnh', 'Rất mạnh'][sc];
  box.dataset.lv = sc;
  box.querySelector('small').textContent = 'Độ mạnh: ' + lv;
}

function enterApp() {
  if (entered) return;
  entered = true;
  $('authModal').hidden = true;
  renderHeader();
  renderPlayers();
  // Mở bằng link mời (?room=MÃ) thì vào thẳng phòng online (sau khi chọn trình độ)
  const go = () => {
    if (room && Profile.isGuest()) { toast('Link mời là ván Online: hãy đăng nhập để vào phòng.'); return; }
    if (room) {
      setMode('online');
      Online.join(room);
    }
  };
  homeOpen = !room; // vào web: mở Trang chủ (trừ khi vào bằng link mời phòng)
  if (!room) restoreSavedGame(); // ván đấu máy / 2 người đang dở lần trước (tải lại trang, tắt trình duyệt…)
  if (needsPlacement()) { afterPlace = go; openPlacement(); }
  else go();
  refreshAuto(); // contest đã đăng ký: hiện thông báo và tự ghép cặp khi tới giờ
  routeProfile(); // mở bằng link #profile
  routeContest(); // mở bằng link #contest/<id>
  routeSharedGame(); // mở bằng link chia sẻ ván #game/<dữ liệu>
  updateCoachBadge();
  applyPendingForfeit();
  applyPendingJudges();
  refreshFrames();
  if (typeof GameHistory !== 'undefined' && GameHistory.sync) GameHistory.sync(); // nhật ký chơi trên máy khác
  openShortcut();
}

// Lối tắt của ứng dụng đã cài (nhấn giữ biểu tượng trên màn hình chính): ?go=play | learn | puzzle | ai
function openShortcut() {
  const params = new URLSearchParams(location.search);
  const go = params.get('go');
  if (!go || room) return;
  params.delete('go');
  const q = params.toString();
  history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
  if (HOME_GO[go] && !needsPlacement()) setTimeout(() => HOME_GO[go](), 0);
}

// Nhật ký vừa đồng bộ với tài khoản (có ván chơi trên máy khác): vẽ lại Trang chủ / Hồ sơ đang mở
if (typeof GameHistory !== 'undefined' && GameHistory.onChange) {
  GameHistory.onChange(() => {
    if (entered && homeVisible()) renderHome();
    if (pfView && pfView.p.me && !$('profilePage').hidden) renderProfilePage(selfPlayer(), pfView.hist);
  });
  // Quay lại tab / mở lại app trên điện thoại: đồng bộ (tối đa 1 lần mỗi phút)
  let lastVisSync = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !entered || Date.now() - lastVisSync < 60000) return;
    lastVisSync = Date.now();
    GameHistory.sync();
  });
}

// Lần trước thoát trang giữa ván Online (đóng tab, tải lại trang…): ván đó bị tính thua
function applyPendingForfeit() {
  const p = Online.takePendingForfeit();
  if (!p) return;
  try {
    Profile.record(0, p.oppElo);
    if (p.contest) Contest.record(p.contest, 0, p.startedAt);
    renderHeader();
  } catch {}
  toast(`Ván Online với ${p.opp || 'đối thủ'} lần trước bị tính thua vì bạn thoát trang giữa ván.`);
}

// Ván lần trước đứt mạng mà chưa có phán quyết: hỏi trọng tài rồi ghi kết quả (huỷ ván thì không ghi gì)
async function applyPendingJudges() {
  let list = [];
  try { list = await Online.resolvePending(); } catch { return; }
  for (const p of list) {
    if (p.score == null) {
      toast(`Ván Online với ${p.opp || 'đối thủ'} lần trước không phân định được nên bị huỷ, không ai mất Elo.`);
      continue;
    }
    if (p.plies >= MIN_RANKED_PLIES) {
      try {
        Profile.record(p.score, p.oppElo);
        if (p.contest) Contest.record(p.contest, p.score, p.startedAt);
        renderHeader();
      } catch {}
    }
    toast(p.score ? `Trọng tài xử bạn thắng ván Online với ${p.opp || 'đối thủ'} lần trước.` : `Trọng tài xử bạn thua ván Online với ${p.opp || 'đối thủ'} lần trước vì mất kết nối.`);
  }
}
window.addEventListener('online', () => { if (entered) applyPendingJudges(); });

// ---------------- Chọn trình độ lần đầu ----------------

let afterPlace = null;

function needsPlacement() { return Profile.signedIn() && !Profile.me().placed; }

function openPlacement() {
  const box = $('placeChoices');
  if (!box.children.length) {
    for (const lv of Profile.LEVELS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-opt';
      btn.innerHTML = '<span class="po-main"><b></b><small></small></span><span class="po-elo"></span>';
      btn.querySelector('b').textContent = lv.name;
      btn.querySelector('small').textContent = lv.desc;
      btn.querySelector('.po-elo').textContent = lv.elo + ' Elo';
      btn.addEventListener('click', () => {
        Profile.place(lv.elo);
        $('placeModal').hidden = true;
        renderHeader();
        renderPlayers();
        const f = afterPlace;
        afterPlace = null;
        if (f) f();
      });
      box.appendChild(btn);
    }
  }
  $('placeModal').hidden = false;
}

$('authNote').textContent = Profile.remote
  ? ''
  : 'Chế độ cục bộ: tài khoản và bảng xếp hạng chỉ có trên trình duyệt này (bật bản toàn thế giới: xem README).';
$('authTabLogin').addEventListener('click', () => setAuthMode('login'));
$('authTabRegister').addEventListener('click', () => setAuthMode('register'));
$('authForm').addEventListener('submit', async e => {
  e.preventDefault();
  const user = $('authUser').value, pass = $('authPass').value;
  const msg = $('authMsg');
  msg.textContent = '';
  msg.classList.remove('ok');
  if (authMode === 'register' && pass !== $('authPass2').value) { msg.textContent = AUTH_ERRORS.MISMATCH; return; }
  $('authSubmit').disabled = true;
  $('authSubmit').classList.add('busy');
  $('authSubmit').textContent = authMode === 'login' ? 'Đang đăng nhập…' : 'Đang tạo tài khoản…';
  try {
    if (authMode === 'login') await Profile.login(user, pass);
    else await Profile.register(user, pass);
    $('authPass').value = $('authPass2').value = '';
    enterApp();
  } catch (err) {
    msg.textContent = AUTH_ERRORS[err.message] || 'Có lỗi xảy ra, thử lại sau.';
    const box = document.querySelector('.auth-box');
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
  }
  $('authSubmit').disabled = false;
  $('authSubmit').classList.remove('busy');
  $('authSubmit').textContent = authMode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản';
});
// Gõ tới đâu kiểm tra tới đó; nút con mắt hiện / ẩn mật khẩu; báo Caps Lock; link chuyển Đăng nhập ↔ Đăng ký
for (const id of ['authUser', 'authPass', 'authPass2']) $(id).addEventListener('input', authLive);
for (const b of document.querySelectorAll('.auth-eye')) {
  b.addEventListener('click', () => {
    const inp = $(b.dataset.for), show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.querySelector('use').setAttribute('href', show ? '#i-eye-off' : '#i-eye');
    b.title = show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
    b.setAttribute('aria-label', b.title);
    inp.focus();
  });
}
for (const [id, capsId] of [['authPass', 'authCaps'], ['authPass2', 'authCaps'], ['pwOld', 'pwCaps'], ['pwNew', 'pwCaps'], ['pwNew2', 'pwCaps']]) {
  for (const ev of ['keydown', 'keyup']) $(id).addEventListener(ev, e => { if (e.getModifierState) $(capsId).hidden = !e.getModifierState('CapsLock'); });
  $(id).addEventListener('blur', () => { $(capsId).hidden = true; });
}
$('authForgotLink').hidden = !Profile.canRecover();
$('authSwitch').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) setAuthMode(b.dataset.go); });
// Bàn cờ minh hoạ ở cột giới thiệu (ván Opera của Morphy, nước chiếu hết cuối)
try { $('authBoard').innerHTML = Library.fenBoard('1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17', false, { from: sqIndex('d1'), to: sqIndex('d8') }); } catch {}

// ----- Đổi mật khẩu (Hồ sơ › Cài đặt) -----
$('pwBtn').addEventListener('click', () => {
  for (const id of ['pwOld', 'pwNew', 'pwNew2']) { $(id).value = ''; $(id).type = 'password'; }
  for (const b of document.querySelectorAll('#pwForm .auth-eye')) { b.querySelector('use').setAttribute('href', '#i-eye'); b.title = 'Hiện mật khẩu'; }
  $('pwMsg').textContent = '';
  $('pwStrength').hidden = $('pwCaps').hidden = true;
  $('pwNote').textContent = Profile.remote ? 'Sau khi đổi, các thiết bị khác đang đăng nhập tài khoản này sẽ phải đăng nhập lại.' : 'Tài khoản cục bộ: mật khẩu mới chỉ áp dụng trên trình duyệt này.';
  openModal('pwModal');
  setTimeout(() => $('pwOld').focus(), 50);
});
$('pwNew').addEventListener('input', () => showStrength($('pwStrength'), $('pwNew').value));
$('pwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = $('pwMsg'), btn = $('pwSubmit');
  const oldPw = $('pwOld').value, newPw = $('pwNew').value;
  msg.textContent = '';
  let err = !oldPw ? 'Nhập mật khẩu hiện tại' : newPw.length < 6 ? AUTH_ERRORS.WEAK : newPw !== $('pwNew2').value ? AUTH_ERRORS.MISMATCH : '';
  if (!err) {
    btn.disabled = true; btn.classList.add('busy'); btn.textContent = 'Đang đổi…';
    try {
      await Profile.changePassword(oldPw, newPw);
      $('pwModal').hidden = true;
      toast('Đã đổi mật khẩu');
    } catch (ex) { err = AUTH_ERRORS[ex.message] || 'Có lỗi xảy ra, thử lại sau.'; }
    btn.disabled = false; btn.classList.remove('busy'); btn.textContent = 'Đổi mật khẩu';
  }
  if (err) {
    msg.textContent = err;
    const box = document.querySelector('.pw-box');
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
  }
});

// ----- Quên mật khẩu: gửi mã về Gmail khôi phục rồi đặt mật khẩu mới -----
let afStep = 1, afName = '', afTimer = 0;
function showForgot(on) {
  $('authForm').hidden = $('authAlt').hidden = on;
  document.querySelector('.auth-tabs').hidden = on;
  $('authWelcome').hidden = on;
  $('authForgot').hidden = !on;
  if (!on) return;
  afSetStep(1);
  $('afUser').value = $('authUser').value.trim();
  $('afMsg').textContent = '';
  setTimeout(() => $('afUser').focus(), 30);
}
function afSetStep(n) {
  afStep = n;
  $('afS1').hidden = n !== 1;
  $('afS2').hidden = n !== 2;
  $('afDot1').classList.toggle('on', n === 1);
  $('afDot1').classList.toggle('done', n > 1);
  $('afDot2').classList.toggle('on', n === 2);
  $('afSubmit').textContent = n === 1 ? 'Gửi mã' : 'Đặt lại mật khẩu';
  if (n === 2) {
    for (const id of ['afCode', 'afNew', 'afNew2']) $(id).value = '';
    $('afStrength').hidden = true;
    setTimeout(() => $('afCode').focus(), 30);
  }
}
// Nút "Gửi lại mã" đếm ngược 60 giây
function afCooldown(btn, sec = 60) {
  clearInterval(afTimer);
  const label = 'Gửi lại mã';
  const tick = () => {
    btn.disabled = sec > 0;
    btn.textContent = sec > 0 ? `${label} (${sec}s)` : label;
    if (sec-- <= 0) clearInterval(afTimer);
  };
  tick();
  afTimer = setInterval(tick, 1000);
}
async function afSend() {
  const r = await Profile.resetStart(afName);
  $('afSent').textContent = `Đã gửi mã 6 số tới ${r.to}`;
  afCooldown($('afResend'));
}
function shakeBox(sel) { const box = document.querySelector(sel); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
$('authForgotLink').addEventListener('click', () => showForgot(true));
$('afBack').addEventListener('click', () => { clearInterval(afTimer); showForgot(false); });
$('afNew').addEventListener('input', () => showStrength($('afStrength'), $('afNew').value));
for (const id of ['afCode', 'recCode']) $(id).addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); });
$('afResend').addEventListener('click', async () => {
  $('afMsg').textContent = '';
  try { await afSend(); } catch (err) { $('afMsg').textContent = mailErr(err); }
});
$('authForgot').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = $('afMsg'), btn = $('afSubmit');
  msg.textContent = '';
  let err = '';
  if (afStep === 1) {
    afName = $('afUser').value.trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(afName)) err = AUTH_ERRORS.NAME;
  } else {
    const code = $('afCode').value.trim(), pw = $('afNew').value;
    err = !/^\d{6}$/.test(code) ? 'Nhập đủ 6 số của mã xác nhận' : pw.length < 6 ? AUTH_ERRORS.WEAK : pw !== $('afNew2').value ? AUTH_ERRORS.MISMATCH : '';
  }
  if (!err) {
    btn.disabled = true; btn.classList.add('busy');
    btn.textContent = afStep === 1 ? 'Đang gửi mã…' : 'Đang đặt lại…';
    try {
      if (afStep === 1) { await afSend(); afSetStep(2); }
      else {
        await Profile.resetConfirm(afName, $('afCode').value.trim(), $('afNew').value);
        clearInterval(afTimer);
        showForgot(false);
        setAuthMode('login');
        $('authUser').value = afName;
        $('authPass').value = '';
        authLive();
        $('authMsg').textContent = 'Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.';
        $('authMsg').classList.add('ok');
        $('authPass').focus();
      }
    } catch (ex) { err = mailErr(ex); }
    btn.disabled = false; btn.classList.remove('busy');
    if (!$('authForgot').hidden) btn.textContent = afStep === 1 ? 'Gửi mã' : 'Đặt lại mật khẩu';
  }
  if (err) { msg.textContent = err; shakeBox('.auth-box'); }
});
// Thông báo lỗi đăng nhập bình thường thì bỏ kiểu "thành công"
for (const id of ['authUser', 'authPass']) $(id).addEventListener('input', () => $('authMsg').classList.remove('ok'));

// ----- Gmail khôi phục (Hồ sơ › Cài đặt) -----
async function renderRecovery() {
  const row = $('recRow');
  const show = Profile.canRecover() && Profile.signedIn() && !Profile.isGuest() && Profile.provider() !== 'google';
  row.hidden = !show;
  if (show) {
    $('recEmailText').textContent = 'Đang tải…';
    let email = Profile.recoveryEmail(), failed = '';
    try { email = await Profile.loadRecovery(); } catch (e) { failed = e.message || 'SERVER'; }
    // Báo đúng lý do: trước đây lỗi gì cũng ghi "kiểm tra mạng", kể cả khi máy chủ chặn quyền đọc
    $('recEmailText').textContent = email || (
      failed === 'DENIED' ? 'Máy chủ chặn quyền đọc – chủ web cần dán firebase-rules.json mới (mục "recovery") vào Firebase rồi bấm Publish'
      : failed === 'SESSION' ? 'Phiên đăng nhập đã hết hạn – đăng xuất rồi đăng nhập lại'
      : failed === 'NETWORK' ? 'Không có mạng, thử lại sau'
      : failed ? 'Không tải được, thử lại sau'
      : 'Chưa có – thêm để lấy lại mật khẩu khi quên');
    row.classList.toggle('set', !!email);
    $('recBtn').textContent = email ? 'Đổi' : 'Thêm';
  }
  renderMailNotify();
}
let recStep = 1;
function recSetStep(n) {
  recStep = n;
  $('recS1').hidden = n !== 1;
  $('recS2').hidden = n !== 2;
  $('recSubmit').textContent = n === 1 ? 'Gửi mã xác nhận' : 'Xác nhận';
  setTimeout(() => $(n === 1 ? 'recEmailIn' : 'recCode').focus(), 50);
}
$('recBtn').addEventListener('click', () => {
  const cur = Profile.recoveryEmail();
  $('recCurrent').hidden = !cur;
  $('recCurrent').textContent = cur ? 'Đang dùng: ' + cur : '';
  $('recRemove').hidden = !cur;
  $('recEmailIn').value = ''; $('recCode').value = ''; $('recMsg').textContent = '';
  openModal('recModal');
  recSetStep(1);
});
$('recForm').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = $('recMsg'), btn = $('recSubmit');
  msg.textContent = '';
  let err = '';
  const email = $('recEmailIn').value.trim();
  if (recStep === 1 && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) err = AUTH_ERRORS.BAD_EMAIL;
  if (recStep === 2 && !/^\d{6}$/.test($('recCode').value.trim())) err = 'Nhập đủ 6 số của mã xác nhận';
  if (!err) {
    btn.disabled = true; btn.classList.add('busy');
    btn.textContent = recStep === 1 ? 'Đang gửi mã…' : 'Đang xác nhận…';
    try {
      if (recStep === 1) {
        const r = await Profile.recoveryStart(email);
        $('recSent').textContent = `Đã gửi mã 6 số tới ${r.to}. Mở Gmail rồi nhập mã vào đây.`;
        recSetStep(2);
      } else {
        const saved = await Profile.recoveryConfirm($('recCode').value);
        $('recModal').hidden = true;
        toast('Đã lưu Gmail khôi phục: ' + saved);
        renderRecovery();
      }
    } catch (ex) { err = mailErr(ex); }
    btn.disabled = false; btn.classList.remove('busy');
    btn.textContent = recStep === 1 ? 'Gửi mã xác nhận' : 'Xác nhận';
  }
  if (err) { msg.textContent = err; shakeBox('.rec-box'); }
});
$('recAgain').addEventListener('click', () => { $('recMsg').textContent = ''; $('recCode').value = ''; recSetStep(1); });
$('recRemove').addEventListener('click', async () => {
  if (!confirm('Gỡ Gmail khôi phục? Bạn sẽ không lấy lại được mật khẩu qua email và không nhận thông báo qua Gmail nữa.')) return;
  try {
    await Profile.recoveryRemove();
    $('recModal').hidden = true;
    toast('Đã gỡ Gmail khôi phục');
    renderRecovery();
  } catch (ex) { $('recMsg').textContent = mailErr(ex); }
});

// ----- Đăng nhập bằng Google (Gmail) và chế độ khách -----
$('authGoogle').hidden = !Profile.remote; // cần Firebase
function showNameStep(on, suggest = '') {
  $('authForm').hidden = on;
  $('authAlt').hidden = on;
  document.querySelector('.auth-tabs').hidden = on;
  $('authNameForm').hidden = !on;
  $('authGMsg').textContent = '';
  if (on) {
    $('authGEmail').textContent = Profile.email();
    $('authGName').value = suggest;
    $('authGName').focus();
  }
}
// Trình duyệt trong Zalo / Facebook / Messenger…: Google không cho đăng nhập, hướng dẫn mở bằng Chrome / Safari
function renderInAppHint() {
  const box = $('authInApp');
  box.hidden = !(Profile.remote && Profile.inAppBrowser());
  if (box.hidden) return;
  const android = /Android/i.test(navigator.userAgent);
  $('authInAppText').innerHTML = `Bạn đang mở web trong trình duyệt của <b>${escapeHtml(Profile.inAppName())}</b>, Google không cho đăng nhập ở đây.
    Bấm <b>⋮</b> hoặc <b>•••</b> ở góc màn hình › <b>Mở bằng trình duyệt</b> (${android ? 'Chrome' : 'Safari'}), hoặc sao chép link rồi dán vào ${android ? 'Chrome' : 'Safari'}.`;
  $('authInAppOpen').hidden = !android;
}
$('authInAppOpen').addEventListener('click', () => {
  // Android: mở thẳng Chrome bằng intent
  const u = new URL(location.href);
  location.href = `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;end`;
});
$('authInAppCopy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); toast('Đã sao chép link, hãy dán vào Chrome / Safari'); }
  catch { prompt('Sao chép link này rồi mở bằng Chrome / Safari:', location.href); }
});
renderInAppHint();
// Tải sẵn SDK Google để lúc bấm nút mở được cửa sổ đăng nhập ngay (điện thoại chặn cửa sổ mở trễ)
if (Profile.remote && !Profile.inAppBrowser()) {
  const pre = () => Profile.preloadGoogle().catch(() => {});
  if ('requestIdleCallback' in window) requestIdleCallback(pre, { timeout: 2500 }); else setTimeout(pre, 800);
}

function googleResult(r) {
  if (r.needName) showNameStep(true, r.suggest); // lần đầu: chọn tên hiển thị
  else enterApp();
}
$('authGoogle').addEventListener('click', () => {
  const msg = $('authMsg');
  msg.textContent = '';
  msg.classList.remove('ok');
  const btn = $('authGoogle');
  btn.disabled = true;
  btn.classList.add('busy');
  // Không await gì trước loginGoogle(): cửa sổ Google phải mở ngay trong lần bấm
  Profile.loginGoogle().then(googleResult, err => {
    if (err.message === 'IN_APP') renderInAppHint();
    if (err.message !== 'CANCELLED') msg.textContent = AUTH_ERRORS[err.message] || 'Có lỗi xảy ra, thử lại sau.';
  }).finally(() => { btn.disabled = false; btn.classList.remove('busy'); });
});
$('authNameForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('authGMsg').textContent = '';
  $('authGSubmit').disabled = true;
  try {
    await Profile.chooseName($('authGName').value);
    showNameStep(false);
    enterApp();
  } catch (err) {
    $('authGMsg').textContent = AUTH_ERRORS[err.message] || 'Có lỗi xảy ra, thử lại sau.';
    if (err.message === 'SESSION') { Profile.cancelGoogle(); setTimeout(() => showNameStep(false), 1500); }
  }
  $('authGSubmit').disabled = false;
});
$('authGCancel').addEventListener('click', () => { Profile.cancelGoogle(); showNameStep(false); });
$('authGuest').addEventListener('click', () => { Profile.enterGuest(); enterApp(); });

// Khách bấm vào tính năng cần tài khoản: mời đăng nhập
function guestBlocked(what) {
  if (confirm(`Chế độ khách không ${what} được. Đăng nhập hoặc đăng ký tài khoản (miễn phí)?`)) leaveGuest();
}
async function leaveGuest() {
  await Profile.logout();
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();
}

// ----- Cài đặt: gửi thông báo về Gmail (tài khoản Google) -----
async function renderMailNotify() {
  const row = $('mailNotifyRow'), box = $('mailNotifyToggle'), note = $('mailNotifyNote');
  if (!row) return;
  row.hidden = note.hidden = !Profile.remote;
  if (!Profile.remote) return;
  const can = Profile.canEmail();
  box.disabled = !can;
  if (!can) { box.checked = false; note.textContent = Profile.canRecover() && Profile.provider() !== 'google' ? 'Thêm Gmail khôi phục (ở dưới) để nhận thông báo qua Gmail.' : 'Đăng nhập bằng Google để nhận thông báo qua Gmail.'; return; }
  note.textContent = 'Gửi tới ' + Profile.email();
  box.checked = await Profile.getEmailNotify();
}
$('mailNotifyToggle').addEventListener('change', async e => {
  const on = e.target.checked;
  e.target.disabled = true;
  try {
    await Profile.setEmailNotify(on);
    toast(on ? 'Đã bật: thông báo sẽ được gửi về ' + Profile.email() : 'Đã tắt thông báo qua Gmail');
  } catch (err) {
    e.target.checked = !on;
    $('mailNotifyNote').textContent = err.message === 'DENIED'
      ? 'Máy chủ chưa cho lưu: chủ web cần dán lại firebase-rules.json (có mục "notify") rồi bấm Publish.'
      : 'Không lưu được, kiểm tra mạng rồi thử lại.';
  }
  e.target.disabled = !Profile.canEmail();
});

// Vừa quay lại từ trang đăng nhập Google (redirect) thì hoàn tất đăng nhập trước, không thì khôi phục phiên cũ
(async () => {
  try {
    const g = await Profile.resumeGoogle();
    if (g) { googleResult(g); return; }
  } catch (err) {
    if (err.message !== 'CANCELLED') $('authMsg').textContent = AUTH_ERRORS[err.message] || 'Đăng nhập Google không thành công, thử lại sau.';
  }
  const ok = await Profile.restore();
  if (ok) enterApp();
  else if (!matchMedia('(pointer: coarse)').matches) $('authUser').focus(); // điện thoại: không bật bàn phím che màn đăng nhập
})();

// ---------------- Bảng xếp hạng ----------------

let lbBy = 'exp';
let lbData = { exp: null, elo: null, medal: null, medals: {} };

async function openLeaderboard() {
  openModal('lbModal');
  lbData = { exp: null, elo: null, medal: null, medals: {} };
  $('lbSearch').value = '';
  await loadLeaderboard();
}

async function loadLeaderboard() {
  const by = lbBy;
  for (const b of document.querySelectorAll('#lbTabs button')) b.classList.toggle('on', b.dataset.by === by);
  $('lbNote').textContent = by === 'medal' ? 'Tổng huy chương Contest · xếp theo Vàng, rồi Bạc, rồi Đồng'
    : Profile.remote ? (by === 'elo' ? 'Toàn thế giới · 100 người Elo cao nhất · tính cả ván đấu máy' : 'Toàn thế giới · xếp theo exp rank (chỉ ván Online)')
    : 'Chỉ gồm tài khoản trên máy này · bảng toàn thế giới: xem README';
  $('lbList').innerHTML = '<p class="empty">Đang tải…</p>';
  $('lbPodium').innerHTML = '';
  $('lbMe').hidden = true;
  try {
    if (!lbData[by]) {
      if (by === 'medal') {
        const [table, photos] = await Promise.all([Contest.medalTable(), Profile.photos().catch(() => ({}))]);
        const me = Profile.uid();
        lbData.medal = table.map(r => ({ ...r, me: r.uid === me, photo: r.uid === me ? Profile.me().photo : (photos[r.uid] || '') }));
      } else {
        const [rows, medals] = await Promise.all([Profile.leaderboard(by), Contest.medals().catch(() => ({}))]);
        lbData[by] = rows;
        lbData.medals = medals;
      }
    }
    if (lbBy === by) renderLeaderboard();
  } catch {
    $('lbList').innerHTML = '<p class="empty">Không tải được bảng xếp hạng. Kiểm tra mạng và cấu hình Firebase.</p>';
  }
}

function lbValue(p) {
  if (lbBy === 'medal') return `${p.total} huy chương`;
  return lbBy === 'elo' ? `${p.elo} Elo` : `${p.exp} exp`;
}

function renderLeaderboard() {
  const by = lbBy;
  const all = lbData[by] || [];
  const q = $('lbSearch').value.trim().toLowerCase();
  const rows = all.map((p, i) => ({ ...p, pos: i + 1 })).filter(p => !q || p.name.toLowerCase().includes(q));
  const medal = by === 'medal';
  $('lbHeader').className = 'rank-row rank-header' + (medal ? ' medal-mode' : '');
  $('lbHeader').innerHTML = medal
    ? '<span>#</span><span>Người chơi</span><span>Vàng</span><span>Bạc</span><span>Đồng</span><span>Tổng</span>'
    : '<span>#</span><span>Người chơi</span><span>Rank</span><span>Exp</span><span>Elo</span><span>T / H / B</span>';

  // Bục top 3 (khi không tìm kiếm)
  const pod = $('lbPodium');
  pod.innerHTML = '';
  if (!q && all.length) {
    const top = all.slice(0, 3);
    const order = top.length === 1 ? [0] : top.length === 2 ? [1, 0] : [1, 0, 2];
    for (const i of order) {
      const p = top[i];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'podium-step ' + MEDAL_CLS[i + 1] + (p.me ? ' me' : '');
      b.innerHTML = '<span class="avatar"></span><b class="ps-name"></b><small></small><span class="ps-block"></span>';
      setAvatar(b.querySelector('.avatar'), { name: p.name, photo: p.photo, me: true, uid: p.uid }, 'w');
      b.querySelector('.ps-name').innerHTML = nameHtml(p.name, p.title);
      b.querySelector('small').textContent = lbValue(p);
      b.querySelector('.ps-block').appendChild(medalEl(i + 1));
      b.title = `Xem hồ sơ ${p.name}`;
      b.addEventListener('click', () => openProfile(p.uid));
      pod.appendChild(b);
    }
  }

  // Vị trí của mình (nếu có trên bảng)
  const mine = all.findIndex(p => p.me);
  const meBox = $('lbMe');
  meBox.hidden = mine < 0;
  if (mine >= 0) {
    const p = all[mine];
    meBox.innerHTML = `<span class="lb-me-pos">#${mine + 1}</span><span class="avatar sm"></span><span class="lb-me-main"><b>Vị trí của bạn</b><small>${lbValue(p)}${mine > 0 ? ` · cách #${mine} ${lbGap(all[mine - 1], p)}` : ' · dẫn đầu bảng!'}</small></span>`;
    setAvatar(meBox.querySelector('.avatar'), { name: p.name, photo: p.photo, me: true, uid: p.uid }, 'w');
    meBox.onclick = () => { const el = $('lbList').querySelector('.rank-row.me'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  }

  const list = $('lbList');
  list.innerHTML = '';
  for (const p of rows) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'rank-row clickable' + (p.me ? ' me' : '') + (medal ? ' medal-mode' : '');
    row.title = `Xem hồ sơ ${p.name}`;
    row.addEventListener('click', () => openProfile(p.uid));
    const no = p.pos <= 3 ? `<span class="podium p${p.pos}">${p.pos}</span>` : p.pos;
    if (medal) {
      row.innerHTML = `<span class="rank-no">${no}</span><span class="rank-name"><span class="avatar sm"></span><span class="nm"></span></span>
        <span class="mt-cell">${p.gold ? medalEl(1).outerHTML + p.gold : '<i>0</i>'}</span>
        <span class="mt-cell">${p.silver ? medalEl(2).outerHTML + p.silver : '<i>0</i>'}</span>
        <span class="mt-cell">${p.bronze ? medalEl(3).outerHTML + p.bronze : '<i>0</i>'}</span>
        <span class="rank-elo">${p.total}</span>`;
    } else {
      const r = Profile.rankOf(p.exp);
      row.innerHTML = `<span class="rank-no">${no}</span>
        <span class="rank-name"><span class="avatar sm"></span><span class="nm"></span></span>
        <span class="rank-tier">${rankMedalOnly(r)}<span style="color:${r.color}"><span class="rt-name">${r.name} </span>${r.text.slice(r.name.length + 1)}</span></span>
        <span class="rank-elo${by === 'exp' ? ' hot' : ''}">${p.exp}</span>
        <span class="rank-elo2${by === 'elo' ? ' hot' : ''}">${p.elo}</span>
        <span class="wdl"><i class="w">${p.wins}</i> / ${p.draws} / <i class="l">${p.losses}</i></span>`;
      const won = Contest.count(lbData.medals[p.uid]);
      if (won.some(Boolean)) {
        const ms = document.createElement('span');
        ms.className = 'medals';
        won.forEach((n, k) => { if (n) ms.appendChild(medalChip(k + 1, n)); });
        row.querySelector('.rank-name').appendChild(ms);
      }
    }
    row.querySelector('.nm').innerHTML = nameHtml(p.name, p.title) + (p.me ? ' <span class="muted">(bạn)</span>' : '');
    setAvatar(row.querySelector('.avatar'), { name: p.name, photo: p.photo, me: true, uid: p.uid }, 'w');
    list.appendChild(row);
  }
  if (!all.length) list.innerHTML = `<p class="empty">${medal ? 'Chưa có ai giành huy chương. Contest đầu tiên đang chờ bạn!' : 'Chưa có ai trên bảng. Chơi một ván Online để có tên ở đây!'}</p>`;
  else if (!rows.length) list.innerHTML = '<p class="empty">Không có người chơi nào khớp.</p>';
}

function lbGap(above, me) {
  if (lbBy === 'medal') return 'vài huy chương';
  return lbBy === 'elo' ? `${above.elo - me.elo} Elo` : `${above.exp - me.exp} exp`;
}

for (const b of document.querySelectorAll('#lbTabs button')) b.addEventListener('click', () => { lbBy = b.dataset.by; loadLeaderboard(); });
$('lbSearch').addEventListener('input', renderLeaderboard);

// ---------------- Bảng quản trị (chủ web: đầy đủ; admin: mute chat, cấp danh hiệu, thông báo toàn web) ----------------

let adminRows = [];

async function openAdmin() {
  if (!Profile.isAdmin()) return;
  const owner = Profile.isOwner();
  $('adminCsv').hidden = !owner;
  $('adminHintOwner').hidden = !owner;
  $('adminHintStaff').hidden = owner;
  openModal('adminModal');
  if (!$('adminFair').hidden && typeof FairPlay !== 'undefined') FairPlay.renderAdmin($('adminFair')); // nút Tải lại ở tab Fair-play
  muteFormFor = null;
  $('adminSearch').value = '';
  $('adminMsg').className = 'admin-msg';
  $('adminMsg').textContent = '';
  $('adminCount').textContent = '';
  $('adminNote').textContent = Profile.remote
    ? ''
    : 'Chế độ cục bộ: chỉ thấy tài khoản tạo trên trình duyệt này, người chơi ở máy khác sẽ không hiện ở đây (bật Firebase: xem README).';
  $('adminList').innerHTML = '<p class="empty">Đang tải…</p>';
  try {
    const { rows, adminsDenied } = await Profile.listPlayers();
    adminRows = rows;
    renderAdminList();
    if (adminsDenied && owner) {
      $('adminMsg').className = 'admin-msg err';
      $('adminMsg').textContent = 'Chưa đọc được danh sách admin: hãy dán luật Firebase mới (có mục "admins") rồi bấm Publish. Tới lúc đó nút cấp / thu hồi chưa hoạt động.';
    }
  } catch (err) {
    const why = err.message === 'NETWORK' ? 'Kiểm tra mạng Internet.'
      : err.message === 'DENIED' ? 'Máy chủ từ chối đọc, kiểm tra luật Firebase.'
      : err.message === 'SERVER' ? 'Kiểm tra lại databaseURL trong config.js.'
      : 'Kiểm tra mạng và cấu hình Firebase (xem README).';
    $('adminList').innerHTML = '';
    const msg = document.createElement('p');
    msg.className = 'empty';
    msg.textContent = `Không tải được danh sách (mã lỗi: ${err.message}). ${why}`;
    $('adminList').appendChild(msg);
  }
}

let adminFilter = 'all';
let muteFormFor = null; // uid đang mở form mute

const MUTE_DURATIONS = [['3600000', '1 giờ'], ['86400000', '1 ngày'], ['604800000', '7 ngày'], ['0', 'Vĩnh viễn']];

function renderAdminStats() {
  const n = adminRows.length;
  const admins = adminRows.filter(p => p.owner || p.admin).length;
  const muted = adminRows.filter(p => p.muted).length;
  const games = Math.round(adminRows.reduce((a, p) => a + (p.games || 0), 0) / 2);
  const hasLast = adminRows.some(p => p.lastGame);
  const active = adminRows.filter(p => p.lastGame && Date.now() - p.lastGame < 7 * 86400000).length;
  $('adminStats').innerHTML = [
    ['Người chơi', n, 'i-users'], ['Hoạt động 7 ngày', hasLast ? active : '–', 'i-flame'], ['Ván Online', games, 'i-globe'],
    ['Admin', admins, 'i-shield'], ['Bị mute', muted, 'i-mute'],
  ].map(([k, v, ic]) => `<div class="as-tile"><svg class="ic"><use href="#${ic}"/></svg><b>${v}</b><span>${k}</span></div>`).join('');
  $('adminCount').textContent = `${n} người chơi · ${admins} admin · ${muted} bị mute chat`;
}

function renderAdminFilters() {
  const defs = [
    ['all', 'Tất cả', () => true], ['admin', 'Admin', p => p.owner || p.admin], ['muted', 'Bị mute', p => p.muted],
    ['titled', 'Có danh hiệu', p => !!p.title], ['new', 'Chưa chơi Online', p => !p.games],
  ];
  const box = $('adminFilters');
  box.innerHTML = defs.map(([k, t, f]) => `<button type="button" class="lib-filter${adminFilter === k ? ' on' : ''}" data-f="${k}">${t}<span>${adminRows.filter(f).length}</span></button>`).join('');
  box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { adminFilter = b.dataset.f; renderAdminList(); }));
  return Object.fromEntries(defs.map(d => [d[0], d[2]]));
}

function muteText(info) {
  if (!info) return '';
  const left = info.until ? Number(info.until) - Date.now() : 0;
  return 'Mute' + (info.until ? ` · còn ${fmtSpan(left)}` : ' · vĩnh viễn') + (info.by ? ` · bởi ${info.by}` : '') + (info.reason ? ` · ${info.reason}` : '');
}

function renderAdminList() {
  renderAdminStats();
  const filters = renderAdminFilters();
  const q = $('adminSearch').value.trim().toLowerCase();
  const sort = $('adminSort').value;
  const cmp = {
    role: (x, y) => (y.owner - x.owner) || (y.admin - x.admin) || (y.muted - x.muted) || x.name.localeCompare(y.name),
    name: (x, y) => x.name.localeCompare(y.name),
    elo: (x, y) => y.elo - x.elo, exp: (x, y) => y.exp - x.exp, games: (x, y) => y.games - x.games,
    active: (x, y) => (y.lastGame || 0) - (x.lastGame || 0),
  }[sort] || (() => 0);
  const rows = adminRows.filter(p => (!q || p.name.toLowerCase().includes(q)) && filters[adminFilter](p)).sort(cmp);
  const list = $('adminList');
  const isOwnerView = Profile.isOwner(); // danh sách của admin chỉ có danh hiệu và mute; không đụng tới chủ web và admin khác
  list.innerHTML = '';
  for (const p of rows) {
    const row = document.createElement('div');
    row.className = 'admin-row' + (p.me ? ' me' : '') + (p.muted ? ' muted-user' : '');
    const r = Profile.rankOf(p.exp);
    row.innerHTML = `<button type="button" class="admin-who" title="Xem hồ sơ"><span class="avatar"></span>
        <span class="admin-name"><b></b><small></small><small class="admin-mute-info"></small></span></button>
      <div class="admin-actions"></div>`;
    row.querySelector('b').innerHTML = nameHtml(p.name, p.title) + (p.me ? ' <span class="muted">(bạn)</span>' : '')
      + (p.owner ? ' <span class="role-badge">Chủ web</span>' : p.admin ? ' <span class="role-badge">Admin</span>' : '');
    row.querySelector('small').innerHTML = `<span style="color:${r.color}">${r.name}</span> · ${p.elo} Elo · ${p.games} ván${p.lastGame ? ` · ${timeAgo(p.lastGame)}` : ''}`;
    const mi = row.querySelector('.admin-mute-info');
    mi.textContent = p.muted ? muteText(p.muteInfo) : '';
    mi.hidden = !p.muted;
    setAvatar(row.querySelector('.avatar'), { name: p.name, photo: p.photo, me: true, uid: p.uid }, 'w');
    row.querySelector('.admin-who').addEventListener('click', () => openProfile(p.uid));
    const acts = row.querySelector('.admin-actions');

    const sel = document.createElement('select');
    sel.className = 'title-select';
    sel.title = 'Cấp danh hiệu (GM, IM, …)';
    sel.innerHTML = '<option value="">Danh hiệu</option>' + (Profile.TITLES || []).map(t => `<option value="${t}" ${p.title === t ? 'selected' : ''}>${t}</option>`).join('');
    sel.addEventListener('change', () => setPlayerTitle(p, sel));
    if (isOwnerView || !p.owner) acts.appendChild(sel);

    if (isOwnerView && !p.owner) {
      const fb = document.createElement('button');
      fb.type = 'button';
      fb.className = p.frames && p.frames.length ? 'act-on' : 'act-plain';
      fb.innerHTML = `<svg class="ic"><use href="#i-frame"/></svg>Khung${p.frames && p.frames.length ? `<span>&nbsp;(${p.frames.length})</span>` : ''}`;
      fb.title = 'Cấp hoặc thu hồi khung avatar';
      fb.addEventListener('click', () => openFrameGrant(p));
      acts.appendChild(fb);
    }
    if (!p.me && !p.owner && (isOwnerView || !p.admin)) {
      const m = document.createElement('button');
      m.type = 'button';
      m.className = p.muted ? 'act-on' : 'act-danger';
      m.innerHTML = `<svg class="ic"><use href="#${p.muted ? 'i-volume' : 'i-mute'}"/></svg>${p.muted ? 'Bỏ mute' : 'Mute'}`;
      m.title = p.muted ? 'Cho phép chat lại' : 'Tắt chat vì nói tục / spam';
      m.addEventListener('click', () => {
        if (p.muted) toggleMute(p, m);
        else { muteFormFor = muteFormFor === p.uid ? null : p.uid; renderAdminList(); }
      });
      acts.appendChild(m);
    }
    if (isOwnerView && !p.owner) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = p.admin ? 'act-plain' : 'act-on';
      b.innerHTML = `<svg class="ic"><use href="#i-shield"/></svg>${p.admin ? 'Thu hồi' : 'Cấp admin'}`;
      b.addEventListener('click', () => toggleAdmin(p, b));
      acts.appendChild(b);
    }
    list.appendChild(row);

    if (muteFormFor === p.uid && !p.muted) {
      const f = document.createElement('form');
      f.className = 'mute-form';
      f.innerHTML = `<input name="reason" maxlength="100" placeholder="Lý do (không bắt buộc)" value="Nói tục / spam trong chat">
        <select name="dur">${MUTE_DURATIONS.map(([v, t]) => `<option value="${v}"${v === '86400000' ? ' selected' : ''}>${t}</option>`).join('')}</select>
        <button type="submit" class="act-danger">Mute chat</button><button type="button" class="act-plain">Hủy</button>`;
      f.addEventListener('submit', e => { e.preventDefault(); toggleMute(p, f.querySelector('[type=submit]'), f.reason.value.trim(), Number(f.dur.value)); });
      f.querySelector('.act-plain').addEventListener('click', () => { muteFormFor = null; renderAdminList(); });
      list.appendChild(f);
      setTimeout(() => f.reason.focus(), 0);
    }
  }
  if (!rows.length) list.innerHTML = '<p class="empty">Không có người chơi nào khớp.</p>';
  else if (adminRows.length <= 1 && !q) list.insertAdjacentHTML('beforeend', '<p class="empty">Mới chỉ có tài khoản ADMIN. Người khác cần đăng ký và vào web ít nhất một lần thì mới hiện ở đây.</p>');
}

// Xuất danh sách người chơi ra CSV (mở bằng Excel / Google Sheets)
function exportPlayersCsv() {
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['Tên', 'Danh hiệu', 'Vai trò', 'Rank', 'Exp', 'Elo', 'Ván Online', 'Thắng', 'Hòa', 'Thua', 'Bị mute', 'Hoạt động gần nhất'];
  const lines = [head.map(h => cell(I18N.t(h))).join(',')];
  for (const p of adminRows) {
    lines.push([p.name, p.title, p.owner ? 'Chủ web' : p.admin ? 'Admin' : '', Profile.rankOf(p.exp).name, p.exp, p.elo, p.games, p.wins, p.draws, p.losses,
      p.muted ? 'Có' : '', p.lastGame ? new Date(p.lastGame).toLocaleString(I18N.locale()) : ''].map(cell).join(','));
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = `royal-gambit-nguoi-choi-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ----- Thông báo toàn web -----
let annKind = 'info';
async function renderAnnounceAdmin() {
  const box = $('annCurrent');
  box.innerHTML = '<p class="muted">Đang tải…</p>';
  const a = await Profile.getAnnounce();
  box.innerHTML = '';
  if (!a) { box.innerHTML = '<p class="muted">Hiện không có thông báo nào.</p>'; return; }
  const el = document.createElement('div');
  el.className = 'announce-bar preview ' + a.kind;
  el.innerHTML = '<svg class="ic"><use href="#i-megaphone"/></svg><span></span>';
  el.querySelector('span').textContent = a.text;
  box.appendChild(el);
  box.insertAdjacentHTML('beforeend', `<p class="muted">Đăng bởi ${escapeHtml(a.by)} · ${timeAgo(a.at)}${a.until ? ` · tự ẩn sau ${fmtSpan(a.until - Date.now())}` : ''}</p>`);
}

for (const b of document.querySelectorAll('#annKind button')) {
  b.addEventListener('click', () => { annKind = b.dataset.k; for (const x of document.querySelectorAll('#annKind button')) x.classList.toggle('on', x === b); });
}
$('annPost').addEventListener('click', async () => {
  const text = $('annText').value.trim();
  const msg = $('annMsg');
  if (text.length < 3) { setContestMsg(msg, 'Nội dung thông báo quá ngắn.', true); return; }
  const h = Number($('annDur').value);
  $('annPost').disabled = true;
  try {
    const mail = Profile.remote && $('annMail').checked;
    await Profile.setAnnounce({ text, kind: annKind, until: h ? Date.now() + h * 3600000 : 0, mail });
    setContestMsg(msg, mail ? 'Đã đăng thông báo. Email sẽ được gửi tới người đã bật thông báo Gmail trong vòng 5 phút.' : 'Đã đăng thông báo cho mọi người chơi.');
    $('annText').value = '';
    renderAnnounceAdmin();
    refreshAnnounce(true);
  } catch (err) {
    setContestMsg(msg, err.message === 'DENIED' ? 'Máy chủ từ chối: hãy dán luật Firebase mới (có mục "announce") rồi bấm Publish.' : AUTH_ERRORS[err.message] || 'Có lỗi xảy ra, thử lại sau.', true);
  }
  $('annPost').disabled = false;
});
$('annClear').addEventListener('click', async () => {
  if (!confirm('Gỡ thông báo đang hiện?')) return;
  try {
    await Profile.setAnnounce(null);
    setContestMsg($('annMsg'), 'Đã gỡ thông báo.');
    renderAnnounceAdmin();
    refreshAnnounce(true);
  } catch (err) {
    setContestMsg($('annMsg'), err.message === 'DENIED' ? 'Máy chủ từ chối: hãy dán luật Firebase mới (có mục "announce") rồi bấm Publish.' : 'Có lỗi xảy ra, thử lại sau.', true);
  }
});
for (const b of document.querySelectorAll('#adminTabs button')) {
  b.addEventListener('click', () => {
    for (const x of document.querySelectorAll('#adminTabs button')) x.classList.toggle('on', x === b);
    $('adminPlayers').hidden = b.dataset.tab !== 'players';
    $('adminAnnounce').hidden = b.dataset.tab !== 'announce';
    $('adminFair').hidden = b.dataset.tab !== 'fair';
    if (b.dataset.tab === 'fair' && typeof FairPlay !== 'undefined') FairPlay.renderAdmin($('adminFair'));
    if (b.dataset.tab === 'announce') { $('annMailRow').hidden = !Profile.remote; renderAnnounceAdmin(); }
  });
}
$('adminSort').addEventListener('change', renderAdminList);
$('adminCsv').addEventListener('click', exportPlayersCsv);

// Thanh thông báo cho mọi người (đầu trang). Ẩn thì nhớ theo thời điểm đăng.
const ANN_HIDE_KEY = 'rg-announce-hidden';
let annShown = null;
async function refreshAnnounce(force) {
  const a = await Profile.getAnnounce().catch(() => null);
  const bar = $('announceBar');
  let hidden = 0;
  try { hidden = Number(localStorage.getItem(ANN_HIDE_KEY)) || 0; } catch {}
  if (!a || (hidden === a.at && !force)) { bar.hidden = true; annShown = null; return; }
  annShown = a;
  bar.className = 'announce-bar ' + a.kind;
  $('announceText').textContent = a.text;
  bar.hidden = false;
}
$('announceClose').addEventListener('click', () => {
  if (annShown) try { localStorage.setItem(ANN_HIDE_KEY, String(annShown.at)); } catch {}
  $('announceBar').hidden = true;
});
setInterval(() => refreshAnnounce(false), 5 * 60000);
refreshAnnounce(false);

// ----- Khung avatar: chủ web cấp / thu hồi -----
let frameTarget = null;
function openFrameGrant(p) {
  frameTarget = p;
  p.frames = p.frames || [];
  $('frameMsg').textContent = '';
  $('frameMsg').className = 'admin-msg';
  $('frameFor').textContent = p.name;
  renderFrameGrant();
  openModal('frameModal');
  // Đọc lại quyền mới nhất: bảng quản trị có thể đã mở lâu, tránh bấm nhầm cấp thành thu hồi vì dữ liệu cũ
  Profile.grantsOf(p.uid).then(list => {
    if (frameTarget !== p) return;
    p.frames = list;
    renderFrameGrant();
    renderAdminList();
  }).catch(() => {});
}
function renderFrameGrant() {
  const p = frameTarget, box = $('frameGrid');
  if (!p) return;
  box.innerHTML = '';
  for (const [key, name] of FRAMES) {
    const has = p.frames.includes(key);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'frame-opt' + (has ? ' on' : '');
    b.innerHTML = '<span class="avatar"></span><b></b><small></small>';
    setAvatar(b.querySelector('.avatar'), { name: p.name, photo: p.photo, frame: key }, 'w');
    b.querySelector('b').textContent = name;
    b.querySelector('small').textContent = has ? 'Đã cấp · bấm để thu hồi' : 'Bấm để cấp';
    b.addEventListener('click', () => toggleFrameGrant(p, key, !has));
    box.appendChild(b);
  }
  $('frameRevokeAll').hidden = !p.frames.length;
}
async function toggleFrameGrant(p, key, on) {
  const msg = $('frameMsg'), name = frameInfo(key)[1];
  msg.className = 'admin-msg';
  msg.textContent = '';
  for (const b of $('frameGrid').children) b.disabled = true;
  try {
    await Profile.setFrameGrant(p.uid, key, on);
    p.frames = on ? [...p.frames, key] : p.frames.filter(k => k !== key);
    msg.textContent = on ? `Đã cấp khung ${name} cho ${p.name}.` : `Đã thu hồi khung ${name} của ${p.name}.`;
    renderAdminList();
    await refreshFrames();
  } catch (err) {
    msg.className = 'admin-msg err';
    msg.textContent = frameError(err);
  }
  renderFrameGrant();
}
const frameError = err => err.message === 'DENIED' ? 'Chưa ghi được: hãy dán firebase-rules.json mới vào Firebase (mục frameGrants, frameOn) rồi bấm Publish.'
  : err.message === 'NETWORK' ? AUTH_ERRORS.NETWORK : 'Có lỗi, thử lại.';
$('frameRevokeAll').addEventListener('click', async () => {
  const p = frameTarget;
  if (!p || !p.frames.length || !confirm(`Thu hồi tất cả khung của ${p.name}?`)) return;
  const msg = $('frameMsg');
  $('frameRevokeAll').disabled = true;
  try {
    for (const k of [...p.frames]) { await Profile.setFrameGrant(p.uid, k, false); p.frames = p.frames.filter(x => x !== k); }
    msg.className = 'admin-msg';
    msg.textContent = `Đã thu hồi tất cả khung của ${p.name}.`;
    renderAdminList();
    await refreshFrames();
  } catch (err) {
    msg.className = 'admin-msg err';
    msg.textContent = frameError(err);
  }
  $('frameRevokeAll').disabled = false;
  renderFrameGrant();
});

// Người chơi tự chọn khung đang có (Hồ sơ › Cài đặt): sân khấu xem khung đang đeo + bộ sưu tập ô nhỏ
const NO_FRAME_COLOR = '#9d988e';
function renderFrameStage(key) {
  const stage = $('frameStage'), f = frameInfo(key), me = Profile.me();
  stage.style.setProperty('--fc', f ? f[2] : NO_FRAME_COLOR);
  setAvatar($('frameStageAvatar'), { name: me.name, photo: me.photo, frame: key }, 'w');
  $('frameStageTag').textContent = f ? 'Đang đeo' : 'Chưa đeo khung';
  $('frameStageName').textContent = f ? f[1] : 'Avatar nguyên bản';
  $('frameStageDesc').textContent = f ? f[3] : 'Chọn một khung bên dưới để đeo';
  // Chạy lại hiệu ứng khi đổi khung
  stage.classList.remove('pop');
  void stage.offsetWidth;
  stage.classList.add('pop');
}
function renderFrameChoices() {
  const box = $('frameChoices'), me = Profile.me(), mine = me.frames || [];
  $('frameBox').hidden = !mine.length;
  box.innerHTML = '';
  if (!mine.length) return;
  $('frameCount').textContent = `Có ${mine.length} khung`;
  renderFrameStage(me.frame || '');
  for (const key of ['', ...mine]) {
    const f = frameInfo(key);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'frame-tile' + ((me.frame || '') === key ? ' on' : '');
    b.style.setProperty('--fc', f ? f[2] : NO_FRAME_COLOR);
    b.setAttribute('aria-pressed', (me.frame || '') === key ? 'true' : 'false');
    b.innerHTML = '<span class="avatar"></span><b></b>';
    setAvatar(b.querySelector('.avatar'), { name: me.name, photo: me.photo, frame: key }, 'w');
    b.querySelector('b').textContent = f ? f[1] : 'Không dùng';
    b.addEventListener('click', async () => {
      const before = Profile.me().frame || '';
      if (before === key || box.dataset.saving) return;
      // Đổi ngay trên màn hình cho mượt, lưu ở nền; lỗi thì trả lại như cũ
      const mark = k => {
        for (const x of box.children) { const on = x === b ? k === key : x.dataset.k === k; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }
        renderFrameStage(k);
      };
      mark(key);
      box.dataset.saving = '1';
      try {
        await Profile.setMyFrame(key);
        refreshShownFrames();
        renderHeader();
        renderProfileAvatar();
      } catch (err) {
        for (const x of box.children) x.classList.toggle('on', x.dataset.k === before);
        renderFrameStage(before);
        toast(frameError(err));
      }
      delete box.dataset.saving;
    });
    b.dataset.k = key;
    box.appendChild(b);
  }
}
// Tải lại khung của mọi người; báo khi vừa được chủ web cấp khung mới
async function refreshFrames() {
  Profile.refreshAdmin(); // người vừa được cấp / thu hồi quyền thấy tab Admin đổi theo
  try {
    if (Profile.uid() && !Profile.isGuest()) await Profile.loadMyFrames(); else await Profile.loadFrames();
  } catch { return; }
  refreshShownFrames();
  const me = Profile.me(), id = Profile.uid();
  if (!id || Profile.isOwner() || !me.frames) return;
  const key = 'rg-frames-seen:' + id;
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(key)) || []; } catch {}
  const fresh = me.frames.filter(k => !seen.includes(k));
  try { localStorage.setItem(key, JSON.stringify(me.frames)); } catch {}
  if (fresh.length) toast(`Chủ web vừa cấp cho bạn khung avatar ${frameInfo(fresh[0])[1]}! Vào Hồ sơ › Cài đặt để đeo.`);
}
setInterval(() => { if (entered && !document.hidden) refreshFrames(); }, 5 * 60000);

async function setPlayerTitle(p, sel) {
  const title = sel.value || '';
  const msg = $('adminMsg');
  sel.disabled = true;
  msg.className = 'admin-msg';
  msg.textContent = '';
  try {
    await Profile.setTitle(p.uid, title);
    p.title = title;
    msg.textContent = title
      ? `Đã cấp danh hiệu ${title} cho ${p.name}.`
      : `Đã gỡ danh hiệu của ${p.name}.`;
    if (p.me) renderHeader();
    renderAdminList();
  } catch (err) {
    msg.className = 'admin-msg err';
    msg.textContent = err.message === 'DENIED' ? 'Máy chủ từ chối: chỉ chủ web và admin mới cấp được danh hiệu. Hãy dán luật Firebase mới (mục "titles") rồi Publish.'
      : err.message === 'NETWORK' ? AUTH_ERRORS.NETWORK
      : 'Có lỗi, thử lại. Hãy Publish luật Firebase mới (mục titles).';
    sel.value = p.title || '';
  }
  sel.disabled = false;
}

async function toggleMute(p, btn, reason = '', durationMs = 0) {
  const on = !p.muted;
  if (!on && !confirm(`Bỏ mute chat cho ${p.name}?`)) return;
  const msg = $('adminMsg');
  btn.disabled = true;
  msg.className = 'admin-msg';
  msg.textContent = '';
  try {
    await Profile.setMute(p.uid, on, reason || undefined, durationMs || undefined);
    p.muted = on;
    p.muteInfo = on ? { by: Profile.me().name, at: Date.now(), reason: reason || '', ...(durationMs ? { until: Date.now() + durationMs } : {}) } : null;
    muteFormFor = null;
    msg.textContent = on ? `Đã mute chat của ${p.name}. Họ không gửi được tin nhắn trong ván online.` : `Đã bỏ mute chat cho ${p.name}.`;
  } catch (err) {
    msg.className = 'admin-msg err';
    msg.textContent = err.message === 'DENIED' ? 'Chỉ admin / chủ web mới mute được. Hãy dán luật Firebase mới (có mục "mutes") rồi Publish.'
      : err.message === 'NETWORK' ? AUTH_ERRORS.NETWORK
      : 'Có lỗi xảy ra, thử lại sau.';
  }
  renderAdminList();
}

async function toggleAdmin(p, btn) {
  const on = !p.admin;
  if (!confirm(on ? `Cấp quyền admin cho ${p.name}?` : `Thu hồi quyền admin của ${p.name}?`)) return;
  const msg = $('adminMsg');
  btn.disabled = true;
  msg.className = 'admin-msg';
  msg.textContent = '';
  try {
    await Profile.setAdmin(p.uid, on);
    p.admin = on;
    msg.textContent = on ? `Đã cấp quyền admin cho ${p.name}.` : `Đã thu hồi quyền admin của ${p.name}.`;
  } catch (err) {
    msg.className = 'admin-msg err';
    msg.textContent = err.message === 'DENIED' ? 'Máy chủ từ chối: hãy dán luật Firebase mới (có mục "admins") và bấm Publish.'
      : err.message === 'NETWORK' ? AUTH_ERRORS.NETWORK
      : 'Có lỗi xảy ra, thử lại sau.';
  }
  renderAdminList();
}

// ---------------- Contest ----------------
// Chỉ admin tạo / xóa được contest (giao diện ẩn với người khác, luật Firebase chặn ở máy chủ).
// Người chơi đăng ký trước giờ bắt đầu; đến giờ web tự ghép cặp (xem "Contest: tự ghép cặp" bên dưới).

let contestView = null;        // contest đang xem chi tiết
let contestScores = null;      // bảng điểm của contest đang xem (null = chưa tải được)
let contestPhase = '';         // pha đang hiển thị, để biết khi nào cần vẽ lại
let contestTimer = null;

const CONTEST_ERRORS = {
  NAME: 'Tên contest cần 3–60 ký tự.',
  TIME: 'Thời gian không hợp lệ (contest dài tối đa 7 ngày).',
  PAST: 'Giờ bắt đầu phải ở tương lai để mọi người kịp đăng ký.',
  DENIED: 'Máy chủ từ chối: chỉ admin mới tạo / xóa được contest. Nếu bạn là admin, hãy dán lại firebase-rules.json mới rồi bấm Publish (xem README).',
  ENDED: 'Contest đã kết thúc.',
  CLOSED: 'Contest đã bắt đầu nên đã đóng đăng ký.',
  STARTED: 'Contest đã bắt đầu nên không đổi được giờ.',
  GONE: 'Contest này không còn tồn tại.',
  ELO: 'Giới hạn Elo không hợp lệ (0–3500, Elo tối thiểu phải nhỏ hơn tối đa).',
  PLAYERS: 'Số người tối đa phải từ 2 đến 1000 (để trống nếu không giới hạn).',
  ROUNDS: 'Hệ Thuỵ Sĩ cần từ 2 đến 15 vòng.',
  ROUNDLEN: 'Mỗi vòng quá ngắn so với thời gian mỗi ván. Hãy giảm số vòng, tăng thời lượng hoặc chọn thời gian ván ngắn hơn.',
  ELORANGE: 'Elo của bạn nằm ngoài giới hạn của contest này.',
  FULL: 'Contest đã đủ số người tối đa.',
  NETWORK: AUTH_ERRORS.NETWORK,
};

// Nhãn contest (OFFICIAL / CẤP PHƯỜNG / CẤP THÀNH PHỐ) và tóm tắt luật thi đấu
function contestLabelEl(c) {
  const el = document.createElement('span');
  if (!c.label) return el;
  el.className = 'c-label ' + c.label;
  el.textContent = Contest.LABELS[c.label];
  el.title = c.label === 'official' ? 'Contest chính thức của Royal Gambit' : c.label === 'ward' ? 'Giải cờ vua cấp phường' : 'Giải cờ vua cấp thành phố';
  return el;
}
function contestFormatText(c) {
  return c.format === 'swiss' ? `Hệ Thuỵ Sĩ ${c.rounds} vòng` : 'Đấu trường' + (c.streak ? ' · thưởng chuỗi thắng' : '');
}
function contestRules(c) {
  const out = [
    ['i-clock', Contest.TC_TEXT[c.tc] + ' mỗi ván'],
    [c.format === 'swiss' ? 'i-route' : 'i-bolt', contestFormatText(c)],
  ];
  if (c.minElo || c.maxElo) out.push(['i-gauge', c.minElo && c.maxElo ? `Elo ${c.minElo}–${c.maxElo}` : c.minElo ? `Elo từ ${c.minElo}` : `Elo tới ${c.maxElo}`]);
  if (c.maxPlayers) out.push(['i-users', `Tối đa ${c.maxPlayers} người`]);
  return out;
}
const contestError = err => CONTEST_ERRORS[err.message] || 'Có lỗi xảy ra, thử lại sau.';
const PHASE_TEXT = { live: 'Đang diễn ra', upcoming: 'Mở đăng ký', ended: 'Đã kết thúc' };

const p2 = n => String(n).padStart(2, '0');
function fmtDate(t) {
  const d = new Date(t);
  return `${p2(d.getHours())}:${p2(d.getMinutes())} ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
}
function fmtDuration(ms) {
  const m = Math.round(ms / 60000);
  if (m % 1440 === 0) return `${m / 1440} ngày`;
  if (m >= 120 && m % 60 === 0) return `${m / 60} giờ`;
  return `${m} phút`;
}
function fmtSpan(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  if (d) return `${d} ngày ${h} giờ`;
  return h ? `${h}:${p2(m)}:${p2(s % 60)}` : `${p2(m)}:${p2(s % 60)}`;
}
function localInputValue(t) { // giá trị cho <input type="datetime-local"> theo giờ máy
  const d = new Date(t);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

function setContestMsg(el, text, err) {
  el.className = 'admin-msg' + (err ? ' err' : '');
  el.textContent = text || '';
}

async function openContests() {
  openModal('contestModal');
  showContestList();
  $('contestNote').textContent = Profile.remote
    ? 'Đăng ký trước · đến giờ web tự ghép cặp · Đấu trường hoặc Hệ Thuỵ Sĩ · Top 3 nhận huy chương'
    : 'Chế độ cục bộ: contest chỉ có trên trình duyệt này (bật bản toàn thế giới: xem README)';
  $('contestAdminBox').hidden = !Profile.isAdmin();
  $('contestPlain').textContent = Profile.isAdmin() ? '' : 'Chỉ admin mới tạo được contest.';
  Profile.refreshAdmin().then(() => {
    $('contestAdminBox').hidden = !Profile.isAdmin();
    $('contestPlain').textContent = Profile.isAdmin() ? '' : 'Chỉ admin mới tạo được contest.';
  });
  startContestClock();
  await loadContests();
}

function showContestList() {
  contestView = null;
  $('contestListView').hidden = false;
  $('contestDetailView').hidden = true;
}

async function loadContests() {
  const box = $('contestList');
  box.innerHTML = '<p class="empty">Đang tải…</p>';
  try {
    const rows = await Contest.list();
    for (const c of rows) contestById.set(c.id, c);
    const [regs, champs, stats, mineAll] = await Promise.all([
      Promise.all(rows.map(c => Contest.phase(c) === 'ended' ? false : Contest.registered(c).catch(() => false))),
      Contest.winners().catch(() => ({})),
      Contest.stats().catch(() => ({})),
      Contest.history(Profile.uid()).catch(() => []),
    ]);
    const mine = new Set(rows.filter((c, i) => regs[i]).map(c => c.id));
    for (const h of mineAll) mine.add(h.id);
    contestListCache = { rows, mine, champs, stats };
    renderContestList(rows, mine, champs, stats);
  } catch (err) {
    box.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'empty error';
    p.textContent = err.message === 'NETWORK'
      ? 'Không có mạng nên chưa tải được contest. Kiểm tra kết nối rồi thử lại.'
      : `Không tải được danh sách contest (mã lỗi: ${err.message}). Hãy thử lại sau.`;
    box.appendChild(p);
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'ghost tiny contest-retry';
    retry.textContent = 'Thử lại';
    retry.addEventListener('click', loadContests);
    box.appendChild(retry);
  }
}

let contestTab = 'all';
let contestListCache = null;

function contestCountdown(c, now = Date.now()) {
  const ph = Contest.phase(c, now);
  return ph === 'live' ? `Còn ${fmtSpan(c.end - now)}` : ph === 'upcoming' ? `Bắt đầu sau ${fmtSpan(c.start - now)}` : fmtDate(c.end);
}

function renderContestList(rows, mine, champs = {}, stats = {}) {
  const box = $('contestList');
  const tabs = [
    ['all', 'Tất cả', () => true], ['live', 'Đang diễn ra', c => Contest.phase(c) === 'live'], ['upcoming', 'Sắp diễn ra', c => Contest.phase(c) === 'upcoming'],
    ['ended', 'Đã kết thúc', c => Contest.phase(c) === 'ended'], ['mine', 'Của tôi', c => mine.has(c.id)],
  ];
  const tabBox = $('contestTabs');
  tabBox.innerHTML = tabs.map(([k, t, f]) => `<button type="button" class="lib-filter${contestTab === k ? ' on' : ''}" data-t="${k}">${t}<span>${rows.filter(f).length}</span></button>`).join('');
  tabBox.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { contestTab = b.dataset.t; renderContestList(rows, mine, champs, stats); }));
  const keep = tabs.find(t => t[0] === contestTab)[2];
  box.innerHTML = '';
  const groups = [
    ['live', rows.filter(c => Contest.phase(c) === 'live').sort((a, b) => a.end - b.end)],
    ['upcoming', rows.filter(c => Contest.phase(c) === 'upcoming').sort((a, b) => a.start - b.start)],
    ['ended', rows.filter(c => Contest.phase(c) === 'ended').sort((a, b) => b.end - a.end).slice(0, 30)],
  ];
  let shown = 0;
  for (const [ph, all] of groups) {
    const items = all.filter(keep);
    if (!items.length) continue;
    shown += items.length;
    const h = document.createElement('div');
    h.className = 'contest-group ' + ph;
    h.textContent = ph === 'upcoming' ? 'Sắp diễn ra' : PHASE_TEXT[ph];
    box.appendChild(h);
    for (const c of items) {
      const st = stats[c.id] || { players: 0, games: 0 };
      const champ = (champs[c.id] || []).find(r => r.place === 1);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'contest-item ' + ph + (mine.has(c.id) ? ' joined' : '');
      btn.innerHTML = `<span class="ci-icon"><svg class="ic"><use href="#${ph === 'live' ? 'i-bolt' : ph === 'upcoming' ? 'i-calendar' : 'i-trophy'}"/></svg></span>
        <span class="ci-main"><b></b><small></small><span class="ci-extra"></span></span>
        <span class="ci-side"><span class="ci-count" data-id="${c.id}"></span><span class="ci-people"><svg class="ic"><use href="#i-users"/></svg>${st.players}</span></span>
        ${ph === 'live' ? `<span class="ci-prog"><i style="width:${Math.min(100, 100 * (Date.now() - c.start) / (c.end - c.start))}%"></i></span>` : ''}`;
      btn.querySelector('b').textContent = c.name;
      if (c.label) btn.querySelector('b').prepend(contestLabelEl(c));
      btn.querySelector('small').textContent = `${fmtDate(c.start)} · ${fmtDuration(c.end - c.start)} · ${Contest.TC_TEXT[c.tc]} · ${contestFormatText(c)}` + (c.byName ? ` · tạo bởi ${c.byName}` : '');
      const extra = btn.querySelector('.ci-extra');
      if (champ) { extra.appendChild(medalEl(1)); extra.append(`Vô địch: ${champ.name} · ${champ.pts} điểm`); }
      else if (mine.has(c.id)) extra.textContent = ph === 'ended' ? 'Bạn đã tham gia' : 'Bạn đã đăng ký ✓';
      else if (ph !== 'ended' && st.games) extra.textContent = `${st.games} ván đã đấu`;
      btn.querySelector('.ci-count').textContent = contestCountdown(c);
      btn.addEventListener('click', () => openContestDetail(c.id));
      if (Profile.isAdmin()) {
        const del = document.createElement('span');
        del.className = 'ci-del';
        del.setAttribute('role', 'button');
        del.tabIndex = 0;
        del.title = 'Xoá contest';
        del.innerHTML = '<svg class="ic"><use href="#i-trash"/></svg>';
        const go = e => { e.stopPropagation(); e.preventDefault(); contestDelete(null, c); };
        del.addEventListener('click', go);
        del.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
        btn.querySelector('.ci-side').appendChild(del);
      }
      box.appendChild(btn);
    }
  }
  if (!rows.length) box.innerHTML = '<p class="empty">Chưa có contest nào.' + (Profile.isAdmin() ? ' Hãy bấm "Tạo contest" ở trên.' : '') + '</p>';
  else if (!shown) box.innerHTML = '<p class="empty">Không có contest nào ở mục này.</p>';
}

// Link chia sẻ thẳng tới một contest
const contestLink = c => location.href.split(/[?#]/)[0] + '#contest/' + c.id;

// File lịch (.ics) để thêm contest vào Google Calendar / Lịch điện thoại
function downloadIcs(c) {
  const t = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = x => String(x || '').replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Royal Gambit//Contest//VI', 'BEGIN:VEVENT',
    `UID:${c.id}@royal-gambit`, `DTSTAMP:${t(Date.now())}`, `DTSTART:${t(c.start)}`, `DTEND:${t(c.end)}`,
    `SUMMARY:${esc('Royal Gambit · ' + c.name)}`, `DESCRIPTION:${esc((c.desc ? c.desc + '\n' : '') + I18N.t('Mở web trước giờ bắt đầu để được ghép cặp:') + ' ' + contestLink(c))}`,
    `URL:${contestLink(c)}`, 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', `DESCRIPTION:${esc(c.name)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = `contest-${c.id}.ics`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// Mở contest từ link #contest/<id>
function routeContest() {
  const m = /^#contest\/([a-z0-9]+)$/.exec(location.hash);
  if (!m || !entered) return;
  history.replaceState(null, '', location.pathname + location.search);
  openContestById(m[1]);
}
window.addEventListener('hashchange', routeContest);

// ----- Chi tiết một contest -----

async function openContestDetail(id) {
  const c = contestById.get(id);
  if (!c) return;
  contestView = c;
  contestScores = null;
  $('contestListView').hidden = true;
  $('contestDetailView').hidden = false;
  setContestMsg($('contestMsg'), '');
  $('cdName').textContent = c.name;
  $('cdDesc').textContent = c.desc;
  $('cdTime').textContent = `${fmtDate(c.start)} → ${fmtDate(c.end)} · ${fmtDuration(c.end - c.start)}`;
  $('cdEdit').hidden = !Profile.isAdmin();
  $('cdClone').hidden = !Profile.isAdmin();
  $('cdDelete').hidden = !Profile.isAdmin();
  $('cdLabel').innerHTML = '';
  if (c.label) $('cdLabel').appendChild(contestLabelEl(c));
  $('cdRules').innerHTML = contestRules(c).map(([ic, t]) => `<span><svg class="ic"><use href="#${ic}"/></svg>${escapeHtml(t)}</span>`).join('');
  $('cdFoot').textContent = (c.format === 'swiss'
    ? `Hệ Thuỵ Sĩ: ${c.rounds} vòng, mỗi vòng ${fmtDuration(Contest.roundLen(c))}; mỗi vòng ghép người cùng điểm, không gặp lại đối thủ cũ · Thắng +2 · Hòa +1 · Thua 0 · Miễn đấu / đối thủ vắng mặt +2 · Bằng điểm xét hệ số Buchholz (BH)`
    : 'Thắng +2 · Hòa +1 · Thua 0' + (c.streak ? ' · Chuỗi thắng: từ ván thắng thứ 3 liên tiếp mỗi ván thắng +4' : ''))
    + ' · Chỉ ván từ 4 nước trở lên, bắt đầu trong giờ contest mới được tính · Kết thúc: hạng 1, 2, 3 nhận huy chương Vàng, Bạc, Đồng';
  $('cdPairs').hidden = true;
  $('cdCal').hidden = Contest.phase(c) === 'ended';
  $('cdStats').innerHTML = '';
  $('cdMine').hidden = true;
  contestPhase = '';
  updateContestClock();
  $('contestBoard').innerHTML = '<p class="empty">Đang tải…</p>';
  await loadContestScores();
}

async function loadContestScores() {
  const c = contestView;
  if (!c) return;
  let rows = null;
  try {
    const [list, photos] = await Promise.all([Contest.scores(c.id), Profile.photos().catch(() => ({}))]);
    rows = list.map(p => ({ ...p, photo: p.me && Profile.me().photo ? Profile.me().photo : (photos[p.uid] || '') }));
  } catch {}
  if (contestView !== c) return; // người dùng đã chuyển sang màn khác
  contestScores = rows;
  renderContestBoard();
  renderContestActions();
  renderContestPairs(c);
}

// Hệ Thuỵ Sĩ: bảng ghép của vòng đang diễn ra (hoặc vòng cuối khi đã kết thúc)
async function renderContestPairs(c) {
  const box = $('cdPairs');
  if (c.format !== 'swiss' || Contest.phase(c) === 'upcoming') { box.hidden = true; return; }
  const k = Contest.phase(c) === 'live' ? Contest.roundOf(c) : c.rounds - 1;
  let rd = null;
  try { rd = await Contest.swissRound(c, k, false); } catch {}
  if (contestView !== c) return;
  const names = Object.fromEntries((contestScores || []).map(r => [r.uid, r.name]));
  const me = Profile.uid();
  const RES = { w: '1', d: '½', l: '0', f: '+', b: '+' };
  box.hidden = false;
  box.innerHTML = `<h4>Vòng ${k + 1}/${c.rounds}${Contest.phase(c) === 'live' ? ` · còn ${fmtSpan(Contest.roundStart(c, k + 1) - Date.now())}` : ''}</h4>`;
  if (!rd) { box.insertAdjacentHTML('beforeend', '<p class="muted">Chưa ghép cặp: bảng ghép được tạo khi người chơi đầu tiên vào vòng.</p>'); return; }
  for (const [a, b] of rd.pairs) {
    const el = document.createElement('div');
    el.className = 'cd-pair' + (a === me || b === me ? ' me' : '');
    const ra = RES[rd.res[a]] || '', rb = RES[rd.res[b]] || '';
    el.innerHTML = '<span></span><span class="vs"></span><span></span>';
    el.children[0].textContent = names[a] || '?';
    el.children[2].textContent = names[b] || '?';
    el.children[1].innerHTML = ra || rb ? `<span class="r">${escapeHtml(ra || '·')}</span>–<span class="r">${escapeHtml(rb || '·')}</span>` : 'VS';
    box.appendChild(el);
  }
  if (rd.bye) box.insertAdjacentHTML('beforeend', `<p class="muted">Miễn đấu vòng này (+2): ${escapeHtml(names[rd.bye] || '?')}</p>`);
}

function renderContestStats() {
  const c = contestView, rows = contestScores || [];
  const games = Math.round(rows.reduce((a, r) => a + r.games, 0) / 2);
  const leader = rows[0] && rows[0].games ? rows[0] : null;
  $('cdStats').innerHTML = [
    ['i-users', rows.length, 'người tham gia'], ['i-swords', games, 'ván đã đấu'],
    ['i-clock', fmtDuration(c.end - c.start), 'thời lượng'], ['i-crown', leader ? escapeHtml(leader.name) : '–', Contest.isFinal(c) ? 'vô địch' : 'đang dẫn đầu'],
  ].map(([ic, v, k]) => `<div class="cd-stat"><svg class="ic"><use href="#${ic}"/></svg><b>${v}</b><span>${k}</span></div>`).join('');
  const me = rows.find(r => r.me);
  const box = $('cdMine');
  box.hidden = !me || Contest.phase(c) === 'upcoming';
  if (me && !box.hidden) {
    box.innerHTML = `<span class="cd-mine-place">${me.medal ? '' : '#' + me.place}</span>
      <span class="cd-mine-main"><b>Thành tích của bạn</b><small>Hạng ${me.place}/${rows.length} · ${me.games} ván</small></span>
      <span class="cd-mine-pts"><b>${me.pts}</b><small>điểm</small></span>
      <span class="wdl"><i class="w">${me.wins}</i> / ${me.draws} / <i class="l">${me.losses}</i></span>`;
    if (me.medal) box.querySelector('.cd-mine-place').appendChild(medalEl(me.medal));
  }
}

function renderContestBoard() {
  const box = $('contestBoard');
  box.innerHTML = '';
  if (contestScores === null) { box.innerHTML = '<p class="empty">Không tải được bảng điểm. Kiểm tra mạng và luật Firebase.</p>'; return; }
  if (!contestScores.length) {
    box.innerHTML = `<p class="empty">${Contest.phase(contestView) === 'upcoming' ? 'Chưa có ai đăng ký. Hãy là người đầu tiên!' : 'Không có ai đăng ký contest này.'}</p>`;
    return;
  }
  const final = Contest.isFinal(contestView);
  renderContestPodium(final);
  renderContestStats();
  for (const p of contestScores) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'contest-row clickable' + (p.me ? ' me' : '');
    row.title = `Xem hồ sơ ${p.name}`;
    row.addEventListener('click', () => openProfile(p.uid));
    row.innerHTML = `<span class="rank-no"></span>
      <span class="rank-name"><span class="avatar sm"></span><span class="nm"></span></span>
      <span class="pts">${p.pts}</span>
      <span>${p.games}</span>
      <span class="wdl"><i class="w">${p.wins}</i> / ${p.draws} / <i class="l">${p.losses}</i></span>`;
    const no = row.querySelector('.rank-no');
    if (p.medal) no.appendChild(medalEl(p.medal)); else no.textContent = p.place;
    row.querySelector('.nm').innerHTML = nameHtml(p.name, p.title) + (p.me ? ' <span class="muted">(bạn)</span>' : '')
      + (contestView.format === 'swiss' && p.games ? ` <span class="bh" title="Hệ số Buchholz: tổng điểm các đối thủ đã gặp">BH ${p.bh || 0}</span>` : '')
      + (contestView.streak && p.streak >= 2 && Contest.phase(contestView) === 'live' ? ` <span class="fire" title="Đang thắng ${p.streak} ván liên tiếp – ván thắng tiếp theo được +4">🔥${p.streak}</span>` : '');
    setAvatar(row.querySelector('.avatar'), { name: p.name, photo: p.photo, me: !!p.me, uid: p.uid }, 'w');
    box.appendChild(row);
  }
  if (final) {
    const me = contestScores.find(r => r.me);
    if (me) {
      const note = document.createElement('p');
      note.className = 'empty';
      note.textContent = me.medal ? `Chúc mừng! Bạn giành huy chương ${MEDAL_NAME[me.medal]} (hạng ${me.place}) – huy chương đã được thêm vào trang Hồ sơ.`
        : `Bạn xếp hạng ${me.place}/${contestScores.length}.`;
      box.prepend(note);
    }
  }
}

// Bục trao giải cho contest đã chốt kết quả: hạng 2 · hạng 1 · hạng 3
function renderContestPodium(final) {
  const stage = $('contestPodium');
  const top = final && contestScores ? contestScores.filter(r => r.medal).slice(0, 3) : [];
  stage.hidden = !top.length;
  stage.innerHTML = '';
  if (!top.length) return; // chưa có ai đạt huy chương (contest chưa kết thúc / chưa ai đánh ván nào)
  const order = top.length === 1 ? [0] : top.length === 2 ? [1, 0] : [1, 0, 2];
  for (const i of order) {
    const r = top[i];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'podium-step ' + MEDAL_CLS[r.medal] + (r.me ? ' me' : '');
    b.title = `Xem hồ sơ ${r.name}`;
    b.innerHTML = '<span class="avatar"></span><b class="ps-name"></b><small></small><span class="ps-block"></span>';
    setAvatar(b.querySelector('.avatar'), { name: r.name, photo: r.photo, me: true, uid: r.uid }, 'w');
    b.querySelector('.ps-name').textContent = r.name;
    b.querySelector('small').textContent = `${r.pts} điểm · ${r.wins} thắng`;
    b.querySelector('.ps-block').appendChild(medalEl(r.medal));
    b.addEventListener('click', () => openProfile(r.uid));
    stage.appendChild(b);
  }
}

function renderContestActions() {
  const c = contestView;
  const box = $('contestActions');
  box.innerHTML = '';
  if (!c) return;
  const ph = Contest.phase(c);
  const joined = !!(contestScores && contestScores.some(r => r.me));
  const add = (text, cls, fn, disabled) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = text;
    b.disabled = !!disabled;
    b.addEventListener('click', () => fn(b));
    box.appendChild(b);
    return b;
  };
  const note = text => box.insertAdjacentHTML('beforeend', `<p class="muted center">${text}</p>`);
  if (Profile.isGuest()) { // khách: xem được contest nhưng không tham gia
    if (ph !== 'ended') add('Đăng nhập để tham gia contest', 'primary big', leaveGuest);
    note('Chế độ khách không tham gia contest được.');
    return;
  }
  if (ph === 'upcoming') {
    if (joined) {
      add('Đã đăng ký ✓', 'big', () => {}, true);
      add('Hủy đăng ký', 'ghost', contestUnregister);
      note('Đến giờ bắt đầu, web sẽ tự ghép cặp bạn với những người đã đăng ký. Chỉ cần mở web lúc đó.');
    } else {
      const elo = Profile.me().elo;
      const off = (c.minElo && elo < c.minElo) || (c.maxElo && elo > c.maxElo);
      const full = c.maxPlayers && contestScores && contestScores.length >= c.maxPlayers;
      add(off ? 'Elo của bạn ngoài giới hạn' : full ? 'Đã đủ người' : 'Đăng ký tham gia', off || full ? 'big' : 'primary big', contestRegister, off || full);
      note('Đăng ký đóng khi contest bắt đầu.' + (c.maxPlayers ? ` Còn ${Math.max(0, c.maxPlayers - (contestScores || []).length)}/${c.maxPlayers} chỗ.` : '')
        + (off ? ` Contest dành cho Elo ${c.minElo || 0}–${c.maxElo || '∞'} (Elo của bạn: ${elo}).` : ''));
    }
  } else if (ph === 'live') {
    if (joined) {
      const busy = Auto.running === c.id && !Auto.paused.has(c.id) && mode === 'online' && !Online.idle();
      if (busy) add(Online.searching() ? 'Đang tự ghép cặp…' : 'Đang thi đấu', 'big', () => {}, true);
      else add(Auto.paused.has(c.id) ? 'Tiếp tục thi đấu' : 'Vào thi đấu ngay', 'primary big', contestPlay);
      note(c.format === 'swiss' ? 'Mỗi vòng web tự đưa bạn vào phòng với đúng đối thủ được ghép. Đối thủ không vào trong vài phút thì bạn được xử thắng.'
        : 'Web tự ghép cặp bạn với người đã đăng ký đang mở web; xong ván sẽ tự tìm ván tiếp.');
    } else {
      add('Đăng ký đã đóng', 'big', () => {}, true);
      note('Contest đã bắt đầu, chỉ người đăng ký trước mới được thi đấu.');
    }
  }
}

// Đồng hồ: đếm ngược tới giờ bắt đầu / kết thúc, tự làm mới bảng điểm, tự đổi nút khi đổi pha
function updateContestClock() {
  const c = contestView;
  if (!c) return;
  const ph = Contest.phase(c), now = Date.now();
  $('cdClock').textContent = ph === 'live' ? `Còn ${fmtSpan(c.end - now)}`
    : ph === 'upcoming' ? `Bắt đầu sau ${fmtSpan(c.start - now)}`
    : Contest.isFinal(c) ? 'Đã kết thúc · kết quả chung cuộc' : 'Đã kết thúc · đang chờ các ván cuối';
  $('cdProg').style.width = (ph === 'upcoming' ? 0 : ph === 'live' ? Math.min(100, 100 * (now - c.start) / (c.end - c.start)) : 100) + '%';
  $('cdHero').className = 'cd-hero ' + ph;
  $('cdPhase').textContent = ph === 'upcoming' ? 'Mở đăng ký' : PHASE_TEXT[ph];
  const key = ph + Contest.isFinal(c);
  if (key !== contestPhase) {
    contestPhase = key;
    renderContestActions();
    if (contestScores) renderContestBoard();
  }
}

function startContestClock() {
  clearInterval(contestTimer);
  let n = 0;
  contestTimer = setInterval(() => {
    if ($('contestModal').hidden) { clearInterval(contestTimer); return; }
    if (!contestView) {
      for (const el of document.querySelectorAll('#contestList .ci-count')) { const c = contestById.get(el.dataset.id); if (c) el.textContent = contestCountdown(c); }
      return;
    }
    updateContestClock();
    if (++n % 15 === 0 && Contest.phase(contestView) !== 'upcoming') loadContestScores();
  }, 1000);
}

async function contestRegister(btn) {
  if (Profile.isGuest()) return guestBlocked('tham gia contest');
  const c = contestView;
  btn.disabled = true;
  setContestMsg($('contestMsg'), '');
  try {
    await Contest.join(c);
    setContestMsg($('contestMsg'), `Đã đăng ký! Contest bắt đầu lúc ${fmtDate(c.start)}, web sẽ tự ghép cặp cho bạn.`
      + (Profile.prefs().notify ? '' : ' Muốn được nhắc giờ? Bật "Thông báo" trong Hồ sơ › Cài đặt.'));
    if (!Auto.mine.some(x => x.id === c.id)) Auto.mine.push(c);
    await loadContestScores();
  } catch (err) {
    setContestMsg($('contestMsg'), contestError(err), true);
    btn.disabled = false;
  }
}

async function contestUnregister(btn) {
  const c = contestView;
  if (!confirm(`Hủy đăng ký contest "${c.name}"?`)) return;
  btn.disabled = true;
  try {
    await Contest.unjoin(c);
    Auto.mine = Auto.mine.filter(x => x.id !== c.id);
    setContestMsg($('contestMsg'), 'Đã hủy đăng ký.');
    await loadContestScores();
  } catch (err) {
    setContestMsg($('contestMsg'), contestError(err), true);
    btn.disabled = false;
  }
}

// Vào thi đấu ngay (hoặc tiếp tục sau khi đã tạm dừng tự ghép)
function contestPlay() {
  const c = contestView;
  if (mode === 'online' && !Online.idle() && Online.contest() !== c.id) {
    setContestMsg($('contestMsg'), 'Bạn đang trong phòng hoặc ván Online khác. Hãy rời phòng trước.', true);
    return;
  }
  if (!Auto.mine.some(x => x.id === c.id)) Auto.mine.push(c);
  Auto.paused.delete(c.id);
  Auto.retryAt = 0;
  $('contestModal').hidden = true;
  autoStart(c, true);
}

// Xoá contest (chỉ admin): từ trang chi tiết hoặc nút thùng rác trong danh sách
async function contestDelete(btn, c = contestView) {
  if (!c) return;
  const ph = Contest.phase(c);
  const warn = ph === 'live' ? '\n\nContest đang diễn ra: các ván đang đấu sẽ không được tính nữa.' : ph === 'ended' ? '\n\nHuy chương của contest này cũng sẽ bị xoá khỏi hồ sơ người chơi.' : '';
  if (!confirm(`Xoá contest "${c.name}" cùng toàn bộ bảng điểm? Không thể hoàn tác.${warn}`)) return;
  if (btn) btn.disabled = true;
  try {
    await Contest.remove(c.id);
    contestById.delete(c.id);
    Auto.mine = Auto.mine.filter(x => x.id !== c.id);
    showContestList();
    setContestMsg($('contestAdminMsg'), `Đã xoá contest "${c.name}".`);
    toast(`Đã xoá contest "${c.name}"`);
    if (location.hash === '#contest/' + c.id) history.replaceState(null, '', location.pathname + location.search);
    await loadContests();
  } catch (err) {
    const box = !$('contestDetailView').hidden ? $('contestMsg') : $('contestAdminMsg');
    setContestMsg(box, contestError(err), true);
    if (btn) btn.disabled = false;
  }
}

// ----- Tạo contest (chỉ admin) -----

$('cdDelete').addEventListener('click', e => contestDelete(e.currentTarget));
$('cdShare').addEventListener('click', () => contestView && copyText(contestLink(contestView), 'Đã sao chép link contest'));
$('cdCal').addEventListener('click', () => contestView && downloadIcs(contestView));
// Điền form: c = null (contest mới), mode 'edit' (sửa) hoặc 'clone' (nhân bản: giữ mọi tuỳ chọn, đổi giờ)
function fillContestForm(c, how) {
  const f = $('contestForm');
  if (how === 'edit') f.dataset.edit = c.id; else delete f.dataset.edit;
  $('cFormTitle').textContent = how === 'edit' ? 'Sửa contest' : how === 'clone' ? 'Nhân bản contest' : 'Tạo contest mới';
  $('cSubmit').querySelector('span').textContent = how === 'edit' ? 'Lưu thay đổi' : 'Tạo contest';
  $('cName').value = c ? (how === 'clone' ? (c.name + ' ' + I18N.t('(bản sao)')).slice(0, 60) : c.name) : '';
  $('cDesc').value = c ? c.desc || '' : '';
  const nextHour = () => { const t = new Date(Date.now() + 3600000); t.setMinutes(0, 0, 0); return t.getTime() + 3600000; };
  $('cStart').value = localInputValue(how === 'edit' ? c.start : nextHour()); // mặc định: đầu giờ kế tiếp, cho mọi người thời gian đăng ký
  $('cStart').min = localInputValue(Date.now() + 60000);
  // Thời lượng lẻ (contest cũ): thêm tạm một lựa chọn; bỏ lựa chọn tạm của lần mở trước
  for (const o of [...$('cDur').options]) if (o.dataset.custom) o.remove();
  const dur = c ? Math.round((c.end - c.start) / 60000) : 60;
  if (![...$('cDur').options].some(o => Number(o.value) === dur)) $('cDur').insertAdjacentHTML('beforeend', `<option value="${dur}" data-custom="1">${fmtDuration(dur * 60000)}</option>`);
  $('cDur').value = String(dur);
  $('cTc').value = c && Contest.TC_TEXT[c.tc] ? c.tc : '600+0';
  $('cLabel').value = c ? c.label || '' : '';
  $('cFormat').value = c && c.format === 'swiss' ? 'swiss' : 'arena';
  $('cRounds').value = c && c.rounds ? c.rounds : 5;
  $('cStreak').checked = !!(c && c.streak);
  $('cMinElo').value = c && c.minElo ? c.minElo : '';
  $('cMaxElo').value = c && c.maxElo ? c.maxElo : '';
  $('cMaxPlayers').value = c && c.maxPlayers ? c.maxPlayers : '';
  const started = how === 'edit' && Date.now() >= c.start;
  for (const id of ['cStart', 'cDur', 'cTc', 'cFormat', 'cRounds', 'cStreak', 'cMinElo', 'cMaxElo', 'cMaxPlayers']) $(id).disabled = started;
  for (const b of f.querySelectorAll('.cf-stepper button')) b.disabled = started;
  f.classList.toggle('locked', started);
  setContestMsg($('contestAdminMsg'), started ? 'Contest đã bắt đầu: chỉ sửa được tên, mô tả và nhãn.' : '');
  contestFormHint();
  f.hidden = false;
  $('contestNewBtn').hidden = true;
  f.scrollIntoView({ block: 'start', behavior: 'smooth' });
  $('cName').focus({ preventScroll: true });
}
function closeContestForm() {
  const f = $('contestForm');
  f.hidden = true;
  delete f.dataset.edit;
  $('contestNewBtn').hidden = false;
  setContestMsg($('contestAdminMsg'), '');
}

// Thẻ chọn (nhãn, thể thức, thời gian ván, thời lượng) điều khiển <select> ẩn: select vẫn là nơi giữ giá trị
function syncContestPicks() {
  const dur = document.querySelector('.cf-durs');
  const opts = [...$('cDur').options];
  if (dur.childElementCount !== opts.length) {
    dur.innerHTML = '';
    for (const o of opts) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cf-chip';
      b.dataset.v = o.value;
      b.textContent = o.textContent;
      dur.appendChild(b);
    }
  }
  for (const box of document.querySelectorAll('#contestForm .cf-pick')) {
    const sel = $(box.dataset.for);
    for (const b of box.querySelectorAll('button[data-v]')) {
      const on = b.dataset.v === sel.value;
      b.classList.toggle('on', on);
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', on);
      b.disabled = sel.disabled;
    }
  }
}
document.querySelector('#contestForm').addEventListener('click', e => {
  const b = e.target.closest('.cf-pick button[data-v]');
  if (b) {
    const sel = $(b.closest('.cf-pick').dataset.for);
    if (sel.disabled || sel.value === b.dataset.v) return;
    sel.value = b.dataset.v;
    sel.dispatchEvent(new Event('change'));
    return;
  }
  const st = e.target.closest('.cf-stepper button[data-step]');
  if (st && !$('cRounds').disabled) {
    const n = Math.floor(Number($('cRounds').value) || 5) + Number(st.dataset.step);
    $('cRounds').value = Math.max(2, Math.min(15, n));
    contestFormHint();
  }
});

// Kiểm tra form: trả về lỗi đầu tiên (chuỗi) hoặc ''
function contestFormProblem() {
  const span = Number($('cDur').value) * 60000, tc = $('cTc').value;
  const num = id => $(id).value.trim() === '' ? 0 : Number($(id).value);
  const lo = num('cMinElo'), hi = num('cMaxElo'), cap = num('cMaxPlayers');
  if ([lo, hi].some(v => !Number.isInteger(v) || v < 0 || v > 3500) || (lo && hi && lo >= hi)) return CONTEST_ERRORS.ELO;
  if (!Number.isInteger(cap) || (cap && (cap < 2 || cap > 1000))) return CONTEST_ERRORS.PLAYERS;
  if (!$('cStart').disabled) {
    const start = new Date($('cStart').value).getTime();
    if (!Number.isFinite(start)) return 'Chọn giờ bắt đầu.';
    if (start <= Date.now()) return CONTEST_ERRORS.PAST;
  }
  if ($('cFormat').value === 'swiss') {
    const rounds = Number($('cRounds').value);
    if (!Number.isInteger(rounds) || rounds < 2 || rounds > 15) return CONTEST_ERRORS.ROUNDS;
    const need = Contest.maxGameMs(tc) + 60000;
    if (span / rounds < need) return `Mỗi vòng chỉ ${fmtDuration(span / rounds)}, cần ít nhất ${fmtDuration(need)} cho một ván ${Contest.TC_TEXT[tc]}. Giảm số vòng hoặc tăng thời lượng.`;
  }
  return '';
}

function aboutSpan(ms) { // "2 giờ 15 phút", "3 ngày 4 giờ"
  const m = Math.max(1, Math.round(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `${d} ngày` + (h ? ` ${h} giờ` : '') : h ? `${h} giờ` + (m % 60 ? ` ${m % 60} phút` : '') : `${m} phút`;
}
// Khung xem trước: contest sẽ hiện ra sao trong danh sách
function renderContestPreview() {
  const start = new Date($('cStart').value).getTime();
  const span = Number($('cDur').value) * 60000;
  const c = {
    label: $('cLabel').value, tc: $('cTc').value, format: $('cFormat').value,
    rounds: Math.floor(Number($('cRounds').value) || 0), streak: $('cStreak').checked,
    minElo: Number($('cMinElo').value) || 0, maxElo: Number($('cMaxElo').value) || 0, maxPlayers: Number($('cMaxPlayers').value) || 0,
  };
  const box = $('cPreview');
  box.className = 'cf-preview' + (c.label ? ' lb-' + c.label : '');
  box.innerHTML = `<span class="cf-pv-tag"><svg class="ic"><use href="#i-eye"/></svg>Xem trước</span>
    <div class="cf-pv-top"><span class="cf-pv-label"></span><b class="cf-pv-name"></b></div>
    <p class="cf-pv-desc"></p>
    <div class="cf-pv-when"><svg class="ic"><use href="#i-calendar"/></svg><span></span></div>
    <div class="cf-pv-rules"></div>`;
  if (c.label) box.querySelector('.cf-pv-label').appendChild(contestLabelEl(c));
  else box.querySelector('.cf-pv-label').remove();
  const name = $('cName').value.trim();
  const nm = box.querySelector('.cf-pv-name');
  nm.textContent = name || 'Tên contest';
  nm.classList.toggle('blank', !name);
  const desc = $('cDesc').value.trim();
  box.querySelector('.cf-pv-desc').textContent = desc;
  box.querySelector('.cf-pv-desc').hidden = !desc;
  box.querySelector('.cf-pv-when span').textContent = Number.isFinite(start)
    ? `${fmtDate(start)} → ${fmtDate(start + span)} · ${fmtDuration(span)}` : 'Chưa chọn giờ bắt đầu';
  const rules = box.querySelector('.cf-pv-rules');
  for (const [ic, text] of contestRules(c)) {
    const s = document.createElement('span');
    s.innerHTML = `<svg class="ic"><use href="#${ic}"/></svg>`;
    s.append(text);
    rules.appendChild(s);
  }
}

// Đồng bộ thẻ chọn, xem trước, ẩn / hiện ô theo thể thức và giải thích cách tính điểm
function contestFormHint() {
  const swiss = $('cFormat').value === 'swiss';
  $('cRoundsBox').hidden = !swiss;
  $('cStreakBox').hidden = swiss;
  syncContestPicks();
  renderContestPreview();
  const start = new Date($('cStart').value).getTime();
  const left = start - Date.now();
  $('cWhen').textContent = Number.isFinite(start) && left > 0
    ? `Mở đăng ký ngay khi tạo · bắt đầu sau ${aboutSpan(left)}` : '';
  const hint = $('cHint');
  const problem = contestFormProblem();
  hint.classList.toggle('bad', !!problem);
  $('cSubmit').disabled = !!problem;
  const span = Number($('cDur').value) * 60000, tc = $('cTc').value;
  let text;
  if (problem) text = problem;
  else if (!swiss) text = `Đấu trường: trong ${fmtDuration(span)}, ai xong ván là được ghép ván mới ngay. ` + ($('cStreak').checked ? 'Thắng +2 (từ ván thắng thứ 3 liên tiếp: +4) · Hòa +1 · Thua 0.' : 'Thắng +2 · Hòa +1 · Thua 0.');
  else {
    const rounds = Math.floor(Number($('cRounds').value));
    text = `Hệ Thuỵ Sĩ: ${rounds} vòng, mỗi vòng ${fmtDuration(span / rounds)} (một ván ${Contest.TC_TEXT[tc]} dài tối đa ~${fmtDuration(Contest.maxGameMs(tc))}). Lẻ người thì một người được miễn đấu (+2).`;
  }
  hint.innerHTML = `<svg class="ic"><use href="#${problem ? 'i-flag' : 'i-bulb'}"/></svg>`;
  hint.append(text);
}
for (const id of ['cFormat', 'cRounds', 'cTc', 'cDur', 'cStreak', 'cLabel', 'cName', 'cDesc', 'cStart', 'cMinElo', 'cMaxElo', 'cMaxPlayers']) {
  $(id).addEventListener('input', contestFormHint);
  $(id).addEventListener('change', contestFormHint);
}

$('cdEdit').addEventListener('click', () => {
  const c = contestView;
  if (!c || !Profile.isAdmin()) return;
  showContestList();
  fillContestForm(c, 'edit');
  loadContests();
});
$('cdClone').addEventListener('click', () => {
  const c = contestView;
  if (!c || !Profile.isAdmin()) return;
  showContestList();
  fillContestForm(c, 'clone');
  setContestMsg($('contestAdminMsg'), 'Đã chép mọi tuỳ chọn của contest cũ. Chọn giờ bắt đầu mới rồi bấm Tạo contest.');
  loadContests();
});

$('contestNewBtn').addEventListener('click', () => {
  if (!Profile.isAdmin()) return;
  fillContestForm(null, 'new');
});
$('cCancel').addEventListener('click', closeContestForm);
$('cClose').addEventListener('click', closeContestForm);
$('contestForm').addEventListener('submit', async e => {
  e.preventDefault();
  const msg = $('contestAdminMsg');
  if (!Profile.isAdmin()) { setContestMsg(msg, CONTEST_ERRORS.DENIED, true); return; }
  const problem = contestFormProblem();
  if (problem) { contestFormHint(); return; }
  const start = new Date($('cStart').value).getTime();
  const end = start + Number($('cDur').value) * 60000;
  const opt = {
    tc: $('cTc').value, label: $('cLabel').value, format: $('cFormat').value, rounds: $('cRounds').value, streak: $('cStreak').checked,
    minElo: $('cMinElo').value, maxElo: $('cMaxElo').value, maxPlayers: $('cMaxPlayers').value,
  };
  $('cSubmit').disabled = true;
  const editId = $('contestForm').dataset.edit;
  try {
    if (editId) {
      const timeLocked = $('cStart').disabled;
      const row = await Contest.update(editId, { name: $('cName').value, desc: $('cDesc').value, opt, ...(timeLocked ? {} : { start, end }) });
      contestById.set(editId, { ...contestById.get(editId), ...row, id: editId });
      delete $('contestForm').dataset.edit;
    } else {
      await Contest.create({ name: $('cName').value, desc: $('cDesc').value, start, end, ...opt });
    }
    closeContestForm();
    $('contestForm').reset();
    setContestMsg(msg, editId ? 'Đã lưu thay đổi.' : 'Đã tạo contest! Người chơi có thể đăng ký tới giờ bắt đầu.');
    await loadContests();
  } catch (err) {
    setContestMsg(msg, contestError(err), true);
  }
  $('cSubmit').disabled = false;
});

$('contestBack').addEventListener('click', () => { showContestList(); loadContests(); });
$('contestRefresh').addEventListener('click', () => { if (contestView) loadContestScores(); else loadContests(); });

// ---------------- Contest: tự ghép cặp ----------------
// Không có máy chủ riêng nên việc ghép chạy trên trình duyệt của từng người đã đăng ký:
// đến giờ contest, web tự chuyển sang Online và vào phòng chờ riêng của contest đó (xem online.js),
// ván xong thì sau AUTO_NEXT tự tìm ván tiếp. Không cắt ngang ván đang chơi với máy / bài học đang dở:
// đợi xong mới ghép. Hủy tìm trận, rời phòng hoặc rời tab Online thì tạm dừng tự ghép (bấm Tiếp tục để chơi lại).

const MEDAL_SEEN_KEY = 'rg-medal-seen';

async function refreshAuto() {
  if (!Profile.signedIn()) return;
  try {
    const rows = await Contest.list();
    for (const c of rows) contestById.set(c.id, c);
    const open = rows.filter(c => Contest.phase(c) !== 'ended');
    const regs = await Promise.all(open.map(c => Contest.registered(c, true).catch(() => Auto.mine.some(x => x.id === c.id))));
    Auto.mine = open.filter((c, i) => regs[i]);
    if (rows.some(c => Contest.isFinal(c) && Date.now() - c.end < 3 * 86400000)) checkNewMedals();
  } catch {}
  autoTick();
}

// Báo khi vừa giành huy chương (mỗi huy chương báo một lần)
async function checkNewMedals() {
  let list;
  try { list = (await Contest.medals())[Profile.uid()] || []; } catch { return; }
  const key = MEDAL_SEEN_KEY + ':' + Profile.uid();
  let seen;
  try { seen = new Set(JSON.parse(localStorage.getItem(key)) || []); } catch { seen = new Set(); }
  const fresh = list.filter(m => !seen.has(m.id) && Date.now() - m.end < 3 * 86400000);
  for (const m of list) seen.add(m.id);
  try { localStorage.setItem(key, JSON.stringify([...seen])); } catch {}
  if (fresh.length) {
    const m = fresh[0];
    toast(`Chúc mừng! Bạn giành huy chương ${MEDAL_NAME[m.place]} ở contest "${m.name}"`, m.place);
    celebrate();
  }
}

function toast(text, medal) {
  const el = $('toast');
  el.innerHTML = '';
  if (medal) el.appendChild(medalEl(medal));
  el.appendChild(document.createTextNode(text));
  el.hidden = false;
  clearTimeout(toast.t);
  // Câu ngắn ("Đã bật âm") ẩn nhanh, câu dài / báo huy chương giữ lâu hơn để kịp đọc
  toast.t = setTimeout(() => { el.hidden = true; }, medal ? 7000 : Math.min(7000, 2200 + String(text).length * 45));
}

// Đang làm dở việc khác (ván với máy, ván 2 người, bài học) thì chưa tự chuyển sang contest
function autoCanStart() {
  if (!$('promo').hidden || !$('placeModal').hidden || !$('authModal').hidden) return false;
  if (mode === 'online') return Online.idle();
  if (mode === 'learn') return !Learn.inLesson();
  if (typeof Puzzles !== 'undefined' && Puzzles.isActive()) return false; // đang giải câu đố: đợi giải xong
  return !game.history.length || game.isGameOver() || !!playResult;
}

function autoStart(c, manual = false, extra = null) {
  Auto.running = c.id;
  Auto.doneAt = 0;
  if (mode === 'online' && !Online.idle()) {
    quietResult = true;
    Online.leave(); // chỉ gọi khi ván trước đã xong nên không bị tính thua
    quietResult = false;
  }
  if (mode !== 'online') {
    setMode('online');
    if (mode !== 'online') { if (!manual) Auto.paused.add(c.id); return; } // người chơi không muốn bỏ ván đang dở
    Auto.paused.delete(c.id);
  }
  $('resultModal').hidden = true;
  if (c.format === 'swiss' && !extra) { swissTick(c, Date.now()); autoBanner(); return; } // Hệ Thuỵ Sĩ: xem bảng ghép vòng này trước
  Online.findMatch({ id: c.id, end: c.end, tc: c.tc, ...(extra || {}) });
  autoBanner();
}

// ----- Hệ Thuỵ Sĩ: mỗi vòng vào phòng riêng với đúng đối thủ được ghép -----
function swissRoom(c, k, a, b) {
  const key = [a, b].sort().join(':');
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  return `${c.id}-r${k}-${h.toString(36)}`;
}

async function swissTick(c, now = Date.now()) {
  const k = Contest.roundOf(c, now);
  if (k < 0) return;
  let st = Auto.swiss.get(c.id);
  if (!st || st.k !== k) { st = { k, phase: 'idle' }; Auto.swiss.set(c.id, st); }
  if (st.busy || st.phase === 'done' || now < (st.retryAt || 0)) return;
  const inThis = mode === 'online' && Online.contest() === c.id;
  if (inThis && !Online.outcome() && Online.connected()) return; // đang đấu
  if (inThis) { if (!Auto.doneAt) Auto.doneAt = now; if (now - Auto.doneAt < AUTO_NEXT) return; } // ván vừa xong: chờ ghi kết quả
  if (mode === 'online' && Online.searchContest() === c.id) return; // đang chờ đối thủ
  if (!inThis && (now < Auto.retryAt || !autoCanStart())) return;
  st.busy = true;
  try {
    const rd = await Contest.swissRound(c, k);
    if (Contest.roundOf(c) !== k || Auto.swiss.get(c.id) !== st) return;
    const me = Profile.uid();
    const roundEnd = Contest.roundStart(c, k + 1);
    if (rd.res[me]) { st.phase = 'done'; st.note = 'played'; return; }
    if (rd.bye === me) {
      Contest.freeWin(c, k, 'b');
      st.phase = 'done'; st.note = 'bye';
      toast(`${c.name} · vòng ${k + 1}: bạn được miễn đấu (lẻ người), +2 điểm.`);
      return;
    }
    const pair = rd.pairs.find(x => x.includes(me));
    if (!pair) { st.phase = 'done'; st.note = 'none'; return; }
    const opp = pair[0] === me ? pair[1] : pair[0];
    if (rd.res[opp]) { st.phase = 'done'; st.note = 'absent'; return; } // đối thủ đã được xử thắng vì mình vào muộn
    const until = Math.min(Math.max(Contest.roundStart(c, k) + SWISS_WAIT, now + SWISS_MIN_WAIT), roundEnd - Contest.maxGameMs(c.tc));
    if (until - now < 30000) { st.phase = 'done'; st.note = 'late'; return; } // vào quá muộn, không còn đủ giờ đánh một ván
    st.opp = opp; st.phase = 'search'; st.searchAt = now;
    st.oppName = ((contestScores && contestView === c ? contestScores : await Contest.scores(c.id).catch(() => [])).find(r => r.uid === opp) || {}).name || 'đối thủ';
    if (mode === 'online' && !Online.idle() && !inThis) { st.phase = 'idle'; return; }
    autoStart(c, false, { room: swissRoom(c, k, me, opp), opp, until, label: `Vòng ${k + 1}/${c.rounds} · đang chờ ${st.oppName}…` });
  } catch {
    st.retryAt = Date.now() + 15000;
  } finally {
    st.busy = false;
  }
}

// Hết giờ chờ mà đối thủ không vào: được xử thắng (nếu mình đã chờ đủ lâu và cả hai chưa có kết quả vòng này)
async function swissNoShow(c) {
  const st = Auto.swiss.get(c.id);
  if (!st || st.phase !== 'search') return;
  st.phase = 'done';
  if (Date.now() - st.searchAt < 90000) { st.note = 'late'; return; }
  try {
    const rd = await Contest.swissRound(c, st.k);
    const me = Profile.uid();
    if (rd.res[me] || rd.res[st.opp]) { st.note = rd.res[me] ? 'played' : 'absent'; return; }
    Contest.freeWin(c, st.k, 'f');
    st.note = 'forfeit';
    toast(`${c.name} · vòng ${st.k + 1}: ${st.oppName || 'đối thủ'} không vào trận, bạn được xử thắng (+2).`);
  } catch { st.phase = 'search'; Auto.retryAt = Date.now() + 15000; }
}

// Bấm "Ván contest tiếp theo" trong hộp kết quả
function autoNow() {
  const c = contestById.get(Online.contest());
  if (c && c.format === 'swiss') { openContestById(c.id); return; } // Hệ Thuỵ Sĩ: mỗi vòng một ván, xem bảng ghép
  if (c && Contest.phase(c) === 'live') { Auto.paused.delete(c.id); autoStart(c, true); }
}

function liveAuto(now = Date.now()) {
  const live = Auto.mine.filter(c => Contest.phase(c, now) === 'live').sort((a, b) => a.end - b.end);
  return live.find(c => !Auto.paused.has(c.id)) || live[0] || null;
}

// Thông báo trình duyệt: 5 phút trước giờ và lúc contest đã đăng ký bắt đầu (khi đang ở tab khác)
const notified = new Set();
function contestNotify() {
  if (!Profile.prefs().notify || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const now = Date.now();
  for (const c of Auto.mine) {
    const ph = Contest.phase(c, now);
    const key = ph === 'live' ? c.id + ':live' : c.start - now < 5 * 60000 && ph === 'upcoming' ? c.id + ':soon' : null;
    if (!key || notified.has(key)) continue;
    notified.add(key);
    if (!document.hidden) continue; // đang xem web: thanh thông báo contest đã đủ
    try {
      const n = new Notification(ph === 'live' ? `${c.name} đã bắt đầu!` : `${c.name} bắt đầu sau ${Math.max(1, Math.ceil((c.start - now) / 60000))} phút`, {
        body: ph === 'live' ? 'Quay lại Royal Gambit để được ghép cặp thi đấu.' : 'Bạn đã đăng ký contest này. Hãy mở sẵn web để được ghép cặp.',
        icon: 'img/apple-touch-icon.png', tag: key,
      });
      n.onclick = () => { window.focus(); n.close(); };
    } catch {}
  }
}

// Pháo giấy khi thắng / giành huy chương / giải câu đố hoàn hảo
function celebrate() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  const W = cv.width = innerWidth, H = cv.height = innerHeight;
  document.body.appendChild(cv);
  const g = cv.getContext('2d');
  const colors = ['#f5c03d', '#81b64c', '#ece9e1', '#e2533f', '#5aa9ff'];
  const parts = Array.from({ length: 140 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 4,
    w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  (function frame(t) {
    const k = (t - t0) / 1000;
    g.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r);
      g.globalAlpha = Math.max(0, 1 - k / 2.4);
      g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
      g.restore();
    }
    if (k < 2.4) requestAnimationFrame(frame); else cv.remove();
  })(t0);
}

function autoTick() {
  autoBanner();
  contestNotify();
  if (!entered) return;
  const now = Date.now();
  const c = liveAuto(now);
  if (!c || Auto.paused.has(c.id)) return;
  if (c.format === 'swiss') { swissTick(c, now); return; }
  if (mode === 'online' && Online.contest() === c.id) {
    // Ván contest đã xong (hoặc đối thủ bỏ đi): đợi một chút rồi tự tìm ván tiếp
    if (!Online.outcome() && Online.connected()) return;
    if (!Auto.doneAt) Auto.doneAt = now;
    if (now - Auto.doneAt >= AUTO_NEXT) autoStart(c);
    return;
  }
  if (mode === 'online' && Online.searchContest() === c.id) return;
  if (now < Auto.retryAt || !autoCanStart()) return;
  autoStart(c);
}

Online.onFail((code, ct) => {
  if (!ct) return;
  if (code === 'noshow') { const c = contestById.get(ct); if (c) swissNoShow(c); return; }
  if (code === 'self') Auto.paused.add(ct);
  else if (code !== 'ended') Auto.retryAt = Date.now() + 15000; // lỗi mạng: thử lại sau 15 giây
});
// Người chơi tự hủy tìm / rời phòng: tạm dừng tự ghép contest đó
for (const id of ['cancelSearch', 'leaveRoom']) {
  $(id).addEventListener('click', () => { if (Auto.running && Online.idle()) Auto.paused.add(Auto.running); autoBanner(); });
}

// Thanh thông báo contest dưới thanh trên cùng
function autoBanner() {
  const el = $('contestBanner');
  const now = Date.now();
  const c = liveAuto(now);
  const soon = Auto.mine.filter(x => Contest.phase(x, now) === 'upcoming' && x.start - now < 86400000).sort((a, b) => a.start - b.start)[0];
  if (!entered || (!c && !soon)) { el.hidden = true; return; }
  el.hidden = false;
  let text, action = null, cls = 'live';
  const st = c && c.format === 'swiss' ? Auto.swiss.get(c.id) : null;
  const k = c && c.format === 'swiss' ? Contest.roundOf(c, now) : -1;
  if (c && c.format === 'swiss' && !Auto.paused.has(c.id) && !(mode === 'online' && Online.contest() === c.id && !Online.outcome() && Online.connected())) {
    const rd = `Vòng ${k + 1}/${c.rounds}`;
    const next = k + 1 < c.rounds ? `vòng ${k + 2} bắt đầu sau ${fmtSpan(Contest.roundStart(c, k + 1) - now)}` : `contest kết thúc sau ${fmtSpan(c.end - now)}`;
    const NOTE = { played: 'bạn đã đấu xong vòng này', bye: 'bạn được miễn đấu (+2)', forfeit: 'đối thủ vắng mặt, bạn được xử thắng', absent: 'bạn vào muộn nên đối thủ được xử thắng', late: 'bạn vào quá muộn để đấu vòng này', none: 'bạn không có tên trong bảng ghép vòng này' };
    if (st && st.k === k && st.phase === 'done') text = `${c.name} · ${rd}: ${NOTE[st.note] || 'đã xong'} · ${next}`;
    else if (mode === 'online' && Online.searchContest() === c.id) { text = `${c.name} · ${rd} · đang chờ ${(st && st.oppName) || 'đối thủ'} vào phòng…`; action = ['Tạm dừng', 'pause']; }
    else { text = `${c.name} · ${rd} đang diễn ra · web sẽ đưa bạn vào trận khi bạn xong việc đang làm`; action = ['Vào thi đấu ngay', 'resume']; }
  } else if (c) {
    const left = `còn ${fmtSpan(c.end - now)}`;
    if (Auto.paused.has(c.id)) {
      text = `${c.name} đang diễn ra (${left}) · bạn đã tạm dừng tự ghép cặp`;
      action = ['Tiếp tục thi đấu', 'resume'];
      cls = 'paused';
    } else if (mode === 'online' && Online.contest() === c.id && (Online.outcome() || !Online.connected())) {
      text = `${c.name} · ván tiếp theo sau ${Math.max(0, Math.ceil((AUTO_NEXT - (now - (Auto.doneAt || now))) / 1000))} giây`;
      action = ['Tạm dừng', 'pause'];
    } else if (mode === 'online' && Online.contest() === c.id) {
      text = `${c.name} · đang thi đấu (${left})`;
    } else if (mode === 'online' && Online.searchContest() === c.id) {
      text = `${c.name} · đang tự ghép cặp với người đã đăng ký… (${left})`;
      action = ['Tạm dừng', 'pause'];
    } else {
      text = `${c.name} đang diễn ra (${left}) · web sẽ tự ghép cặp khi bạn xong việc đang làm`;
      action = ['Vào thi đấu ngay', 'resume'];
    }
  } else {
    text = `${soon.name} bắt đầu sau ${fmtSpan(soon.start - now)} · bạn đã đăng ký, đến giờ web sẽ tự ghép cặp`;
    cls = 'soon';
  }
  el.className = 'contest-banner ' + cls;
  $('cbText').textContent = text;
  const btn = $('cbAction');
  btn.hidden = !action;
  if (action) { btn.textContent = action[0]; btn.dataset.act = action[1]; }
  el.dataset.id = (c || soon).id;
}

$('cbAction').addEventListener('click', () => {
  const c = contestById.get($('contestBanner').dataset.id);
  if (!c) return;
  if ($('cbAction').dataset.act === 'pause') {
    Auto.paused.add(c.id);
    if (mode === 'online' && Online.searchContest() === c.id) Online.leave();
  } else {
    Auto.paused.delete(c.id);
    Auto.retryAt = 0;
    if (mode === 'online' && !Online.idle() && Online.contest() !== c.id) {
      toast('Bạn đang trong phòng Online khác, hãy rời phòng trước.');
    } else autoStart(c, true);
  }
  autoBanner();
});
$('cbOpen').addEventListener('click', () => openContestById($('contestBanner').dataset.id));

setInterval(autoTick, 1000);
setInterval(refreshAuto, 60000);
