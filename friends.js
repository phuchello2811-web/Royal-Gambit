// Bạn bè và thách đấu trực tiếp (cần bản toàn cầu – Firebase):
//  • Danh sách bạn bè của mình: /friends/<uid>/<uid bạn> = { name, at }  (chỉ mình đọc / ghi). Thêm bằng tên đăng nhập
//    hoặc nút "Kết bạn" trên trang hồ sơ người khác.
//  • Trạng thái: /presence/<uid> = { at, s: 'on' | 'play' }  – mỗi phút ghi một lần khi đang mở web. Quá 3 phút không
//    ghi coi như đã rời mạng.
//  • Thách đấu: mình tạo phòng riêng (như nút "Tạo phòng", giữ màu / thời gian / biến thể đã chọn) rồi ghi lời mời
//    /invites/<uid bạn>/<uid mình> = { name, code, tc, color, v, at }. Máy của bạn kiểm tra lời mời mỗi 15 giây và hiện
//    hộp "Nhận / Từ chối"; nhận thì vào thẳng phòng bằng mã. Từ chối thì ghi st = 'no' để người mời biết.

const Friends = (() => {
  const $ = id => document.getElementById(id);
  const ONLINE_MS = 3 * 60000;   // quá 3 phút không thấy nhịp = rời mạng
  const INVITE_TTL = 3 * 60000;  // lời mời hết hạn sau 3 phút
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const usable = () => Profile.remote && Profile.signedIn() && !Profile.isGuest() && !!Profile.uid();
  const TC_NAME = { none: 'không giới hạn', '60+0': '1 phút', '180+2': '3+2', '300+0': '5 phút', '600+0': '10 phút', '900+10': '15+10' };

  let list = [];       // [{ uid, name, at }]
  let presence = {};   // uid → { at, s }
  let sent = null;     // lời mời mình đang gửi: { to, name, code, at }
  const shown = new Set(); // lời mời đã hiện (khoá: from + at)
  let skew = 0;        // lệch giờ máy so với máy chủ (ước lượng từ nhịp presence)

  // ---------- Danh sách bạn bè ----------
  async function load() {
    if (!usable()) { list = []; return list; }
    const raw = await Profile.dbCall('friends/' + Profile.uid()).catch(() => null);
    list = Object.entries(raw || {}).filter(([, v]) => v && typeof v.name === 'string').map(([uid, v]) => ({ uid, name: v.name.slice(0, 20), at: Number(v.at) || 0 }))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (list.length) {
      const all = await Promise.all(list.map(f => Profile.dbCall('presence/' + f.uid).catch(() => null)));
      presence = {};
      list.forEach((f, i) => { if (all[i]) presence[f.uid] = all[i]; });
    }
    return list;
  }

  // Tìm uid theo tên: sổ tên (/usernames) trước, rồi tới bảng người chơi (cần .indexOn "name")
  async function findUid(name) {
    name = String(name || '').trim();
    if (name.length < 2) return null;
    const own = await Profile.dbCall('usernames/' + encodeURIComponent(name.toLowerCase())).catch(() => null);
    if (typeof own === 'string') {
      const p = await Profile.dbCall('players/' + own).catch(() => null);
      return { uid: own, name: (p && p.name) || name };
    }
    for (const n of [...new Set([name, name.toLowerCase(), name[0].toUpperCase() + name.slice(1)])]) {
      const raw = await Profile.dbQuery('players', `orderBy=%22name%22&equalTo=${encodeURIComponent(JSON.stringify(n))}`).catch(() => null);
      const hit = Object.entries(raw || {})[0];
      if (hit) return { uid: hit[0], name: hit[1].name };
    }
    return null;
  }

  async function add(uid, name) {
    if (!usable()) throw new Error('SIGNIN');
    if (uid === Profile.uid()) throw new Error('SELF');
    if (list.length >= 100) throw new Error('MANY');
    await Profile.dbCall(`friends/${Profile.uid()}/${uid}`, 'PUT', { name: String(name).slice(0, 20), at: { '.sv': 'timestamp' } });
    if (!list.some(f => f.uid === uid)) list.push({ uid, name, at: Date.now() });
  }
  async function remove(uid) {
    await Profile.dbCall(`friends/${Profile.uid()}/${uid}`, 'DELETE');
    list = list.filter(f => f.uid !== uid);
  }
  const isFriend = uid => list.some(f => f.uid === uid);

  // 'play' | 'on' | 'off'
  function statusOf(uid) {
    const p = presence[uid];
    if (!p || !p.at || Date.now() + skew - p.at > ONLINE_MS) return 'off';
    return p.s === 'play' ? 'play' : 'on';
  }

  // ---------- Nhịp trạng thái ----------
  let lastBeat = 0;
  async function beat(force = false) {
    if (!usable() || document.hidden) return;
    const now = Date.now();
    if (!force && now - lastBeat < 60000) return;
    lastBeat = now;
    const s = typeof Online !== 'undefined' && Online.inGame() ? 'play' : 'on';
    try {
      await Profile.dbCall('presence/' + Profile.uid(), 'PUT', { at: { '.sv': 'timestamp' }, s });
      const back = await Profile.dbCall('presence/' + Profile.uid() + '/at');
      if (Number(back)) skew = Number(back) - Date.now();
    } catch {}
  }

  // ---------- Danh sách trong sảnh Online ----------
  async function render() {
    const box = $('friendsBox');
    if (!box) return;
    if (!Profile.remote) { box.innerHTML = '<p class="muted fr-note">Bạn bè và thách đấu trực tiếp cần bản toàn cầu (Firebase).</p>'; return; }
    if (!usable()) { box.innerHTML = '<p class="muted fr-note">Đăng nhập để kết bạn và thách đấu trực tiếp.</p>'; return; }
    await load();
    paint();
  }
  function paint() {
    const box = $('friendsBox');
    if (!box) return;
    const order = { on: 0, play: 1, off: 2 };
    const rows = list.slice().sort((a, b) => order[statusOf(a.uid)] - order[statusOf(b.uid)] || a.name.localeCompare(b.name));
    const STATUS = { on: 'Đang online', play: 'Đang chơi', off: 'Ngoại tuyến' };
    box.innerHTML = `<form class="fr-add" id="frAdd"><input id="frName" maxlength="20" placeholder="Tên đăng nhập của bạn bè" autocomplete="off" aria-label="Tên bạn bè"><button type="submit">Kết bạn</button></form>
      <p id="frMsg" class="muted fr-msg" role="status"></p>
      <div class="fr-list">${rows.length ? rows.map(f => {
        const st = statusOf(f.uid);
        return `<div class="fr-row ${st}" data-uid="${esc(f.uid)}">
          <button type="button" class="fr-name" data-prof="${esc(f.uid)}"><i class="fr-dot"></i><b>${esc(f.name)}</b><small>${STATUS[st]}</small></button>
          <button type="button" class="fr-go${st === 'on' ? ' primary' : ''}" data-chal="${esc(f.uid)}"${st === 'on' ? '' : ' disabled'} title="${st === 'on' ? 'Mời chơi một ván' : 'Chỉ thách đấu được bạn đang online'}"><svg class="ic"><use href="#i-swords"/></svg>Thách đấu</button>
          <button type="button" class="fr-x" data-del="${esc(f.uid)}" title="Xoá khỏi danh sách bạn bè"><svg class="ic"><use href="#i-close"/></svg></button>
        </div>`;
      }).join('') : '<p class="muted fr-note">Chưa có bạn bè. Nhập tên đăng nhập ở trên, hoặc bấm "Kết bạn" trên trang hồ sơ của người khác.</p>'}</div>`;
    box.querySelector('#frAdd').addEventListener('submit', async e => {
      e.preventDefault();
      const msg = box.querySelector('#frMsg');
      const name = box.querySelector('#frName').value.trim();
      msg.textContent = 'Đang tìm…';
      try {
        const hit = await findUid(name);
        if (!hit) { msg.textContent = `Không tìm thấy người chơi "${name}".`; return; }
        await add(hit.uid, hit.name);
        toast(`Đã thêm ${hit.name} vào danh sách bạn bè.`);
        render();
      } catch (err) { msg.textContent = errText(err); }
    });
    box.querySelectorAll('[data-chal]').forEach(b => b.addEventListener('click', () => challenge(list.find(f => f.uid === b.dataset.chal))));
    box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
      const f = list.find(x => x.uid === b.dataset.del);
      if (!f || !confirm(`Xoá ${f.name} khỏi danh sách bạn bè?`)) return;
      try { await remove(f.uid); paint(); } catch (err) { toast(errText(err)); }
    }));
    box.querySelectorAll('[data-prof]').forEach(b => b.addEventListener('click', () => { if (typeof openProfile === 'function') openProfile(b.dataset.prof); }));
  }
  const errText = err => ({ SELF: 'Không thể tự kết bạn với chính mình.', MANY: 'Danh sách bạn bè tối đa 100 người.', SIGNIN: 'Hãy đăng nhập trước.', NETWORK: 'Không có mạng, thử lại sau.' }[err.message] || 'Có lỗi xảy ra, thử lại sau.');

  // ---------- Gửi lời mời ----------
  async function challenge(f) {
    if (!f || !usable()) return;
    if (mode !== 'online') { setMode('online'); if (mode !== 'online') return; }
    if (!Online.idle()) { toast('Bạn đang ở trong phòng hoặc ván khác. Hãy rời phòng trước.'); return; }
    if (typeof FairPlay !== 'undefined' && FairPlay.selfBanned && FairPlay.selfBanned()) { /* phòng riêng vẫn chơi được */ }
    Online.create();
    const code = Online.roomCode();
    if (!code) { toast('Không tạo được phòng, thử lại sau.'); return; }
    const inv = {
      name: Profile.me().name, code, tc: Online.pickedTc(), color: $('hostColor').value || 'r',
      v: Profile.prefs().hostVariant === '960' ? '960' : 'std', at: { '.sv': 'timestamp' },
    };
    try {
      await Profile.dbCall(`invites/${f.uid}/${Profile.uid()}`, 'PUT', inv);
      sent = { to: f.uid, name: f.name, code, at: Date.now() };
      Online.note(`Đã gửi lời thách đấu tới ${f.name}. Ván bắt đầu ngay khi bạn ấy nhận lời.`);
      toast(`Đã mời ${f.name} · đang chờ trả lời`);
    } catch {
      toast('Không gửi được lời mời. Phòng vẫn mở: hãy gửi mã phòng cho bạn.');
    }
  }

  // Theo dõi lời mời đã gửi: bị từ chối / phòng đã huỷ / đã vào ván / hết hạn thì xoá
  async function watchSent() {
    if (!sent) return;
    const s = sent;
    const path = `invites/${s.to}/${Profile.uid()}`;
    const done = Online.inGame() || Online.idle() || Online.roomCode() !== s.code || Date.now() - s.at > INVITE_TTL;
    if (!done) {
      const row = await Profile.dbCall(path).catch(() => undefined);
      if (sent !== s) return;
      if (row && row.st === 'no') { toast(`${s.name} đã từ chối lời thách đấu.`); Online.note(`${s.name} đã từ chối lời thách đấu.`); }
      else if (row !== null) return; // vẫn đang chờ
    }
    sent = null;
    Profile.dbCall(path, 'DELETE').catch(() => {});
  }

  // ---------- Nhận lời mời ----------
  async function poll() {
    if (!usable() || document.hidden) return;
    const raw = await Profile.dbCall('invites/' + Profile.uid()).catch(() => null);
    const now = Date.now() + skew;
    for (const [from, inv] of Object.entries(raw || {})) {
      if (!inv || typeof inv.code !== 'string' || inv.st) continue;
      const key = from + ':' + inv.at;
      if (now - Number(inv.at) > INVITE_TTL) { Profile.dbCall(`invites/${Profile.uid()}/${from}`, 'DELETE').catch(() => {}); continue; }
      if (shown.has(key)) continue;
      shown.add(key);
      showInvite(from, inv);
      break; // mỗi lần một lời mời
    }
  }

  function showInvite(from, inv) {
    const el = $('inviteBox');
    if (!el) return;
    const colorTxt = inv.color === 'w' ? 'cầm Trắng' : inv.color === 'b' ? 'cầm Đen' : 'màu ngẫu nhiên';
    const mine = inv.color === 'w' ? 'Bạn cầm Đen' : inv.color === 'b' ? 'Bạn cầm Trắng' : 'Màu ngẫu nhiên';
    el.innerHTML = `<div class="inv-head"><svg class="ic"><use href="#i-swords"/></svg><b></b></div>
      <p class="inv-sub">${esc(TC_NAME[inv.tc] || inv.tc)} · ${inv.v === '960' ? 'Cờ 960' : 'Cờ thường'} · ${mine}</p>
      <div class="buttons two"><button type="button" class="primary" id="invYes">Nhận lời</button><button type="button" id="invNo">Từ chối</button></div>`;
    el.querySelector('b').textContent = `${String(inv.name || 'Bạn bè').slice(0, 20)} thách đấu bạn!`;
    el.title = `Chủ phòng ${colorTxt}`;
    el.hidden = false;
    if (typeof Sound !== 'undefined') try { Sound.play('check'); } catch {}
    const path = `invites/${Profile.uid()}/${from}`;
    const close = () => { el.hidden = true; clearTimeout(el.t); };
    el.t = setTimeout(close, Math.max(5000, INVITE_TTL - (Date.now() + skew - Number(inv.at))));
    el.querySelector('#invYes').onclick = () => {
      close();
      Profile.dbCall(path, 'DELETE').catch(() => {});
      if (mode === 'online' && !Online.idle()) { toast('Bạn đang ở trong phòng hoặc ván khác. Hãy rời phòng trước.'); return; }
      if (mode !== 'online') { setMode('online'); if (mode !== 'online') return; }
      Online.join(inv.code);
    };
    el.querySelector('#invNo').onclick = () => {
      close();
      Profile.dbCall(path + '/st', 'PUT', 'no').catch(() => {});
    };
  }

  // ---------- Trang hồ sơ: nút Kết bạn / Thách đấu ----------
  async function profileButtons(uid, name) {
    const box = $('pfSocial');
    if (!box) return;
    box.innerHTML = '';
    if (!usable() || !uid || uid === Profile.uid()) return;
    if (!list.length) await load().catch(() => {});
    const friend = isFriend(uid);
    const st = statusOf(uid);
    box.innerHTML = `<button type="button" class="pf-soc${friend ? ' on' : ''}" id="pfFriend"><svg class="ic"><use href="#${friend ? 'i-check' : 'i-plus'}"/></svg>${friend ? 'Bạn bè' : 'Kết bạn'}</button>`
      + (friend ? `<button type="button" class="pf-soc primary" id="pfChal"${st === 'on' ? '' : ' disabled'} title="${st === 'on' ? 'Mời chơi một ván' : 'Chỉ thách đấu được khi bạn ấy đang online'}"><svg class="ic"><use href="#i-swords"/></svg>Thách đấu</button><span class="pf-soc-st ${st}">${st === 'on' ? 'Đang online' : st === 'play' ? 'Đang chơi' : 'Ngoại tuyến'}</span>` : '');
    box.querySelector('#pfFriend').onclick = async () => {
      try {
        if (friend) { if (!confirm(`Xoá ${name} khỏi danh sách bạn bè?`)) return; await remove(uid); }
        else { await add(uid, name); toast(`Đã kết bạn với ${name}`); }
        profileButtons(uid, name);
      } catch (err) { toast(errText(err)); }
    };
    const c = box.querySelector('#pfChal');
    if (c) c.onclick = () => { if (typeof closeProfilePage === 'function') closeProfilePage(); challenge(list.find(f => f.uid === uid)); };
  }

  setInterval(() => { beat(); poll(); }, 15000);
  setInterval(() => { watchSent(); }, 4000);
  setInterval(() => { if ($('friendsBox') && !$('friendsBox').closest('[hidden]') && usable()) load().then(paint).catch(() => {}); }, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { beat(true); poll(); } });
  setTimeout(() => { beat(true); poll(); }, 4000);

  // Gọi mỗi lần vẽ sảnh Online: tải lại danh sách tối đa 30 giây một lần
  let renderedAt = 0;
  function maybeRender() {
    const box = $('friendsBox');
    if (!box || box.closest('[hidden]')) return;
    if (Date.now() - renderedAt < 30000 && box.childElementCount) return;
    renderedAt = Date.now();
    render();
  }

  return { render, maybeRender, load, add, remove, isFriend, statusOf, challenge, profileButtons, beat };
})();
