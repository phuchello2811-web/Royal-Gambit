// Engine cờ vua: luật đầy đủ (nhập thành, bắt tốt qua đường, phong cấp,
// chiếu, chiếu hết, hết nước đi, luật 50 nước, lặp lại 3 lần, không đủ quân).
// Hỗ trợ Cờ 960 (Fischer Random): FEN có quyền nhập thành ghi bằng chữ cột của Xe (Shredder-FEN, vd "HAha")
// thì bật luật 960: nhập thành = Vua tới c/g, Xe tới d/f; nước nhập thành mã hoá là "Vua ăn Xe của mình"
// (to = ô Xe, giống UCI_Chess960 của Stockfish). Cờ thường giữ cách cũ (to = ô Vua đến).
// Bàn cờ là mảng 64 ô: index 0 = a8, 7 = h8, 56 = a1, 63 = h1.
// Quân cờ là chuỗi 2 ký tự: màu ('w' | 'b') + loại ('K','Q','R','B','N','P').

const FILES = 'abcdefgh';
const KNIGHT_D = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING_D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ROOK_D = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function sqName(i) { return FILES[i & 7] + (8 - (i >> 3)); }
function sqIndex(name) { return (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]); }
function opposite(color) { return color === 'w' ? 'b' : 'w'; }

class Chess {
  constructor(fen = START_FEN) { this.load(fen); }

  load(fen) {
    const parts = fen.trim().split(/\s+/);
    this.startFen = fen.trim(); // thế xuất phát của ván (để dựng lại thế cờ khi xem lại nước đi)
    const castle = parts[2] || '-';
    this.board = Array(64).fill(null);
    let i = 0;
    for (const ch of parts[0]) {
      if (ch === '/') continue;
      if (/\d/.test(ch)) { i += Number(ch); continue; }
      this.board[i++] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase();
    }
    this.turn = parts[1] || 'w';
    this.castling = { wK: false, wQ: false, bK: false, bQ: false };
    this.castleRook = { wK: -1, wQ: -1, bK: -1, bQ: -1 }; // ô của Xe dùng để nhập thành (không đổi trong ván)
    this.c960 = /[A-Ha-h]/.test(castle);
    for (const ch of castle === '-' ? '' : castle) {
      const color = ch === ch.toUpperCase() ? 'w' : 'b';
      const row = color === 'w' ? 56 : 0;
      const k = this.board.indexOf(color + 'K');
      if (k < row || k > row + 7) continue;
      let side, rook = -1;
      if ('KQkq'.includes(ch)) { // Xe ngoài cùng ở phía đó
        side = ch.toUpperCase();
        if (side === 'K') { for (let c = 7; c > (k & 7); c--) if (this.board[row + c] === color + 'R') { rook = row + c; break; } }
        else for (let c = 0; c < (k & 7); c++) if (this.board[row + c] === color + 'R') { rook = row + c; break; }
      } else {
        rook = row + FILES.indexOf(ch.toLowerCase());
        side = (rook & 7) > (k & 7) ? 'K' : 'Q';
        if (this.board[rook] !== color + 'R') rook = -1;
      }
      if (rook < 0) continue;
      this.castling[color + side] = true;
      this.castleRook[color + side] = rook;
    }
    this.ep = parts[3] && parts[3] !== '-' ? sqIndex(parts[3]) : -1;
    this.halfmove = Number(parts[4]) || 0;
    this.fullmove = Number(parts[5]) || 1;
    this.history = [];
    this.rep = { [this.key()]: 1 };
  }

  reset() { this.load(START_FEN); }

  // Khóa vị trí dùng để phát hiện lặp lại 3 lần. Ô bắt tốt qua đường chỉ tính khi có tốt đứng cạnh
  // ăn được (luật FIDE: thế cờ chỉ khác nhau nếu quyền bắt tốt qua đường thật sự khác nhau).
  key() {
    const c = this.castling;
    return this.board.map(p => p || '--').join('') + this.turn +
      (c.wK ? 'K' : '') + (c.wQ ? 'Q' : '') + (c.bK ? 'k' : '') + (c.bQ ? 'q' : '') + (this._epCapturable() ? this.ep : -1);
  }

  _epCapturable() {
    if (this.ep < 0) return false;
    const r = this.turn === 'w' ? (this.ep >> 3) + 1 : (this.ep >> 3) - 1, c = this.ep & 7;
    return [c - 1, c + 1].some(cc => cc >= 0 && cc < 8 && this.board[r * 8 + cc] === this.turn + 'P');
  }

  // FEN của thế cờ hiện tại
  fen() {
    const rows = [];
    for (let r = 0; r < 8; r++) {
      let empty = 0, row = '';
      for (let c = 0; c < 8; c++) {
        const p = this.board[r * 8 + c];
        if (!p) { empty++; continue; }
        if (empty) { row += empty; empty = 0; }
        row += p[0] === 'w' ? p[1] : p[1].toLowerCase();
      }
      rows.push(row + (empty || ''));
    }
    return `${rows.join('/')} ${this.turn} ${this.castleStr()} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.halfmove} ${this.fullmove}`;
  }

  // Phần quyền nhập thành của FEN: "KQkq" (cờ thường) hoặc chữ cột của Xe (Cờ 960)
  castleStr() {
    const k = this.castling, r = this.castleRook || {};
    if (!this.c960) return (k.wK ? 'K' : '') + (k.wQ ? 'Q' : '') + (k.bK ? 'k' : '') + (k.bQ ? 'q' : '') || '-';
    const f = (key, up) => k[key] && r[key] >= 0 ? (up ? FILES[r[key] & 7].toUpperCase() : FILES[r[key] & 7]) : '';
    return f('wK', true) + f('wQ', true) + f('bK', false) + f('bQ', false) || '-';
  }

  // Thế xuất phát Cờ 960 theo số thứ tự Scharnagl 0–959 (518 = thế cờ thường). Trả về FEN (Shredder-FEN).
  static fen960(n = Math.floor(Math.random() * 960)) {
    n = ((Math.floor(n) % 960) + 960) % 960;
    const row = Array(8).fill(null);
    let x = n;
    row[[1, 3, 5, 7][x % 4]] = 'B'; x = Math.floor(x / 4);
    row[[0, 2, 4, 6][x % 4]] = 'B'; x = Math.floor(x / 4);
    const empty = () => row.map((p, i) => (p ? -1 : i)).filter(i => i >= 0);
    row[empty()[x % 6]] = 'Q'; x = Math.floor(x / 6);
    const KN = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][x];
    const e = empty();
    row[e[KN[0]]] = 'N'; row[e[KN[1]]] = 'N';
    const [r1, k, r2] = empty();
    row[r1] = 'R'; row[k] = 'K'; row[r2] = 'R';
    const back = row.join('');
    const cast = FILES[r2].toUpperCase() + FILES[r1].toUpperCase() + FILES[r2] + FILES[r1];
    return `${back.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${back} w ${cast} - 0 1`;
  }

  kingSquare(color) { return this.board.indexOf(color + 'K'); }

  isAttacked(sq, by) {
    const b = this.board, r = sq >> 3, c = sq & 7;
    const inside = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8;

    const pr = by === 'w' ? r + 1 : r - 1; // tốt tấn công theo đường chéo về phía trước
    for (const dc of [-1, 1]) {
      if (inside(pr, c + dc) && b[pr * 8 + c + dc] === by + 'P') return true;
    }
    for (const [dr, dc] of KNIGHT_D) {
      if (inside(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + 'N') return true;
    }
    for (const [dr, dc] of KING_D) {
      if (inside(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + 'K') return true;
    }
    const rays = [[ROOK_D, 'R'], [BISHOP_D, 'B']];
    for (const [dirs, type] of rays) {
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (inside(rr, cc)) {
          const p = b[rr * 8 + cc];
          if (p) {
            if (p === by + type || p === by + 'Q') return true;
            break;
          }
          rr += dr; cc += dc;
        }
      }
    }
    return false;
  }

  // Thế cờ không có vua (dùng trong bài học) thì coi như không bị chiếu
  inCheck(color = this.turn) {
    const k = this.kingSquare(color);
    return k >= 0 && this.isAttacked(k, opposite(color));
  }

  _slide(moves, i, p, dirs, single) {
    const r = i >> 3, c = i & 7;
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
        const t = rr * 8 + cc, q = this.board[t];
        if (q) {
          if (q[0] !== p[0]) moves.push({ from: i, to: t, piece: p, captured: q });
          break;
        }
        moves.push({ from: i, to: t, piece: p });
        if (single) break;
        rr += dr; cc += dc;
      }
    }
  }

  _pawn(moves, i, p) {
    const b = this.board, color = p[0];
    const r = i >> 3, c = i & 7;
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;
    const r1 = r + dir;
    const add = (to, captured) => {
      if (r1 === promoRow) {
        for (const promo of ['Q', 'R', 'B', 'N']) moves.push({ from: i, to, piece: p, captured, promotion: promo });
      } else {
        moves.push({ from: i, to, piece: p, captured });
      }
    };
    const one = r1 * 8 + c;
    if (!b[one]) {
      add(one);
      const two = (r + 2 * dir) * 8 + c;
      if (r === startRow && !b[two]) moves.push({ from: i, to: two, piece: p, flag: 'double' });
    }
    for (const dc of [-1, 1]) {
      const cc = c + dc;
      if (cc < 0 || cc > 7) continue;
      const t = r1 * 8 + cc;
      if (b[t] && b[t][0] !== color) add(t, b[t]);
      else if (t === this.ep) moves.push({ from: i, to: t, piece: p, captured: opposite(color) + 'P', flag: 'ep' });
    }
  }

  // Nhập thành (chung cho cờ thường và Cờ 960): Vua tới cột g/c, Xe tới cột f/d. Mọi ô giữa Vua, Xe và hai ô đích
  // phải trống (trừ chính Vua và Xe đó); Vua không đang bị chiếu, không đi qua / tới ô bị khống chế.
  _castling(moves, i, p) {
    const color = p[0], opp = opposite(color), b = this.board, row = color === 'w' ? 56 : 0;
    if (i < row || i > row + 7) return;
    for (const side of ['K', 'Q']) {
      if (!this.castling[color + side]) continue;
      const rf = this.castleRook[color + side];
      if (rf < 0 || b[rf] !== color + 'R') continue;
      const kTo = row + (side === 'K' ? 6 : 2), rTo = row + (side === 'K' ? 5 : 3);
      const lo = Math.min(i, kTo, rf, rTo), hi = Math.max(i, kTo, rf, rTo);
      let ok = true;
      for (let q = lo; q <= hi && ok; q++) if (q !== i && q !== rf && b[q]) ok = false;
      for (let q = Math.min(i, kTo); q <= Math.max(i, kTo) && ok; q++) if (this.isAttacked(q, opp)) ok = false;
      if (ok) moves.push({ from: i, to: this.c960 ? rf : kTo, piece: p, flag: 'castle' + side, kingTo: kTo, rookFrom: rf, rookTo: rTo });
    }
  }

  pseudoMoves(color = this.turn) {
    const moves = [];
    for (let i = 0; i < 64; i++) {
      const p = this.board[i];
      if (!p || p[0] !== color) continue;
      switch (p[1]) {
        case 'P': this._pawn(moves, i, p); break;
        case 'N': this._slide(moves, i, p, KNIGHT_D, true); break;
        case 'B': this._slide(moves, i, p, BISHOP_D, false); break;
        case 'R': this._slide(moves, i, p, ROOK_D, false); break;
        case 'Q': this._slide(moves, i, p, KING_D, false); break;
        case 'K': this._slide(moves, i, p, KING_D, true); this._castling(moves, i, p); break;
      }
    }
    return moves;
  }

  legalMoves(color = this.turn) {
    return this.pseudoMoves(color).filter(m => {
      const u = this._apply(m);
      const ok = !this.inCheck(color);
      this._undo(u);
      return ok;
    });
  }

  // Thực hiện nước đi (không kiểm tra hợp lệ), trả về dữ liệu để hoàn tác
  _apply(m) {
    const b = this.board, color = m.piece[0];
    const undo = { m, castling: { ...this.castling }, ep: this.ep, halfmove: this.halfmove, fullmove: this.fullmove };
    if (m.flag === 'castleK' || m.flag === 'castleQ') {
      const kTo = m.kingTo != null ? m.kingTo : m.to;
      const rf = m.rookFrom != null ? m.rookFrom : (m.flag === 'castleK' ? m.to + 1 : m.to - 2);
      const rTo = m.rookTo != null ? m.rookTo : (m.flag === 'castleK' ? m.to - 1 : m.to + 1);
      b[m.from] = null; b[rf] = null;
      b[kTo] = m.piece; b[rTo] = color + 'R';
    } else {
      b[m.to] = m.promotion ? color + m.promotion : m.piece;
      b[m.from] = null;
      if (m.flag === 'ep') b[m.to + (color === 'w' ? 8 : -8)] = null;
    }
    this.ep = m.flag === 'double' ? (m.from + m.to) / 2 : -1;
    if (m.piece[1] === 'K') { this.castling[color + 'K'] = false; this.castling[color + 'Q'] = false; }
    const cr = this.castleRook || {};
    for (const sq of [m.from, m.to]) {
      for (const key of ['wK', 'wQ', 'bK', 'bQ']) if (cr[key] === sq) this.castling[key] = false;
    }
    this.halfmove = m.piece[1] === 'P' || m.captured ? 0 : this.halfmove + 1;
    if (color === 'b') this.fullmove++;
    this.turn = opposite(color);
    return undo;
  }

  _undo(u) {
    const m = u.m, b = this.board, color = m.piece[0];
    if (m.flag === 'castleK' || m.flag === 'castleQ') {
      const kTo = m.kingTo != null ? m.kingTo : m.to;
      const rf = m.rookFrom != null ? m.rookFrom : (m.flag === 'castleK' ? m.to + 1 : m.to - 2);
      const rTo = m.rookTo != null ? m.rookTo : (m.flag === 'castleK' ? m.to - 1 : m.to + 1);
      b[kTo] = null; b[rTo] = null;
      b[m.from] = m.piece; b[rf] = color + 'R';
    } else {
      b[m.from] = m.piece;
      if (m.flag === 'ep') {
        b[m.to] = null;
        b[m.to + (color === 'w' ? 8 : -8)] = m.captured;
      } else {
        b[m.to] = m.captured || null;
      }
    }
    this.castling = u.castling;
    this.ep = u.ep;
    this.halfmove = u.halfmove;
    this.fullmove = u.fullmove;
    this.turn = color;
  }

  _san(m, legal) {
    if (m.flag === 'castleK') return 'O-O';
    if (m.flag === 'castleQ') return 'O-O-O';
    const type = m.piece[1];
    let s = '';
    if (type === 'P') {
      if (m.captured) s = FILES[m.from & 7] + 'x';
      s += sqName(m.to);
      if (m.promotion) s += '=' + m.promotion;
      return s;
    }
    s = type;
    const others = legal.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
    if (others.length) {
      const sameFile = others.some(o => (o.from & 7) === (m.from & 7));
      const sameRank = others.some(o => (o.from >> 3) === (m.from >> 3));
      if (!sameFile) s += FILES[m.from & 7];
      else if (!sameRank) s += 8 - (m.from >> 3);
      else s += sqName(m.from);
    }
    if (m.captured) s += 'x';
    return s + sqName(m.to);
  }

  // Đi một nước hợp lệ: {from, to, promotion?}. Trả về nước đi đầy đủ hoặc null.
  move({ from, to, promotion }) {
    const legal = this.legalMoves();
    // Cờ 960: kéo Vua tới ô đích (c/g) thay vì lên Xe cũng là nhập thành, nếu ô đó không phải một nước Vua thường
    const m = legal.find(x => x.from === from && x.to === to && (x.promotion || null) === (promotion || null))
      || (this.c960 ? legal.find(x => x.from === from && x.kingTo === to && x.kingTo !== x.from) : null);
    if (!m) return null;
    let san = this._san(m, legal);
    const undo = this._apply(m);
    if (this.inCheck()) san += this.legalMoves().length ? '+' : '#';
    this.history.push({ move: m, undo, san });
    const k = this.key();
    this.rep[k] = (this.rep[k] || 0) + 1;
    return m;
  }

  undo() {
    const h = this.history.pop();
    if (!h) return null;
    this.rep[this.key()]--;
    this._undo(h.undo);
    return h.move;
  }

  insufficientMaterial() {
    const pieces = [];
    this.board.forEach((p, i) => { if (p && p[1] !== 'K') pieces.push([p, i]); });
    if (pieces.length === 0) return true;
    if (pieces.length === 1 && (pieces[0][0][1] === 'N' || pieces[0][0][1] === 'B')) return true;
    // Chỉ còn Tượng và tất cả cùng màu ô (ví dụ Vua + Tượng đấu Vua + Tượng cùng màu ô): không thể chiếu hết
    const shade = i => ((i >> 3) + (i & 7)) % 2;
    return pieces.every(([p, i]) => p[1] === 'B' && shade(i) === shade(pieces[0][1]));
  }

  // 'playing' | 'checkmate' | 'stalemate' | 'fifty' | 'repetition' | 'insufficient'
  status() {
    if (this.legalMoves().length === 0) return this.inCheck() ? 'checkmate' : 'stalemate';
    if (this.halfmove >= 100) return 'fifty';
    if (this.rep[this.key()] >= 3) return 'repetition';
    if (this.insufficientMaterial()) return 'insufficient';
    return 'playing';
  }

  isGameOver() { return this.status() !== 'playing'; }
}

if (typeof module !== 'undefined') module.exports = { Chess, sqName, sqIndex, opposite };
