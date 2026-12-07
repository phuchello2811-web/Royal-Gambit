// Luyện tập nhanh:
//  • Puzzle Rush: giải liên tiếp càng nhiều câu càng tốt, câu sau khó hơn câu trước. 3 phút / 5 phút / Sống còn
//    (không giới hạn giờ). Sai 3 lần là hết lượt. Kho câu đố ở rush-bank.js (sinh bằng Stockfish, mỗi nước giải là
//    nước tốt duy nhất), chỉ tải khi bắt đầu chơi. Bàn cờ và cách đi quân dùng chung với Câu đố (puzzles.js).
//  • Luyện toạ độ (Vision): 30 giây, "Tìm ô" (bấm đúng ô được gọi tên) hoặc "Đọc ô" (chọn tên của ô được tô sáng).
// Kỷ lục lưu trên máy theo tài khoản; đã đăng nhập bản toàn cầu thì gửi lên /drills/<uid> để xếp bảng kỷ lục:
//   /drills/<uid> = { name, at, r3?, r5?, rs?, vf?, vn? }  (chỉ ghi dòng của mình, kỷ lục chỉ tăng — xem firebase-rules.json)

const Drills = (() => {
  const $ = id => document.getElementById(id);
  const RUSH = {
    r3: { name: '3 phút', ms: 180000, icon: 'i-bolt' },
    r5: { name: '5 phút', ms: 300000, icon: 'i-stopwatch' },
    rs: { name: 'Sống còn', ms: 0, icon: 'i-heart' },
  };
  const VISION = { vf: 'Tìm ô', vn: 'Đọc ô' };
  const KIND_NAME = { r3: 'Rush 3 phút', r5: 'Rush 5 phút', rs: 'Rush sống còn', vf: 'Toạ độ · tìm ô', vn: 'Toạ độ · đọc ô' };
  const LIVES = 3;
  const VISION_MS = 30000;
  const FILES = 'abcdefgh';
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  // ---------- Kỷ lục ----------
  const bestKey = () => 'rg-drills:' + (Profile.signedIn() ? (Profile.uid() || Profile.me().name.toLowerCase()) : 'guest');
  function bests() { try { return JSON.parse(localStorage.getItem(bestKey())) || {}; } catch { return {}; } }
  const canSync = () => Profile.remote && Profile.signedIn() && !Profile.isGuest() && !!Profile.uid();

  // Ghi một lượt chơi: trả về true nếu là kỷ lục mới
  function saveScore(kind, score) {
    const b = bests();
    const record = score > (b[kind] || 0);
    if (record) {
      b[kind] = score;
      try { localStorage.setItem(bestKey(), JSON.stringify(b)); } catch {}
      board = null; // bảng kỷ lục cần tải lại
      if (canSync()) {
        const row = { name: Profile.me().name, at: { '.sv': 'timestamp' } };
        row[kind] = score;
        Profile.dbCall('drills/' + Profile.uid(), 'PATCH', row).catch(() => {});
      }
    }
    return record;
  }

  // Bảng kỷ lục (đệm 60 giây)
  let board = null, boardAt = 0, boardTab = 'r3';
  async function loadBoard() {
    if (board && Date.now() - boardAt < 60000) return board;
    if (!Profile.remote) return null;
    const raw = await Profile.dbCall('drills');
    board = Object.entries(raw || {}).filter(([, r]) => r && typeof r.name === 'string').map(([uid, r]) => ({ uid, ...r }));
    boardAt = Date.now();
    return board;
  }
  async function renderBoard(box) {
    const list = box.querySelector('.drill-lb-list');
    if (!list) return;
    box.querySelectorAll('.drill-lb-tabs button').forEach(b => b.classList.toggle('on', b.dataset.k === boardTab));
    if (!Profile.remote) { list.innerHTML = '<p class="muted">Bảng kỷ lục cần bản toàn cầu (Firebase). Kỷ lục của bạn vẫn được lưu trên máy này.</p>'; return; }
    list.innerHTML = '<p class="muted">Đang tải…</p>';
    let rows;
    try { rows = await loadBoard(); } catch { list.innerHTML = '<p class="muted">Không tải được bảng kỷ lục.</p>'; return; }
    const top = (rows || []).filter(r => Number(r[boardTab]) > 0).sort((a, b) => b[boardTab] - a[boardTab] || a.at - b.at).slice(0, 10);
    const me = Profile.uid();
    list.innerHTML = top.length ? top.map((r, i) => `<div class="drill-lb-row${r.uid === me ? ' me' : ''}"><span>${i + 1}</span><b>${esc(r.name)}</b><span>${Math.floor(r[boardTab])}</span></div>`).join('')
      : '<p class="muted">Chưa có kỷ lục nào. Hãy là người đầu tiên!</p>';
  }

  // ---------- Thẻ trong cửa sổ Câu đố ----------
  let last = null; // kết quả lượt vừa chơi: { kind, score, record, reason, log }
  function cardHtml() {
    const b = bests();
    const lastHtml = last ? `<div class="drill-last${last.record ? ' record' : ''}">
        <span class="drill-last-score"><b>${last.score}</b><small>${last.kind[0] === 'r' ? 'câu' : 'ô'}</small></span>
        <span class="drill-last-main"><b>${last.record ? '🏆 Kỷ lục mới! ' : ''}${KIND_NAME[last.kind]}</b><small>${esc(last.reason)} · kỷ lục của bạn: ${b[last.kind] || last.score}</small>
        ${last.log && last.log.length ? `<span class="drill-log">${last.log.map(x => `<i class="${x.ok ? 'ok' : 'bad'}" title="Độ khó ${x.rating}">${x.ok ? '✓' : '✗'}</i>`).join('')}</span>` : ''}</span>
        <button type="button" class="primary" data-again="${last.kind}">Chơi lại</button>
      </div>` : '';
    return `<section class="drill-card">
      ${lastHtml}
      <div class="drill-grid">
        <div class="drill-box rush">
          <div class="drill-head"><span class="drill-ic"><svg class="ic"><use href="#i-bolt"/></svg></span>
            <span><b>Puzzle Rush</b><small>Giải càng nhiều câu càng tốt · câu sau khó hơn · sai 3 lần là hết lượt</small></span></div>
          <div class="drill-modes">${Object.entries(RUSH).map(([k, m]) => `<button type="button" data-rush="${k}"><svg class="ic"><use href="#${m.icon}"/></svg><b>${m.name}</b><small>Kỷ lục ${b[k] || 0}</small></button>`).join('')}</div>
        </div>
        <div class="drill-box vision">
          <div class="drill-head"><span class="drill-ic"><svg class="ic"><use href="#i-eye"/></svg></span>
            <span><b>Luyện toạ độ</b><small>30 giây · nhớ tên từng ô để đọc ván và ghi biên bản nhanh hơn</small></span></div>
          <div class="drill-modes two">${Object.entries(VISION).map(([k, n]) => `<button type="button" data-vision="${k}"><svg class="ic"><use href="#${k === 'vf' ? 'i-target' : 'i-eye'}"/></svg><b>${n}</b><small>Kỷ lục ${b[k] || 0}</small></button>`).join('')}</div>
        </div>
      </div>
      <details class="drill-lb">
        <summary><svg class="ic"><use href="#i-podium"/></svg>Bảng kỷ lục</summary>
        <div class="drill-lb-tabs">${Object.keys(KIND_NAME).map(k => `<button type="button" data-k="${k}">${KIND_NAME[k]}</button>`).join('')}</div>
        <div class="drill-lb-list"></div>
      </details>
    </section>`;
  }
  function bindCard(box) {
    box.querySelectorAll('[data-rush]').forEach(b => b.addEventListener('click', () => startRush(b.dataset.rush)));
    box.querySelectorAll('[data-vision]').forEach(b => b.addEventListener('click', () => openVision(b.dataset.vision)));
    const again = box.querySelector('[data-again]');
    if (again) again.addEventListener('click', () => { const k = again.dataset.again; if (RUSH[k]) startRush(k); else openVision(k); });
    const lb = box.querySelector('.drill-lb');
    if (!lb) return;
    lb.addEventListener('toggle', () => { if (lb.open) renderBoard(lb); });
    lb.querySelectorAll('.drill-lb-tabs button').forEach(b => b.addEventListener('click', () => { boardTab = b.dataset.k; renderBoard(lb); }));
  }

  // ---------- Puzzle Rush ----------
  let rush = null; // { kind, score, miss, endAt, used, log, timer, n }
  let bankP = null;
  function loadBank() {
    if (typeof RUSH_BANK !== 'undefined') return Promise.resolve(RUSH_BANK);
    if (!bankP) bankP = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'rush-bank.js?v=1';
      s.onload = () => (typeof RUSH_BANK !== 'undefined' ? res(RUSH_BANK) : rej(new Error('BANK')));
      s.onerror = () => { bankP = null; rej(new Error('BANK')); };
      document.head.appendChild(s);
    });
    return bankP;
  }

  // Câu tiếp theo: độ khó tăng dần theo số câu đã gặp (kho đã sắp theo độ khó: câu thứ n lấy quanh vị trí
  // n/60 của kho với 3 / 5 phút, n/80 với Sống còn), chọn ngẫu nhiên trong vài câu chưa gặp gần vị trí đó nhất
  function pick(bank) {
    const span = rush.kind === 'rs' ? 80 : 60;
    const at = Math.min(bank.length - 1, Math.floor((rush.n / span) * bank.length));
    const pool = [];
    for (let d = 0; pool.length < 8 && d < bank.length; d++) {
      for (const i of d ? [at + d, at - d] : [at]) if (i >= 0 && i < bank.length && !rush.used.has(i)) pool.push(i);
    }
    const i = pool.length ? pool[Math.floor(Math.random() * pool.length)] : Math.floor(Math.random() * bank.length);
    rush.used.add(i);
    return { i, row: bank[i] };
  }

  async function startRush(kind) {
    if (!RUSH[kind]) return;
    if (rush) stopRush('Đã bắt đầu lượt mới');
    let bank;
    try { bank = await loadBank(); } catch { toast('Không tải được kho câu đố. Kiểm tra mạng rồi thử lại.'); return; }
    rush = { kind, score: 0, miss: 0, n: 0, used: new Set(), log: [], startAt: Date.now(), endAt: RUSH[kind].ms ? Date.now() + RUSH[kind].ms : 0, bank };
    $('puzzleModal').hidden = true;
    nextPuzzle();
    if (!rush) return;
    rush.timer = setInterval(tick, 250);
  }

  function nextPuzzle() {
    if (!rush) return;
    const { i, row } = pick(rush.bank);
    rush.n++;
    const p = { id: 'rush-' + i, rush: true, title: 'Puzzle Rush', theme: 'Rush', level: '', fen: row[0], line: row[1].split(' '), mate: 0, rating: row[2], hint: '' };
    rush.cur = p;
    Puzzles.play(p);
    if (!Puzzles.isActive()) { // người chơi không muốn rời ván đang dở
      const r = rush;
      rush = null;
      clearInterval(r.timer);
      return;
    }
    setMsg(`${p.fen.split(' ')[1] === 'w' ? 'Trắng' : 'Đen'} đi · tìm nước mạnh nhất`);
    paint();
  }

  function rushBanner(p) {
    const el = document.createElement('div');
    el.id = 'puzzleBanner';
    el.className = 'puzzle-banner-panel rush-banner';
    const m = rush ? RUSH[rush.kind] : RUSH.r3;
    el.innerHTML = `
      <div class="rush-top">
        <span class="pz-ban-side ${p.fen.split(' ')[1]}"></span>
        <b class="rush-title">Puzzle Rush · ${m.name}</b>
        <span class="rush-clock" id="rushClock"></span>
      </div>
      <div class="rush-stats">
        <span class="rush-score"><b id="rushScore">0</b><small>câu đúng</small></span>
        <span class="rush-lives" id="rushLives"></span>
      </div>
      <p class="pz-ban-msg"></p>
      <div class="rush-log" id="rushLog"></div>
      <div class="pz-ban-actions one"><button type="button" id="rushStop"><svg class="ic"><use href="#i-flag"/></svg>Kết thúc lượt</button></div>`;
    el.querySelector('#rushStop').onclick = () => stopRush('Bạn đã kết thúc lượt');
    setTimeout(paint, 0);
    return el;
  }

  function setMsg(text, cls = '') {
    const s = document.querySelector('#puzzleBanner .pz-ban-msg');
    if (s) { s.textContent = text; s.className = 'pz-ban-msg ' + cls; }
  }

  function paint() {
    if (!rush) return;
    const clock = $('rushClock');
    if (clock) {
      if (rush.endAt) {
        const left = Math.max(0, rush.endAt - Date.now());
        const sec = Math.ceil(left / 1000);
        clock.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        clock.classList.toggle('low', left < 15000);
      } else clock.textContent = '∞';
    }
    const sc = $('rushScore');
    if (sc) sc.textContent = rush.score;
    const lv = $('rushLives');
    if (lv) lv.innerHTML = Array.from({ length: LIVES }, (_, i) => `<i class="${i < rush.miss ? 'lost' : ''}">✗</i>`).join('');
    const log = $('rushLog');
    if (log) log.innerHTML = rush.log.slice(-24).map(x => `<i class="${x.ok ? 'ok' : 'bad'}">${x.ok ? '✓' : '✗'}</i>`).join('');
  }

  function tick() {
    if (!rush) return;
    if (rush.endAt && Date.now() >= rush.endAt) return stopRush('Hết giờ');
    paint();
  }

  function rushSolved(p) {
    if (!rush || rush.cur !== p) return;
    rush.score++;
    rush.log.push({ ok: true, rating: p.rating });
    setMsg('Chính xác!', 'ok');
    paint();
    if (typeof Sound !== 'undefined' && Sound.play) try { Sound.play('ok'); } catch {}
    setTimeout(() => { if (rush && rush.cur === p) nextPuzzle(); }, 350);
  }

  function rushMiss(p) {
    if (!rush || rush.cur !== p) return;
    rush.miss++;
    rush.log.push({ ok: false, rating: p.rating });
    paint();
    if (rush.miss >= LIVES) return stopRush('Sai 3 lần');
    setMsg(`Chưa đúng (đáp án: ${p.line[ply0(p)]}). Sang câu khác…`, 'bad');
    setTimeout(() => { if (rush && rush.cur === p) nextPuzzle(); }, 900);
  }
  // Nước đúng ở thế hiện tại (để báo đáp án khi đi sai): số nước đã đi trong câu
  function ply0(p) {
    const done = game.history.length;
    return Math.min(p.line.length - 1, done);
  }

  // Người chơi rời câu đố bằng cách khác (đổi chế độ, mở bài học…)
  function rushStopped() { if (rush && !rush.ending) stopRush('Đã rời Puzzle Rush'); }

  function stopRush(reason) {
    if (!rush || rush.ending) return;
    const r = rush;
    r.ending = true;
    clearInterval(r.timer);
    rush = null;
    try { Puzzles.showBanner(false); } catch {}
    const record = r.score > 0 && saveScore(r.kind, r.score);
    last = { kind: r.kind, score: r.score, record, reason, log: r.log };
    if (record && typeof celebrate === 'function') celebrate();
    Puzzles.open();
  }

  // ---------- Luyện toạ độ ----------
  let vis = null; // { kind, white, score, endAt, target, timer }
  function openVision(kind = 'vf') {
    if (typeof openModal === 'function') openModal('visionModal'); else $('visionModal').hidden = false;
    $('puzzleModal').hidden = true;
    $('vsKind').value = kind;
    visionIdle();
  }

  function visionIdle() {
    stopVision(false);
    const kind = $('vsKind').value;
    $('vsBest').textContent = `Kỷ lục ${VISION[kind]}: ${bests()[kind] || 0}`;
    $('vsPrompt').textContent = kind === 'vf' ? 'Bấm "Bắt đầu", rồi bấm đúng ô được gọi tên.' : 'Bấm "Bắt đầu", rồi chọn tên của ô được tô sáng.';
    $('vsChoices').hidden = true;
    $('vsScore').textContent = '0';
    $('vsClock').textContent = '0:30';
    $('vsStart').hidden = false;
    drawVision(sideChoice(), null);
  }

  const sideChoice = () => { const v = $('vsSide').value; return v === 'r' ? Math.random() < 0.5 : v === 'w'; };

  function drawVision(white, mark) {
    const b = $('vsBoard');
    const coords = $('vsCoords').checked;
    let html = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const file = white ? c : 7 - c, rank = white ? 8 - r : r + 1;
      const name = FILES[file] + rank;
      const light = (file + rank) % 2 === 1;
      let lab = '';
      if (coords && c === 0) lab += `<i class="rk">${rank}</i>`;
      if (coords && r === 7) lab += `<i class="fl">${FILES[file]}</i>`;
      html += `<button type="button" class="vs-sq ${light ? 'l' : 'd'}${mark === name ? ' mark' : ''}" data-sq="${name}" tabindex="-1">${lab}</button>`;
    }
    b.innerHTML = html;
    b.dataset.white = white ? '1' : '0';
  }

  const randSq = (not) => { let s; do { s = FILES[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8)); } while (s === not); return s; };

  function startVision() {
    stopVision(false);
    const kind = $('vsKind').value;
    vis = { kind, white: sideChoice(), score: 0, endAt: Date.now() + VISION_MS, target: null };
    $('vsStart').hidden = true;
    nextTarget();
    vis.timer = setInterval(() => {
      if (!vis) return;
      const left = Math.max(0, vis.endAt - Date.now());
      $('vsClock').textContent = `0:${String(Math.ceil(left / 1000)).padStart(2, '0')}`;
      $('vsClock').classList.toggle('low', left < 5000);
      if (!left) finishVision();
    }, 100);
  }

  function nextTarget() {
    vis.target = randSq(vis.target);
    if (vis.kind === 'vf') {
      drawVision(vis.white, null);
      $('vsPrompt').innerHTML = `<span class="vs-target">${vis.target}</span>`;
      $('vsChoices').hidden = true;
    } else {
      drawVision(vis.white, vis.target);
      const opts = new Set([vis.target]);
      while (opts.size < 4) opts.add(randSq());
      const list = [...opts].sort(() => Math.random() - 0.5);
      $('vsPrompt').textContent = 'Ô được tô sáng là ô nào?';
      $('vsChoices').hidden = false;
      $('vsChoices').innerHTML = list.map(s => `<button type="button" data-pick="${s}">${s}</button>`).join('');
    }
  }

  function answer(sq, el) {
    if (!vis) return;
    const ok = sq === vis.target;
    if (ok) vis.score++;
    $('vsScore').textContent = vis.score;
    const flash = el || $('vsBoard');
    flash.classList.remove('ok', 'bad');
    void flash.offsetWidth;
    flash.classList.add(ok ? 'ok' : 'bad');
    if (!ok && vis.kind === 'vf') { // chỉ ra ô đúng một chút
      const right = $('vsBoard').querySelector(`[data-sq="${vis.target}"]`);
      if (right) right.classList.add('mark');
      setTimeout(() => { if (vis) nextTarget(); }, 350);
      return;
    }
    nextTarget();
  }

  function finishVision() {
    const v = vis;
    stopVision(false);
    const record = v.score > 0 && saveScore(v.kind, v.score);
    last = { kind: v.kind, score: v.score, record, reason: 'Hết 30 giây', log: [] };
    $('vsPrompt').textContent = `${record ? '🏆 Kỷ lục mới! ' : ''}Bạn ${v.kind === 'vf' ? 'tìm' : 'đọc'} đúng ${v.score} ô trong 30 giây.`;
    $('vsBest').textContent = `Kỷ lục ${VISION[v.kind]}: ${bests()[v.kind] || 0}`;
    $('vsChoices').hidden = true;
    $('vsStart').hidden = false;
    $('vsStart').textContent = 'Chơi lại';
    if (record && typeof celebrate === 'function') celebrate();
  }

  function stopVision() {
    if (vis) clearInterval(vis.timer);
    vis = null;
  }

  function bindVision() {
    if (!$('visionModal')) return;
    $('vsStart').addEventListener('click', startVision);
    $('vsKind').addEventListener('change', visionIdle);
    $('vsSide').addEventListener('change', visionIdle);
    $('vsCoords').addEventListener('change', () => { if (vis && vis.kind === 'vn') drawVision(vis.white, vis.target); else if (vis) drawVision(vis.white, null); else visionIdle(); });
    $('vsBoard').addEventListener('click', e => {
      const b = e.target.closest('[data-sq]');
      if (b && vis && vis.kind === 'vf') answer(b.dataset.sq, b);
    });
    $('vsChoices').addEventListener('click', e => {
      const b = e.target.closest('[data-pick]');
      if (b && vis) answer(b.dataset.pick, b);
    });
    // Đóng cửa sổ: dừng lượt đang chơi
    new MutationObserver(() => { if ($('visionModal').hidden) stopVision(); }).observe($('visionModal'), { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('keydown', e => {
      if (!vis || vis.kind !== 'vn' || $('visionModal').hidden) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) { const b = $('vsChoices').children[n - 1]; if (b) answer(b.dataset.pick, b); }
    });
  }
  bindVision();

  return {
    cardHtml, bindCard, startRush, stopRush, rushBanner, rushSolved, rushMiss, rushStopped, openVision,
    active: () => !!rush, bests,
  };
})();
