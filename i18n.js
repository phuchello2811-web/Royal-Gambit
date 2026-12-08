// Đa ngôn ngữ: Tiếng Việt (gốc), English và 19 ngôn ngữ khác (中文, हिन्दी, Español, العربية, Français, বাংলা, Português,
// Русский, Bahasa Indonesia, اردو, Deutsch, 日本語, Naijá, मराठी, తెలుగు, Kiswahili, Hausa, Türkçe, پنجابی).
//
// Ngôn ngữ khác tiếng Việt / tiếng Anh đi qua tiếng Anh làm trung gian: câu tiếng Việt → bản tiếng Anh (EN, TPL, nội dung)
// → gói dịch lang/<mã>.js, khoá bằng mã băm FNV-1a của câu tiếng Anh. Gói chỉ được tải khi người dùng chọn ngôn ngữ đó;
// câu chưa có trong gói thì hiện tiếng Anh. Tiếng Ả Rập, Urdu và Punjabi Shahmukhi viết từ phải sang trái.
//
// Cách hoạt động: toàn bộ giao diện viết bằng tiếng Việt như cũ. Khi chọn English, một MutationObserver theo dõi
// mọi chữ xuất hiện trên trang (kể cả chữ do JavaScript tạo sau này) và đổi sang tiếng Anh theo:
//   1. EN: bảng dịch nguyên câu (khớp chính xác, bỏ khoảng trắng đầu/cuối);
//   2. TPL: mẫu câu có biến, viết {0}, {1}… ở chỗ thay đổi; phần biến cũng được dịch nếu có trong EN;
//   3. câu ghép bằng " · " được tách ra dịch từng đoạn.
// Câu chưa có bản dịch thì giữ nguyên tiếng Việt. Thêm bản dịch: thêm một dòng vào EN hoặc TPL.
// Nội dung 159 bài Học cờ (lessons.js, 20 phần) có bản tiếng Anh trong lessons-en.js.

const I18N = (() => {
  const KEY = 'rg-lang';
  const LANGS = [['vi', 'Tiếng Việt'], ['en', 'English'], ['zh', '中文'], ['hi', 'हिन्दी'], ['es', 'Español'], ['ar', 'العربية'],
    ['fr', 'Français'], ['bn', 'বাংলা'], ['pt', 'Português'], ['ru', 'Русский'], ['id', 'Bahasa Indonesia'],
    ['ur', 'اردو'], ['de', 'Deutsch'], ['ja', '日本語'], ['pcm', 'Naijá'], ['mr', 'मराठी'],
    ['te', 'తెలుగు'], ['sw', 'Kiswahili'], ['ha', 'Hausa'], ['tr', 'Türkçe'], ['pnb', 'پنجابی (شاہ مکھی)']];
  const CODES = LANGS.map(l => l[0]);
  const RTL = new Set(['ar', 'ur', 'pnb']);
  const LOCALE = { vi: 'vi-VN', en: 'en-GB', zh: 'zh-CN', hi: 'hi-IN', es: 'es-ES', ar: 'ar', fr: 'fr-FR', bn: 'bn-BD', pt: 'pt-BR', ru: 'ru-RU', id: 'id-ID',
    ur: 'ur-PK', de: 'de-DE', ja: 'ja-JP', pcm: 'pcm-NG', mr: 'mr-IN', te: 'te-IN', sw: 'sw-KE', ha: 'ha-Latn-NG', tr: 'tr-TR', pnb: 'pa-Arab-PK' };
  // Tên ngôn ngữ bằng tiếng Việt, dùng trong lời dặn gửi trợ lý AI ("Trả lời bằng …")
  const VI_NAME = { vi: 'tiếng Việt', en: 'tiếng Anh', zh: 'tiếng Trung (giản thể)', hi: 'tiếng Hindi', es: 'tiếng Tây Ban Nha', ar: 'tiếng Ả Rập',
    fr: 'tiếng Pháp', bn: 'tiếng Bengal', pt: 'tiếng Bồ Đào Nha', ru: 'tiếng Nga', id: 'tiếng Indonesia',
    ur: 'tiếng Urdu', de: 'tiếng Đức', ja: 'tiếng Nhật', pcm: 'tiếng Pidgin Nigeria', mr: 'tiếng Marathi',
    te: 'tiếng Telugu', sw: 'tiếng Swahili', ha: 'tiếng Hausa (chữ Latinh)', tr: 'tiếng Thổ Nhĩ Kỳ', pnb: 'tiếng Punjabi Tây (chữ Shahmukhi)' };
  const PACK_V = 6;     // đổi khi sửa các tệp lang/*.js
  const PACKS = {};     // mã ngôn ngữ → { mã băm câu tiếng Anh: bản dịch }
  let lang = 'vi';
  try { const s = localStorage.getItem(KEY); if (CODES.includes(s)) lang = s; } catch {}
  try { // ?lang=xx trên địa chỉ trang: mở thẳng bằng ngôn ngữ đó
    const q = new URLSearchParams(location.search).get('lang');
    if (CODES.includes(q)) { lang = q; try { localStorage.setItem(KEY, q); } catch {} }
  } catch {}

  // FNV-1a 32 bit trên từng đơn vị UTF-16 (khớp với công cụ tạo gói dịch)
  const hkey = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
  // Câu tiếng Anh → ngôn ngữ đang chọn
  function out(en) {
    if (lang === 'en' || lang === 'vi' || typeof en !== 'string') return en;
    const p = PACKS[lang];
    if (!p) return en;
    const v = p[hkey(en.normalize('NFC'))];
    return v != null ? v : en;
  }

  const EN = {
    // ----- Điều hướng & chung -----
    'Chơi': 'Play', 'Học cờ': 'Learn', 'Thư viện': 'Library', 'Câu đố': 'Puzzles', 'Nhật ký': 'History',
    'Online': 'Online', 'Contest': 'Contest', 'Rank': 'Rank',
    'Xếp hạng': 'Leaderboard', 'Bảng điểm': 'Standings', 'Đóng': 'Close', 'Tải lại': 'Reload',
    'Quay lại': 'Back', 'Hủy': 'Cancel', 'Tạo': 'Create', 'Đồng ý': 'Accept', 'Từ chối': 'Decline',
    'Bạn': 'You', 'Máy': 'Computer', 'Trắng': 'White', 'Đen': 'Black', 'Ngẫu nhiên': 'Random',
    'Dễ': 'Easy', 'Trung bình': 'Medium', 'Khó': 'Hard', 'Đang tải…': 'Loading…', 'Đang diễn ra': 'Live',
    'Viết bằng HTML, CSS và JavaScript thuần · Quân cờ: cburnett (Colin M.L. Burnett, GPLv2+)': 'Built with plain HTML, CSS and JavaScript · Pieces: cburnett (Colin M.L. Burnett, GPLv2+)',
    'Rank và Elo của bạn': 'Your rank and Elo', 'Trang hồ sơ của bạn': 'Your profile',
    'Thiếu file mới: hãy thay đủ index.html, app.js, profile.js, online.js, contest.js, lessons.js, learn.js, sound.js, style.css rồi bấm Ctrl+F5': 'Some files are out of date: replace index.html, app.js, profile.js, online.js, contest.js, lessons.js, learn.js, sound.js, style.css and press Ctrl+F5',
    'Ngôn ngữ': 'Language',
    // ----- Nhật ký (v15) -----
    'Tự lưu sau mỗi ván · xem lại từng nước · phân tích · tải PGN': 'Saved after every game · replay move by move · analyse · download PGN',
    'ván đã lưu': 'saved games', 'tỉ lệ thắng': 'win rate', 'độ chính xác TB': 'avg accuracy', 'Elo 20 ván gần nhất': 'Elo, last 20 games',
    'Mọi chế độ': 'All modes', 'Đấu máy': 'Vs computer', 'Xem lại': 'Replay', 'Phân tích': 'Analyse', 'Hôm qua': 'Yesterday',
    'Tải PGN các ván đang lọc': 'Download PGN of filtered games', 'Tìm đối thủ, chế độ…': 'Search opponent, mode…', 'Tìm ván': 'Search games',
    'Chế độ': 'Mode', 'Xem lại trên bàn cờ': 'Replay on the board', 'Xóa ván này': 'Delete this game', 'Không có ván nào khớp bộ lọc.': 'No games match the filter.',
    'Chấm từng nước bằng Stockfish, thêm nước hớ vào Sổ luyện lỗi': 'Grade every move with Stockfish and add blunders to the Mistake Notebook',
    'Không đọc được PGN của ván này.': 'Could not read this game\'s PGN.', 'Không phân tích được ván này.': 'Could not analyse this game.',
    'Không có ván nào để tải.': 'No games to download.', 'Đã tải ván · dùng nút Nước trước / Nước sau hoặc phím ← → để xem từng nước': 'Game loaded · use Previous / Next move or ← → to step through it',
    'cầm Trắng': 'played White', 'cầm Đen': 'played Black',
    // ----- Bảng xếp hạng (v15) -----
    'Huy chương': 'Medals', 'Vị trí của bạn': 'Your position', 'Tổng': 'Total', 'dẫn đầu bảng!': 'top of the board!',
    'Tổng huy chương Contest · xếp theo Vàng, rồi Bạc, rồi Đồng': 'Contest medal table · sorted by gold, then silver, then bronze',
    'Toàn thế giới · 100 người Elo cao nhất · tính cả ván đấu máy': 'Worldwide · top 100 by Elo · includes games vs computer',
    'Toàn thế giới · xếp theo exp rank (chỉ ván Online)': 'Worldwide · sorted by rank exp (online games only)',
    'Chưa có ai giành huy chương. Contest đầu tiên đang chờ bạn!': 'Nobody has won a medal yet. The first contest is waiting for you!',
    'vài huy chương': 'a few medals', 'Vàng ': 'Gold ',
    // ----- Contest (v15) -----
    'Của tôi': 'Mine', 'người tham gia': 'players', 'ván đã đấu': 'games played', 'thời lượng': 'duration', 'vô địch': 'champion', 'đang dẫn đầu': 'leading',
    'Thành tích của bạn': 'Your result', 'Thêm vào lịch': 'Add to calendar', 'Sao chép link': 'Copy link', 'Sửa': 'Edit', 'Sửa contest': 'Edit contest',
    'Lưu thay đổi': 'Save changes', 'Tạo contest mới': 'New contest', 'Tạo contest': 'Create contest', 'Đã sao chép link contest': 'Contest link copied',
    'Bạn đã tham gia': 'You took part', 'Bạn đã đăng ký ✓': 'You are registered ✓', 'Không có contest nào ở mục này.': 'No contests in this section.',
    'Contest đã bắt đầu: chỉ sửa được tên và mô tả.': 'The contest has started: only the name and description can be edited.', 'Đã lưu thay đổi.': 'Changes saved.',
    'Contest đã bắt đầu nên không đổi được giờ.': 'The contest has started, so its time cannot change.', 'Contest này không còn tồn tại.': 'This contest no longer exists.',
    // ----- Quản trị (v15) -----
    'Thông báo toàn web': 'Site announcement', 'Bị mute': 'Muted', 'Vai trò': 'Role', 'Tên A–Z': 'Name A–Z', 'Elo cao nhất': 'Highest Elo',
    'Exp cao nhất': 'Highest exp', 'Nhiều ván nhất': 'Most games', 'Hoạt động gần đây': 'Recently active', 'Có danh hiệu': 'Titled', 'Chưa chơi Online': 'No online games',
    'Danh hiệu': 'Title', 'Sắp xếp': 'Sort', 'Xem hồ sơ': 'View profile', 'Vĩnh viễn': 'Permanent', 'vĩnh viễn': 'permanent', 'Lý do (không bắt buộc)': 'Reason (optional)',
    'Hoạt động 7 ngày': 'Active (7 days)', 'Mute': 'Mute', 'Mute chat': 'Mute chat',
    'Tải danh sách người chơi (CSV, mở được bằng Excel)': 'Download the player list (CSV, opens in Excel)',
    'Chủ web cấp / thu hồi quyền admin và danh hiệu. Admin có bảng phân tích Stockfish 19 (ván vẫn tính Elo và rank; Gợi ý thì ai dùng cũng không tính Elo) và có thể': 'The owner grants / revokes admin rights and titles. Admins get the Stockfish 19 analysis panel (games stay rated; Hint makes any game unrated) and can',
    'người chơi nói tục. Cần luật Firebase có mục': 'abusive players. Requires Firebase rules with the',
    'Thông báo hiện thành một thanh ở đầu trang cho mọi người chơi (kể cả khách chưa đăng nhập vào ván). Người chơi có thể tắt thanh này; thông báo mới sẽ hiện lại.': 'The announcement appears as a bar at the top of the page for every player. Players can dismiss it; a new announcement shows again.',
    'Nội dung (tối đa 300 ký tự)': 'Message (max 300 characters)', 'Kiểu thông báo': 'Type', 'Thông tin': 'Info', 'Sự kiện': 'Event', 'Cảnh báo': 'Warning',
    'Tự ẩn sau': 'Hide automatically after', 'Không tự ẩn': 'Never', 'Đăng thông báo': 'Post announcement', 'Gỡ thông báo': 'Remove announcement',
    'Hiện không có thông báo nào.': 'No announcement right now.', 'Nội dung thông báo quá ngắn.': 'The message is too short.',
    'Đã đăng thông báo cho mọi người chơi.': 'Announcement posted for every player.', 'Đã gỡ thông báo.': 'Announcement removed.', 'Gỡ thông báo đang hiện?': 'Remove the current announcement?',
    'Máy chủ từ chối: hãy dán luật Firebase mới (có mục "announce") rồi bấm Publish.': 'Denied by the server: paste the new Firebase rules (with "announce") and press Publish.',
    'Ẩn thông báo này': 'Hide this announcement',
    'Ví dụ: Tối thứ Sáu 20:00 có contest Blitz, đăng ký ngay trong tab Contest!': 'E.g. Blitz contest on Friday at 20:00 — register in the Contest tab!', '1 nước': '1 move', '1 thế cờ đến hạn ôn hôm nay': '1 position due today', '1 ván': '1 game', 'Chuỗi ngày học': 'Study streak', 'Hôm nay': 'Today', 'Số ngày liên tiếp giải câu đố hôm nay': 'Days in a row solving the daily puzzle',
    'Giải không sai, không gợi ý': 'Solved with no mistakes and no hints', 'Nước hớ: mất ≥30% cơ hội thắng': 'Blunder: loses ≥30% winning chances',
    'Nước sai: mất ≥20% cơ hội thắng': 'Mistake: loses ≥20% winning chances', 'Thiếu chính xác: mất ≥10% cơ hội thắng': 'Inaccuracy: loses ≥10% winning chances',
    'Thời gian hết': 'Time is up', 'Ngôn ngữ / Language': 'Language / Ngôn ngữ',
    'Nội dung các bài Học cờ hiện chỉ có tiếng Việt. Giao diện vẫn hiển thị tiếng Anh.': 'Lesson content is currently available in Vietnamese only. The rest of the interface is in English.',

    // ----- Bàn cờ & bảng điều khiển -----
    'Bàn cờ': 'Board', 'Đánh giá thế cờ (ước lượng)': 'Position evaluation (estimate)',
    'Đấu với máy': 'Vs computer', '2 người cùng máy': '2 players, 1 device', 'Bạn cầm': 'You play',
    'Thời gian': 'Time', 'Đấu với máy – cầm Trắng': 'Vs computer – play White', 'Đấu với máy – cầm Đen': 'Vs computer – play Black',
    'Dễ · 800': 'Easy · 800', 'Trung bình · 1200': 'Medium · 1200', 'Khó · 1600': 'Hard · 1600', 'Stockfish 19 · 3200': 'Stockfish 19 · 3200',
    'Không giới hạn': 'Unlimited', 'Không giới hạn thời gian': 'Unlimited time', 'không giới hạn thời gian': 'unlimited time',
    '1 phút': '1 min', '5 phút': '5 min', '10 phút': '10 min', '30 phút': '30 min',
    'Bắt đầu ván': 'Start game', 'Bấm "Bắt đầu ván" để bắt đầu': 'Press "Start game" to begin', 'Ván mới': 'New game', 'Đi lại': 'Undo', 'Đi tiếp': 'Redo', 'Gợi ý': 'Hint',
    'Xoay': 'Flip', 'Xin thua': 'Resign', 'Âm': 'Sound', 'Đánh giá': 'Eval',
    'Đi lại (Z)': 'Undo (Z)', 'Đi tiếp (Y)': 'Redo (Y)', 'Gợi ý (H)': 'Hint (H)', 'Xoay bàn (F)': 'Flip board (F)',
    'Bật/tắt âm thanh': 'Toggle sound', 'Bật/tắt thanh đánh giá': 'Toggle evaluation bar', 'Sao chép PGN': 'Copy PGN',
    'Xoay bàn': 'Flip board', 'Biên bản': 'Moves', 'Chưa có nước đi nào': 'No moves yet', 'Chưa có nước đi': 'No moves yet',
    'Đang xem lại · bấm «Live» hoặc đi nước mới để về ván hiện tại': 'Reviewing · press «Live» or make a move to return to the game',
    'Sao chép PGN để phân tích ở web khác': 'Copy PGN to analyse elsewhere', 'Sao chép FEN thế cờ hiện tại': 'Copy FEN of the current position',
    'Đầu ván': 'Start', 'Nước trước': 'Previous move', 'Về hiện tại': 'Back to live', 'Nước sau': 'Next move', 'Cuối ván': 'End',
    'Tốt Con': 'Little Pawn', 'Mã Chiến': 'War Knight', 'Hậu Đen': 'Black Queen',
    'Mới tập chơi, hay đi nước ngẫu hứng': 'Just learning, plays on a whim', 'Biết chiến thuật, ít khi bỏ quân': 'Knows tactics, rarely hangs pieces',
    'Stockfish mạnh, hiếm khi sai': 'Strong Stockfish, rarely errs', 'Toàn lực Stockfish 19, gần như bất bại': 'Full-strength Stockfish 19, almost unbeatable', '· ván tập': '· practice game',
    'Máy đang suy nghĩ': 'Computer is thinking', '– đang bị chiếu!': '– in check!', 'Hòa –': 'Draw –',
    'Chiếu hết': 'Checkmate', 'Hết nước đi (pat)': 'Stalemate', 'Luật 50 nước': '50-move rule',
    'Lặp lại thế cờ 3 lần': 'Threefold repetition', 'Không đủ quân để chiếu hết': 'Insufficient material',
    'Dùng Gợi ý thì ván này sẽ không tính Elo. Tiếp tục?': 'Using a hint makes this game unrated. Continue?',
    'Đang tính gợi ý (Stockfish 16)…': 'Calculating hint (Stockfish 16)…', 'Gợi ý đã sẵn sàng': 'Hint ready', 'Không tính được gợi ý': 'Could not compute a hint',
    'Bỏ ván giữa chừng sẽ bị tính thua và mất Elo. Tiếp tục?': 'Abandoning the game counts as a loss and costs Elo. Continue?',
    'Ván tập từ Thư viện · không tính Elo': 'Library practice game · unrated', '2 người cùng máy không tính Elo': '2-player games are unrated',
    'Ván này không tính Elo vì đã dùng Đi lại': 'This game is unrated because Undo was used',
    'Ván này không tính Elo vì đã dùng Gợi ý / Đi lại': 'This game is unrated because Hint / Undo was used',
    'Đi lại thì ván này sẽ không tính Elo. Tiếp tục?': 'Undoing makes this game unrated. Continue?',
    'Bạn chắc chắn muốn xin thua?': 'Are you sure you want to resign?', 'Ván tập từ Thư viện không tính Elo': 'Library practice games are unrated',
    'Ván tập từ Thư viện không tính Elo.': 'Library practice games are unrated.',
    'Ván có dùng Đi lại nên không tính Elo': 'Undo was used, so the game is unrated',
    'Ván có dùng Gợi ý / Đi lại nên không tính Elo': 'Hint / Undo was used, so the game is unrated',
    'Ván quá ngắn nên không tính rank và Elo': 'Game too short to count for rank and Elo', 'Ván quá ngắn nên không tính Elo': 'Game too short to count for Elo',
    'Người chơi Trắng': 'White player', 'Người chơi Đen': 'Black player', '2 người': '2 players', 'Ván tập từ Thư viện': 'Library practice',
    'Tắt âm thanh': 'Mute sound', 'Bật âm thanh': 'Turn sound on', 'Đã bật âm': 'Sound on', 'Đã tắt âm': 'Sound off',
    'Ẩn thanh đánh giá': 'Evaluation bar hidden', 'Hiện thanh đánh giá': 'Evaluation bar shown',
    'Đã sao chép': 'Copied', 'Không sao chép được — hãy thử lại': 'Could not copy — try again', 'Đã sao chép PGN': 'PGN copied', 'Đã sao chép FEN': 'FEN copied',
    'Phong cấp tốt thành': 'Promote pawn to', 'Rời phòng giữa ván sẽ bị tính thua. Tiếp tục?': 'Leaving mid-game counts as a loss. Continue?',
    'Đang giải câu đố: dùng nút Gợi ý hoặc Đáp án trong khung câu đố.': 'Solving a puzzle: use the Hint or Solution buttons in the puzzle panel.',
    'Chỉ mời được ván mới khi ván hiện tại đã kết thúc.': 'You can only offer a new game once the current one has ended.',
    // ----- Nhật ký: nhập ván, kết quả ván 2 người; bàn cờ 3D; tự lưu ván -----
    'Chưa có contest nào. Hãy bấm "Tạo contest" ở trên.': 'No contests yet. Press "Create contest" above.', 'Chưa có contest nào.': 'No contests yet.',
    'Không kết nối được máy chủ trung gian (mạng yếu hoặc máy chủ đang quá tải). Hãy thử lại sau ít phút.': 'Could not reach the relay server (weak connection or the server is busy). Please try again in a few minutes.',
    'Đang đồng bộ với tài khoản…': 'Syncing with your account…',
    'Đã đồng bộ với tài khoản: xem được trên mọi máy bạn đăng nhập': 'Synced with your account: available on every device you sign in on',
    'Nhật ký được đồng bộ với tài khoản': 'Your history is synced with your account',
    'Chưa đồng bộ được: máy chủ chưa cho lưu nhật ký. Chủ web cần dán lại firebase-rules.json (có mục "history") rồi bấm Publish.': 'Not synced: the server does not allow saving history yet. The site owner needs to paste the new firebase-rules.json (with "history") and press Publish.',
    'Chưa đồng bộ được (mất mạng). Ván vẫn lưu trên máy này và sẽ đồng bộ lại sau.': 'Not synced (offline). Games are kept on this device and will sync later.',
    'Chưa đồng bộ được, sẽ thử lại sau.': 'Not synced yet, will retry later.',
    // ----- Đăng nhập Google, chế độ khách, thông báo Gmail -----
    'Đăng nhập bằng Google': 'Sign in with Google', 'Chơi với tư cách khách': 'Play as a guest',
    'Khách: đấu máy, 2 người, câu đố, học cờ. Không có rank / Elo, không chơi Online, không tham gia contest.': 'Guests can play the computer, 2-player games, puzzles and lessons. No rank / Elo, no online play, no contests.',
    'Chào bạn! Hãy chọn tên hiển thị cho tài khoản Google này. Tên hiện trên bảng xếp hạng và không đổi được.': 'Welcome! Choose a display name for this Google account. It appears on the leaderboard and cannot be changed.',
    'Tên hiển thị': 'Display name', 'Vào chơi': 'Start playing', 'Dùng tài khoản khác': 'Use another account',
    'Gửi thông báo về Gmail (thông báo toàn web, contest mới, contest đã đăng ký sắp bắt đầu)': 'Email notifications to Gmail (site announcements, new contests, registered contests about to start)',
    'Đăng nhập bằng Google để nhận thông báo qua Gmail.': 'Sign in with Google to receive notifications by Gmail.',
    'Đã tắt thông báo qua Gmail': 'Gmail notifications turned off', 'Không lưu được, kiểm tra mạng rồi thử lại.': 'Could not save, check your connection and try again.',
    'Máy chủ chưa cho lưu: chủ web cần dán lại firebase-rules.json (có mục "notify") rồi bấm Publish.': 'Not allowed by the server yet: the site owner needs to paste the new firebase-rules.json (with "notify") and press Publish.',
    'Chế độ khách: không tính Elo, không xếp hạng · đăng nhập để có Elo và rank': 'Guest mode: unrated, no ranking · sign in to get Elo and rank',
    'Chế độ khách không tính Elo': 'Guest games are unrated', 'Chế độ khách': 'Guest mode', 'Bạn đang chơi với tư cách khách': 'You are playing as a guest',
    'Đăng nhập (hoặc dùng Google) để có rank, Elo, chơi Online, tham gia contest và đồng bộ nhật ký giữa các máy.': 'Sign in (or use Google) to get a rank and Elo, play online, join contests and sync your history across devices.',
    'Đăng nhập / Đăng ký': 'Sign in / Sign up', 'Đăng nhập để tham gia contest': 'Sign in to join contests', 'Chế độ khách không tham gia contest được.': 'Guests cannot join contests.',
    'Link mời là ván Online: hãy đăng nhập để vào phòng.': 'This invite is for an online game: please sign in to join the room.',
    'chơi Online': 'play online', 'tham gia contest': 'join contests', 'có hồ sơ, rank và Elo': 'have a profile, rank and Elo',
    'Máy chủ chưa bật cách đăng nhập này (Firebase Console › Authentication › Sign-in method, xem README).': 'This sign-in method is not enabled on the server (Firebase Console › Authentication › Sign-in method, see README).',
    'Trình duyệt đã chặn cửa sổ đăng nhập Google. Hãy cho phép cửa sổ bật lên rồi thử lại.': 'The browser blocked the Google sign-in window. Allow pop-ups and try again.',
    'Tên miền của web chưa được thêm vào Firebase (Authentication › Settings › Authorized domains).': 'This site\'s domain is not added in Firebase (Authentication › Settings › Authorized domains).',
    'Phiên đăng nhập đã hết, hãy đăng nhập lại.': 'Your session expired, please sign in again.', 'Đăng nhập bằng Google cần cấu hình Firebase (xem README).': 'Google sign-in requires Firebase to be configured (see README).',
    'hoặc': 'or',
    'Bấm để đồng bộ ngay': 'Tap to sync now',
    'Đang tìm nước gợi ý…': 'Finding a hint…', 'ván tập': 'practice game', 'vừa xong': 'just now',
    'hết nước đi (pat)': 'stalemate', 'không đủ quân để chiếu hết': 'insufficient material', 'lặp lại thế cờ 3 lần': 'threefold repetition', 'luật 50 nước': '50-move rule',
    'Trắng thắng': 'White won', 'Đen thắng': 'Black won', 'Ván nhập': 'Imported', 'Nhập PGN': 'Import PGN',
    'Dán PGN / FEN từ chess.com, lichess… để phân tích': 'Paste a PGN / FEN from chess.com, lichess… to analyse',
    'Dán PGN của một ván (từ chess.com, lichess…) hoặc một thế cờ FEN': 'Paste the PGN of a game (from chess.com, lichess…) or a FEN position',
    'Không (chỉ phân tích)': 'Neither (analysis only)', 'Nhập & phân tích': 'Import & analyse', 'Xóa ván này khỏi nhật ký?': 'Delete this game from your history?',
    'Hãy dán PGN của một ván hoặc một thế cờ FEN.': 'Paste the PGN of a game or a FEN position.',
    'FEN không hợp lệ (kiểm tra số ô mỗi hàng, Vua của hai bên…).': 'Invalid FEN (check the squares per rank, both kings…).',
    'Thẻ [FEN] trong PGN không hợp lệ.': 'The [FEN] tag in the PGN is invalid.', 'Không tìm thấy nước đi nào trong PGN.': 'No moves found in the PGN.',
    'Không lưu được ván này.': 'Could not save this game.', 'Có lỗi khi nhập ván, thử lại.': 'Something went wrong importing the game, try again.',
    'Đã nhập ván nhưng không phân tích được (chưa tải được Stockfish).': 'Game imported but could not be analysed (Stockfish failed to load).',
    'Đã đặt thế cờ lên bàn (2 người) · có thể đi tiếp, xoay bàn, sao chép FEN': 'Position set up on the board (2 players) · play on, flip, copy FEN',
    'Bàn cờ nổi 3D (ánh sáng, bóng đổ, quân nhấc lên)': '3D raised board (lighting, shadows, lifted pieces)',
    'Góc nhìn bàn cờ': 'Board view',
    '1 biến': '1 line', '3 biến': '3 lines', '5 biến': '5 lines', 'Đe doạ': 'Threat', 'đang tính…': 'calculating…',
    'Đối thủ đang doạ đi nước gì (mũi tên đỏ)': 'What your opponent is threatening (red arrow)',
    'Stockfish tuỳ chỉnh': 'Custom Stockfish', 'Tự chọn Elo 1350–3190 · có tính Elo': 'Pick its Elo 1350–3190 · rated',
    'Elo tuỳ chỉnh': 'Custom Elo', 'Elo của máy': 'Computer Elo', 
    'Ván này chưa có bản phân tích': 'This game has not been analysed yet', 'Đã tải và sao chép PGN có chú thích': 'Annotated PGN downloaded and copied',
    'Tải PGN kèm điểm Stockfish và ký hiệu !! ?! ?? từng nước': 'Download PGN with Stockfish evals and !! ?! ?? marks',
    'Stockfish 19 đang phân tích từng nước của ván (độ sâu 22)…': 'Stockfish 19 is analysing every move of the game (depth 22)…',
    'Thời gian mỗi bên': 'Time per side',
    'không giới hạn thời gian': 'unlimited time', '1 phút': '1 minute', '3 phút + 2 giây': '3 min + 2 sec', '15 phút + 10 giây': '15 min + 10 sec', 'Hết giờ': 'Timeout', 'Tự ghép với người chọn cùng thời gian · màu quân ngẫu nhiên · tính rank và Elo': 'Matched with players who picked the same time · random colours · counts for rank and Elo',
    '3 phút + 2 giây mỗi nước': '3 minutes + 2 seconds per move', '15 phút + 10 giây mỗi nước': '15 minutes + 10 seconds per move', '5 phút': '5 minutes', '10 phút': '10 minutes',
    'Bạn hết giờ – Bạn thua': 'You ran out of time – you lost', 'Đối thủ hết giờ – Bạn thắng': 'Your opponent ran out of time – you won',
    'Bạn hết giờ nhưng đối thủ không đủ quân chiếu hết – Hòa': 'You ran out of time but your opponent cannot checkmate – draw',
    'Đối thủ hết giờ nhưng bạn không đủ quân chiếu hết – Hòa': 'Your opponent ran out of time but you cannot checkmate – draw',
    'Hết giờ, bên còn giờ không đủ quân chiếu hết': 'Timeout vs insufficient material', 'Đối thủ hết giờ': 'Opponent ran out of time',
    'Bạn đã hết giờ.': 'You ran out of time.', 'Đối thủ đã hết giờ.': 'Your opponent ran out of time.',
    'Tạm tắt khi đang giải câu đố.': 'Paused while solving a puzzle.', 'Tạm ẩn trong ván đấu máy tính Elo.': 'Hidden during a rated game against the computer.',
    'Vẫn phân tích (ván không tính Elo)': 'Analyse anyway (game becomes unrated)', 'Ván hòa': 'Draw', 'Đang tính…': 'Calculating…',
    'Bật/tắt phân tích (A)': 'Toggle analysis (A)', 'Bật phân tích thì ván này sẽ không tính Elo. Tiếp tục?': 'Turning on analysis makes this game unrated. Continue?',
    'Bật / tắt bảng phân tích Stockfish 19': 'Toggle the Stockfish 19 analysis panel', 'Phẳng': 'Flat', 'Nổi 3D': 'Raised 3D', 'Nghiêng 3D': 'Tilted 3D',
    'Góc nhìn nghiêng 3D (quân đứng trên bàn)': 'Tilted 3D view (pieces stand on the board)',
    // ----- Phân tích ván kiểu chess.com -----
    'Thiên tài': 'Brilliant', 'Tuyệt vời': 'Great', 'Tốt nhất': 'Best', 'Xuất sắc': 'Excellent', 'Nước tốt': 'Good', 'Lý thuyết': 'Book',
    'Thiếu chính xác': 'Inaccuracy', 'Sai lầm': 'Mistake', 'Bỏ lỡ': 'Miss', 'Bắt buộc': 'Forced',
    'là nước thiên tài!': 'is a brilliant move!', 'là nước tuyệt vời: nước duy nhất giữ được thế cờ': 'is a great move: the only move that holds the position',
    'là nước tốt nhất': 'is the best move', 'là nước xuất sắc': 'is an excellent move', 'là nước tốt': 'is a good move',
    'là nước lý thuyết khai cuộc': 'is a book move', 'là nước thiếu chính xác': 'is an inaccuracy', 'là một sai lầm': 'is a mistake',
    'bỏ lỡ cơ hội trừng phạt sai lầm của đối thủ': 'misses the chance to punish the opponent\'s mistake', 'là nước hớ': 'is a blunder',
    'là nước bắt buộc (duy nhất)': 'is forced (the only legal move)', 'Nước tốt nhất:': 'Best move:', 'Phân tích ván': 'Game review',
    'Tắt phân tích': 'Close review', 'Thế xuất phát · bấm Nước sau hoặc phím → để xem từng nước': 'Starting position · press Next move or → to step through the moves',
    'Nước này chưa được phân tích': 'This move has not been analysed', 'Xem lại từng nước': 'Review move by move',
    'Stockfish 19 đang phân tích từng nước của ván…': 'Stockfish 19 is analysing every move of the game…',
    'Bạn không có nước hớ hay sai lầm nào. Rất tốt!': 'You made no blunders or mistakes. Well played!', 'Xem phân tích': 'View review',
    'Xem lại từng nước kèm xếp loại (thiên tài, tốt nhất, nước hớ…)': 'Step through the moves with their classification (brilliant, best, blunder…)',
    'Đã tải ván kèm phân tích · dùng nút Nước trước / Nước sau hoặc phím ← → để xem từng nước': 'Game loaded with its review · use Previous / Next move or ← → to step through it',
    

    // ----- Kết quả & nhận xét -----
    'Hòa!': 'Draw!', 'Bạn thắng!': 'You won!', 'Bạn thua': 'You lost', 'Hòa': 'Draw', 'Thắng': 'Win', 'Thua': 'Loss',
    'Ván contest tiếp theo': 'Next contest game', 'Mời chơi ván mới': 'Offer a rematch', 'Xem bàn cờ': 'View board',
    'Nhận xét ván đấu': 'Game review', 'Chiến thắng': 'Victory', 'Thất bại': 'Defeat', 'Kết thúc sớm': 'Ended early',
    'Ván ngắn': 'Short game', 'Ván dài': 'Long game', 'Ván rất ngắn': 'Very short game', 'Chưa nhập thành': 'No castling',
    'Đã nhập thành': 'Castled', 'Hậu ra sớm': 'Early queen', 'Mất Hậu': 'Queen lost', 'Ăn Hậu': 'Queen won',
    'Nước đáng tiếc': 'Regrettable move', 'Gợi ý:': 'Tip:', 'và': 'and', 'Nước': 'Move',
    'Ván khá ngắn: khai cuộc chưa kịp triển khai hết quân. Cố gắng nhập thành sớm và phát triển Mã/Tượng trước khi tấn công.': 'A fairly short game: the pieces were not fully developed. Castle early and develop knights and bishops before attacking.',
    'Đấu ở mức trung bình về độ dài — hai bên đã qua giai đoạn khai cuộc.': 'A medium-length game — both sides got past the opening.',
    'Bạn chưa nhập thành trong ván này. Nhập thành giúp vua an toàn và đưa Xe vào trận sớm hơn.': 'You did not castle this game. Castling keeps the king safe and brings the rook into play sooner.',
    '). Hậu dễ bị quấy rồi mất nhịp triển khai.': '). An early queen gets harassed and costs development time.',
    'Bạn bị chiếu khá nhiều. Khi bị chiếu, ưu tiên nước an toàn, tránh bỏ quân khi chạy vua.': 'You were checked a lot. When in check, prefer safe moves and avoid dropping pieces while running.',
    'Ưu tiên nhập thành trong 8–12 nước đầu.': 'Aim to castle within the first 8–12 moves.',
    'Triển khai Mã và Tượng trước, Hậu ra sau.': 'Develop knights and bishops first, the queen later.',
    'Chủ động tìm cách mở đường và trao đổi quân khi bị động.': 'When passive, look to open lines and trade pieces.',
    'Khi bị tấn công, kiểm tra tất cả nước chiếu và ô thoát của vua.': 'Under attack, check every checking move and every escape square of your king.',
    'Phát huy thế thắng: khi hơn quân, hãy đơn giản hóa (đổi quân) để vào tàn cuộc.': 'Convert your advantage: when ahead in material, simplify (trade pieces) into an endgame.',
    'Mỗi ván hãy xem lại 1–2 nước then chốt — tiến bộ sẽ rất nhanh.': 'Review 1–2 key moves after every game — you will improve fast.',
    'Ván quá ngắn để nhận xét sâu. Chơi thêm vài nước nữa để có phân tích hữu ích hơn.': 'Too short for a meaningful review. Play a few more moves next time.',
    'Hậu': 'Queen', 'Tượng': 'Bishop', 'Mã': 'Knight', 'Tốt': 'Pawn', 'Xe': 'Rook', 'Vua': 'King',

    // ----- Sổ luyện lỗi -----
    'Huấn luyện viên đang chấm từng nước của bạn…': 'The coach is grading each of your moves…',
    'Không phân tích được ván này (chưa tải được Stockfish).': 'Could not analyse this game (Stockfish failed to load).',
    'Không có nước hớ hay nước sai nào. Rất tốt!': 'No blunders or mistakes. Well played!',
    'Thế cờ trong Sổ luyện lỗi đến hạn ôn': 'Mistake Notebook positions due for review',
    'Sổ luyện lỗi của bạn': 'Your Mistake Notebook', 'Huấn luyện viên riêng': 'Personal coach',
    'Chơi một ván với máy hoặc Online: sau ván, web tự chấm từng nước bằng Stockfish và biến các nước hớ của bạn thành câu đố riêng để ôn lại. Càng chơi, sổ càng sát điểm yếu của bạn.': 'Play a game against the computer or online: afterwards Stockfish grades every move and turns your blunders into personal puzzles to review. The more you play, the better it targets your weak spots.',
    'Hôm nay không còn thế cờ nào đến hạn': 'Nothing due today', 'Đã ôn xong': 'All reviewed', 'Nước hớ': 'Blunder', 'Nước sai': 'Mistake',
    'Hôm nay đã ôn hết sổ luyện lỗi!': 'You have reviewed the whole notebook for today!', 'Đã ôn hết sổ luyện lỗi hôm nay!': 'You have reviewed the whole notebook for today!',
    'Đang kiểm tra nước của bạn…': 'Checking your move…', 'Nước này cũng tốt ngang nước của máy!': 'That move is as good as the engine\'s!',
    'Chưa đủ tốt: nước này vẫn để mất nhiều lợi thế. Thử lại nhé.': 'Not good enough: that still gives away a lot. Try again.',
    'Đã giải, nhưng có sai / dùng gợi ý nên thế cờ sẽ quay lại sau 10 phút.': 'Solved, but with a mistake / hint, so this position will come back in 10 minutes.',
    'Thế cờ tiếp': 'Next position', 'Đã ôn hết hôm nay!': 'All done for today!', 'Xong': 'Done', 'Từ ván của bạn': 'From your games', 'Ván cờ': 'Game',

    // ----- Câu đố -----
    'Câu đố chiến thuật': 'Tactics puzzles', 'Mate ngắn, đòn chĩa, xiên, chiếu mở — luyện mắt cờ': 'Short mates, forks, skewers, discovered checks — train your eye',
    'câu đã giải': 'puzzles solved', 'ngày': 'days', 'hoàn hảo': 'perfect', 'Chủ đề:': 'Theme:', 'Giải ngay': 'Solve now',
    'Tất cả': 'All', 'Chưa giải': 'Unsolved', 'Chiếu hết 1 nước': 'Mate in 1', 'Chiếu hết 2 nước': 'Mate in 2', 'Đòn chiến thuật': 'Tactics',
    'Tìm nước chiếu hết ngay lập tức': 'Find the immediate checkmate', 'Một nước chuẩn bị, máy đáp trả, rồi chiếu hết': 'One quiet move, a reply, then mate',
    'Chĩa đôi, ghim, xiên, chiếu mở, phong cấp': 'Forks, pins, skewers, discovered checks, promotion',
    '🎉 Bạn đã giải hết các câu ở mục này!': '🎉 You have solved every puzzle here!', 'Đáp án': 'Solution', 'Câu khác': 'Another', 'Thoát': 'Exit',
    'Đã thoát câu đố': 'Puzzle closed', 'Tìm nước mạnh nhất.': 'Find the strongest move.', 'Quân cần đi đã được tô sáng.': 'The piece to move is highlighted.',
    'Đây là nước đúng. Máy đang đáp trả…': 'That is the right move. The computer replies…', 'Chính xác! Máy đang đáp trả…': 'Correct! The computer replies…',
    'Tiếp tục: tìm nước mạnh nhất.': 'Keep going: find the strongest move.', 'Hoàn hảo! Giải không sai lần nào.': 'Perfect! Solved without a single mistake.',
    'Hoàn thành câu đố!': 'Puzzle complete!', 'Câu tiếp theo': 'Next puzzle', 'Chưa đúng, thử nước khác.': 'Not quite, try another move.',
    'Giải hoàn hảo': 'Solved perfectly', 'Đã giải': 'Solved', '✓ Đã giải hôm nay · giải lại': '✓ Solved today · solve again',
    'Hàng cuối': 'Back rank', 'Xe và Mã': 'Rook & knight', 'Hậu và Tốt': 'Queen & pawn', 'Hậu và Tượng': 'Queen & bishop', 'Hậu và Mã': 'Queen & knight',
    'Tàn cuộc': 'Endgame', 'Chĩa đôi': 'Fork', 'Xiên': 'Skewer', 'Ghim': 'Pin', 'Chiếu mở': 'Discovered check', 'Phong cấp': 'Promotion',

    // ----- Online -----
    'Tìm trận nhanh': 'Quick match', 'Tự ghép với người đang tìm trận · màu quân ngẫu nhiên · tính rank và Elo': 'Paired with another player who is searching · random colours · rated for rank and Elo',
    'Tìm trận': 'Find match', 'Chơi với bạn bè': 'Play a friend', 'Tạo phòng & lấy link mời': 'Create room & get invite link',
    'hoặc vào phòng của bạn bè': 'or join a friend\'s room', 'Vào phòng': 'Join', 'Mã phòng': 'Room code', 'Link mời': 'Invite link',
    'Đang tìm đối thủ…': 'Looking for an opponent…', 'Đang tìm đối thủ': 'Looking for an opponent',
    'Bạn sẽ vào ván ngay khi có người khác bấm Tìm trận. Rủ bạn bè cùng bấm để gặp nhau nhanh hơn.': 'The game starts as soon as someone else presses Find match. Ask a friend to press it too to meet faster.',
    'Hủy tìm trận': 'Cancel search', 'Mã phòng của bạn': 'Your room code', 'Gửi mã hoặc link cho bạn bè. Ván bắt đầu ngay khi họ vào phòng.': 'Send the code or link to a friend. The game starts as soon as they join.',
    'Sao chép link': 'Copy link', 'Hủy phòng': 'Close room', 'Xin hòa': 'Offer draw', 'Mute chat đối thủ': 'Mute opponent chat', 'Rời phòng': 'Leave room', 'Nhắn tin cho đối thủ…': 'Message your opponent…', 'Tin nhắn': 'Message', 'Gửi': 'Send',
    'Tắt chat đối thủ (chỉ Admin)': 'Mute opponent chat (admin only)', 'Sẵn sàng đấu Online': 'Ready to play online', 'Đang kết nối': 'Connecting',
    'Đang kết nối…': 'Connecting…', 'Đang chờ đối thủ vào phòng…': 'Waiting for your opponent…', 'Đang chờ đối thủ vào phòng': 'Waiting for your opponent',
    'Đang tự ghép cặp contest…': 'Pairing for the contest…', 'Đang tự ghép cặp contest': 'Pairing for the contest',
    'Chiếu hết – Bạn thua': 'Checkmate – you lost', 'Chiếu hết – Bạn thắng': 'Checkmate – you won', 'Đối thủ đã rời phòng': 'Your opponent left',
    'Lượt của bạn': 'Your move', 'Chờ đối thủ đi': 'Waiting for opponent', 'Chờ đối thủ đi…': 'Waiting for opponent…', 'Đối thủ đã rời ván': 'Opponent left the game',
    'Đã sao chép link mời!': 'Invite link copied!', 'Bạn đã xin thua': 'You resigned', 'Bạn xin thua': 'You resigned',
    'Đã gửi lời xin hòa.': 'Draw offer sent.', 'Đã gửi lời mời chơi ván mới.': 'Rematch offer sent.', 'Đối thủ': 'Opponent',
    'Bạn đã bị admin tắt chat (mute). Không gửi được tin nhắn.': 'An admin has muted your chat. You cannot send messages.', 'Bạn đã bị admin tắt chat…': 'An admin has muted your chat…',
    'Đã mute': 'Muted', 'Không tìm thấy tài khoản đối thủ để mute.': 'Could not find the opponent\'s account to mute.',
    'Chỉ admin mới mute được. Cần luật Firebase có mục "mutes".': 'Only admins can mute. The Firebase rules need a "mutes" section.', 'Không mute được, thử lại sau.': 'Could not mute, try again later.',
    'Không tải được thư viện kết nối. Kiểm tra mạng Internet.': 'Could not load the connection library. Check your Internet connection.',
    'Mã phòng gồm 6 ký tự.': 'Room codes have 6 characters.', 'Không tìm thấy phòng. Kiểm tra lại mã phòng.': 'Room not found. Check the code.',
    'Mất kết nối tới máy chủ trung gian.': 'Lost connection to the signalling server.', 'Máy chủ kết nối đang lỗi, thử lại sau.': 'The connection server is having problems, try again later.',
    'Trình duyệt không hỗ trợ WebRTC.': 'This browser does not support WebRTC.', 'Lỗi kết nối:': 'Connection error:', 'Ván này tính điểm Contest.': 'This game counts for the contest.',
    'Bạn đang thi đấu contest này ở một tab hoặc máy khác, nên tab này dừng tự ghép cặp.': 'You are playing this contest in another tab or device, so this tab stopped auto-pairing.',
    'Phòng từ chối kết nối.': 'The room refused the connection.', 'Nhận được nước đi không hợp lệ từ đối thủ.': 'Received an illegal move from the opponent.',
    'Đối thủ xin thua – Bạn thắng': 'Opponent resigned – you won', 'Đối thủ xin thua': 'Opponent resigned', 'Đối thủ đã xin thua.': 'Your opponent resigned.',
    'Hòa – hai bên đồng ý': 'Draw – agreed', 'Hai bên đồng ý hòa': 'Draw by agreement', 'Đối thủ từ chối hòa.': 'Your opponent declined the draw.',
    'Ván contest không chơi lại được, web sẽ tự ghép ván tiếp theo.': 'Contest games cannot be replayed; the next pairing is automatic.',
    'Đối thủ chưa muốn chơi ván mới.': 'Your opponent does not want a rematch yet.', 'Phòng này đã đủ 2 người.': 'This room is full.',
    'Đối thủ đã rời phòng.': 'Your opponent left the room.', 'Kết nối bị đóng.': 'Connection closed.',
    'Không nối được với đối thủ: mạng của một trong hai bên chặn kết nối trực tiếp (hay gặp ở 4G, Wi-Fi trường / công ty). Hãy thử lại hoặc đổi sang mạng khác.': "Could not reach your opponent: one of your networks blocks direct connections (common on mobile data and school / office Wi-Fi). Try again or switch networks.",
    'Hai mạng không nối thẳng được với nhau nên ván này đi qua máy chủ dự phòng (nước đi có thể chậm hơn một chút).': 'Your networks cannot connect directly, so this game runs through the backup server (moves may arrive slightly slower).',
    'Chưa tìm được đối thủ. Hãy thử lại sau ít phút hoặc rủ bạn bè cùng bấm Tìm trận.': 'No opponent found. Try again in a few minutes or ask a friend to press Find match too.',
    'Bạn đã rời ván': 'You left the game', 'Bạn rời ván giữa chừng': 'You left mid-game', 'Đối thủ xin hòa.': 'Your opponent offers a draw.',
    'Đối thủ muốn chơi ván mới (đổi màu).': 'Your opponent wants a rematch (colours swapped).', 'Contest đã kết thúc.': 'The contest has ended.',

    // ----- Học cờ -----
    'Mục tiêu hằng ngày': 'Daily goal', 'Tiến độ khoá học': 'Course progress', 'Học tiếp': 'Continue', 'Luyện tập nhanh': 'Quick practice',
    'Luyện tập': 'Practice', 'Hoạt động 7 ngày': 'Last 7 days', 'Mục lục': 'Contents', 'Cách học': 'How it works', 'Nhảy cóc': 'Skip ahead',
    'Mỗi bài có 3 tim, đi sai mất 1 tim. Không sai và không dùng gợi ý thì được 3 sao. Học mỗi ngày để giữ chuỗi ngày học. Đã biết chơi? Bấm': 'Each lesson has 3 hearts; a wrong move costs one. No mistakes and no hints earns 3 stars. Study daily to keep your streak. Already know how to play? Press',
    'ở một phần để làm bài kiểm tra và mở khoá luôn phần đó.': 'on a unit to take a test and unlock it straight away.',
    'Chuỗi ngày học liên tiếp': 'Daily streak', 'Tổng điểm kinh nghiệm': 'Total XP', 'Số bài đã xong': 'Lessons completed',
    'Thoát bài học': 'Leave lesson', 'Số tim còn lại': 'Hearts left', 'Làm lại': 'Retry', 'Kiểm tra': 'Check answer', 'Tổng XP': 'Total XP',
    'Chính xác': 'Accuracy', 'Tiếp tục': 'Continue', 'Về lộ trình': 'Back to path', 'Tuyệt vời!': 'Awesome!', 'Chính xác!': 'Correct!',
    'Xuất sắc!': 'Excellent!', 'Giỏi lắm!': 'Well done!', 'Hay quá!': 'Great!',
    'Đó chưa phải nhập thành. Bấm vào Vua rồi chọn ô cách 2 ô về phía Xe.': 'That is not castling. Click the king, then the square two steps toward the rook.',
    'Hãy đưa Tốt tới hàng cuối.': 'Bring the pawn to the last rank.', 'Nước này chưa chiếu Vua Đen.': 'That move does not check the black king.',
    'Chưa phải chiếu đôi – cần cả hai quân cùng chiếu.': 'Not a double check – both pieces must give check.', 'Chưa chiếu hết – Vua Đen vẫn thoát được.': 'Not mate – the black king can still escape.',
    'Chưa đúng nước, thử lại nhé!': 'Not the right move, try again!', 'Đúng hướng rồi! Đen đáp lại…': 'On the right track! Black replies…',
    'Nước này để Đen thoát được. Tìm nước buộc Đen không còn đường chạy!': 'That lets Black escape. Find a move that leaves Black nowhere to run!',
    'Pat! Đen hết nước đi – ván hòa.': 'Stalemate! Black has no moves – draw.', 'Ván cờ hòa.': 'The game is drawn.', 'Mất Tốt rồi!': 'The pawn is lost!',
    'Đen đã bắt được Tốt!': 'Black caught the pawn!', 'Chưa được rồi': 'Not this time', 'Thử lại nhé!': 'Try again!', 'Chưa đúng': 'Not quite',
    'Gợi ý: đi quân ở ô được tô xanh tới ô đánh dấu.': 'Hint: move the piece on the green square to the marked square.', 'Luyện tập xong!': 'Practice complete!',
    'Hoàn thành bài học!': 'Lesson complete!', 'Hết tim rồi!': 'Out of hearts!', 'Đừng lo – làm lại bài, bạn sẽ giỏi hơn sau mỗi lần thử.': 'Don\'t worry – retry the lesson; every attempt makes you better.',
    'Thoát bây giờ thì tiến độ bài này sẽ mất. Thoát?': 'Leaving now loses your progress in this lesson. Leave?',
    'Bạn đã học xong cả khoá – tuyệt vời! Ôn lại bất cứ bài nào bạn thích.': 'You finished the whole course – amazing! Review any lesson you like.',
    'Làm bài kiểm tra để mở khoá phần này': 'Take the test to unlock this unit', 'Bắt đầu': 'Start',
    '5 thử thách ngẫu nhiên từ các bài bạn đã học · +5 XP': '5 random challenges from lessons you have done · +5 XP',
    'Học xong ít nhất 1 bài để mở luyện tập.': 'Finish at least one lesson to unlock practice.', 'Hoàn thành các bài phía trên để mở khoá bài này.': 'Complete the lessons above to unlock this one.',
    'Đang khoá': 'Locked', 'Ôn tập': 'Review', 'bấm vào ô': 'tap a square',

    // ----- Hồ sơ -----
    'Hồ sơ người chơi': 'Player profile', 'Đổi ảnh đại diện': 'Change avatar', 'Thành tích Online': 'Online record', 'Diễn biến Elo': 'Elo history',
    'Tủ huy chương Contest': 'Contest medals', 'Bấm vào huy chương để xem contest': 'Click a medal to open its contest', 'Lịch sử Contest': 'Contest history',
    'Ván gần đây': 'Recent games', 'Xem nhật ký': 'Open history', 'Cài đặt': 'Settings', 'Tải ảnh lên': 'Upload photo', 'Xóa ảnh': 'Remove photo',
    'Tuỳ chọn': 'Options', 'Âm thanh nước đi': 'Move sounds', 'Hiện toạ độ (a–h, 1–8)': 'Show coordinates (a–h, 1–8)', 'Chấm các nước đi hợp lệ': 'Show legal move dots',
    'Hiệu ứng trượt quân': 'Piece animation', 'Tự phong Hậu (không hỏi)': 'Auto-promote to queen', 'Thông báo khi contest đã đăng ký sắp bắt đầu': 'Notify me when a registered contest is about to start',
    'Phím tắt': 'Keyboard shortcuts', 'Đăng xuất': 'Log out', 'Khởi đầu': 'Starting rank', 'Người mới': 'Beginner', 'Cơ bản': 'Novice', 'Trung cấp': 'Intermediate',
    'Cao thủ': 'Advanced', 'Chuyên gia': 'Expert+', 'Huyền thoại': 'Legend',
    'Không tìm thấy người chơi này, hoặc không tải được dữ liệu. Kiểm tra mạng rồi bấm Tải lại.': 'Player not found, or the data could not be loaded. Check your connection and press Reload.',
    'vừa xong': 'just now', 'Chủ web': 'Owner', 'Chưa chọn trình độ': 'Level not chosen', 'Độ chính xác': 'Accuracy', 'trung bình 10 ván gần nhất': 'average of the last 10 games',
    'Ván tính Elo': 'Elo games', 'cả ván đấu máy': 'incl. vs computer', 'Ván Online': 'Online games', 'tính rank': 'ranked', 'Tỉ lệ thắng': 'Win rate',
    'ván Online': 'online games', 'Contest đã dự': 'Contests played', 'chưa có huy chương': 'no medals yet',
    'Chơi vài ván tính Elo (Online hoặc đấu máy) để thấy biểu đồ. Lịch sử Elo được lưu trên máy này.': 'Play a few rated games (online or vs computer) to see the chart. Elo history is stored on this device.',
    'Đang tải huy chương…': 'Loading medals…', 'Xem các contest sắp diễn ra': 'See upcoming contests', 'Đã đăng ký': 'Registered', 'Đang chốt kết quả': 'Finalising',
    'điểm': 'pts', 'chỉ tính ván Online': 'online games only', 'Xem các bậc rank': 'See all ranks', 'Kỳ vọng điểm của bạn:': 'Your expected score:',
    'ngày liên tiếp': 'day streak', 'XP hôm nay': 'XP today', 'Bắt đầu học': 'Start learning', 'Chưa có ván nào trong nhật ký.': 'No games in your history yet.',
    'Bạn chưa chơi ván Online nào.': 'You have not played any online games yet.', 'Người chơi này chưa chơi ván Online nào.': 'This player has not played any online games yet.',
    'Bạn chưa có huy chương nào. Lọt top 3 một contest để nhận huy chương Vàng, Bạc hoặc Đồng!': 'No medals yet. Finish top 3 in a contest to win gold, silver or bronze!',
    'Người chơi này chưa có huy chương nào.': 'This player has no medals yet.', 'Bạn chưa tham gia contest nào.': 'You have not joined any contests yet.',
    'Người chơi này chưa tham gia contest nào.': 'This player has not joined any contests yet.',
    'Vàng': 'Gold', 'Bạc': 'Silver', 'Đồng': 'Bronze', 'Bạch Kim': 'Platinum', 'Kim Cương': 'Diamond', 'Cao Thủ': 'Master', 'Thách Đấu': 'Challenger',
    'Contest này không còn tồn tại (có thể admin đã xóa).': 'This contest no longer exists (an admin may have deleted it).',
    'Quân cờ': 'Pieces', 'Đăng xuất giữa ván online sẽ bị tính thua. Tiếp tục?': 'Logging out mid-game counts as a loss. Continue?',
    'Ảnh quá lớn (tối đa 10 MB).': 'Image too large (max 10 MB).', 'Chỉ nhận ảnh PNG, JPG, WebP hoặc GIF.': 'Only PNG, JPG, WebP or GIF images.', 'Không đọc được ảnh này.': 'Could not read this image.',
    'Trình duyệt này không hỗ trợ thông báo.': 'This browser does not support notifications.',
    'Trình duyệt đang chặn thông báo của web này. Hãy cho phép trong cài đặt trang (biểu tượng ổ khoá cạnh địa chỉ web).': 'Your browser is blocking notifications from this site. Allow them in the site settings (padlock icon next to the address).',
    'Đã bật thông báo: web sẽ nhắc khi contest bạn đăng ký sắp bắt đầu (cần mở web trong trình duyệt).': 'Notifications on: you will be reminded when a registered contest is about to start (keep the site open in a tab).',
    'Xanh lá': 'Green', 'Gỗ': 'Wood', 'Xanh dương': 'Blue', 'Tím': 'Purple', 'Đêm': 'Night', 'Cẩm thạch': 'Marble', 'Đỏ': 'Red', 'Ngọc lục': 'Emerald',
    'Gỗ tối': 'Dark wood', 'Hoàng hôn': 'Sunset', 'Đại dương': 'Ocean', 'Mặc định': 'Default', 'Đen trắng': 'Mono', 'Băng': 'Ice', 'Lửa': 'Fire', 'Mềm': 'Soft', 'Hoàng gia': 'Royal', 'Đang đeo': 'Wearing', 'Chưa đeo khung': 'No frame', 'Avatar nguyên bản': 'Original avatar', 'Chọn một khung bên dưới để đeo': 'Pick a frame below to wear it', 'Vương miện vàng, khăn nhung đỏ và ruy băng ngà': 'A gold crown, red velvet drapes and ivory ribbons', 'Rồng đỏ uốn quanh khung giữa mây và ruy băng vàng': 'A red dragon winding around the frame among clouds and gold ribbons', 'Bông tuyết, cụm tinh thể băng và ruy băng sương giá': 'Snowflakes, ice crystal clusters and frosty ribbons', 'Viền kim loại, ống đèn hồng xanh và pha lê': 'Metal band, pink and blue light tubes, and crystals', 'Hành tinh có vành, trăng khuyết vàng và thiên hà xoắn': 'A ringed planet, a golden crescent and a spiral galaxy', 'Dây leo, lá xanh, hoa trắng và đèn lồng ấm': 'Twisted vines, green leaves, white flowers and a warm lantern', 'Gai vàng, tia sét xanh và mây giông': 'Gold thorns, blue lightning and storm clouds', 'Ô cờ đen vàng, ruy băng vàng cùng Vua và Mã': 'Black and gold squares, gold ribbons, King and Knight', 'Khung avatar': 'Avatar frames', 'Vương Miện': 'Royal Crown', 'Long Hỏa': 'Dragonfire', 'Băng Tinh': 'Ice Crystal', 'Ánh Neon': 'Neon Glow', 'Cổ Thụ': 'Ancient Tree', 'Lôi Thần': 'Thunder God', 'Kỳ Vương': 'Chess King', 'Ô cờ đen trắng, ruy băng, vương miện cùng Vua và Mã': 'Black and white squares, ribbons, a crown, King and Knight', 'Không dùng': 'None', 'Khung': 'Frames', 'Đã cấp · bấm để thu hồi': 'Granted · tap to revoke', 'Bấm để cấp': 'Tap to grant', 'Thu hồi tất cả': 'Revoke all', 'Cấp hoặc thu hồi khung avatar': 'Grant or revoke avatar frames', 'Cấp hoặc thu hồi khung của': 'Grant or revoke frames for', 'Chưa ghi được: hãy dán firebase-rules.json mới vào Firebase (mục frameGrants, frameOn) rồi bấm Publish.': 'Could not save: paste the new firebase-rules.json into Firebase (frameGrants, frameOn) and press Publish.', 'Ván bị huỷ – không tính Elo': 'Game cancelled – no Elo change', 'Mất liên lạc với máy chủ · kết quả chưa xác định': 'Lost contact with the server · result pending', 'Đang chờ trọng tài xác nhận…': 'Waiting for the arbiter…', 'Không liên lạc được với máy chủ: kết quả ván chưa xác định, sẽ xử khi có mạng lại.': 'Cannot reach the server: the result is pending until you are back online.', 'Trọng tài xác nhận đối thủ vắng mặt quá 15 giây nên bị xử thua.': 'The arbiter confirmed your opponent was away for over 15 seconds, so they lose.', 'Trọng tài xác nhận bạn vắng mặt quá 15 giây nên bị xử thua.': 'The arbiter confirmed you were away for over 15 seconds, so you lose.', 'Không phân định được bên nào mất kết nối nên ván bị huỷ, không ai mất Elo.': 'It could not be determined who lost connection, so the game is cancelled with no Elo change.', 'Đang tìm trong mọi mức Elo': 'Searching all Elo levels', 'Đang kết nối lại máy chủ…': 'Reconnecting to the server…', 'Phòng không phản hồi. Hãy thử lại.': 'The room is not responding. Please try again.', 'Mạng chập chờn: đang chuyển ván sang đường dự phòng…': 'Unstable connection: switching this game to the backup route…', 'Không có mạng nên chưa tải được contest. Kiểm tra kết nối rồi thử lại.': 'No connection, so contests could not be loaded. Check your network and try again.', 'Thử lại': 'Try again', 'Giao diện': 'Appearance', 'Đổi bàn cờ và quân cờ': 'Change board and pieces', 'Chọn bàn cờ và quân cờ, xem trước ngay bên dưới': 'Pick a board and pieces, with a live preview below', 'Bộ đôi đẹp nhất': 'Best pairings', 'Chia sẻ ván này': 'Share this game', 'Tạo link để người khác xem lại ván này': 'Create a link so others can replay this game', 'Đã sao chép link ván cờ': 'Game link copied', 'Link ván cờ bị hỏng hoặc không đọc được.': 'This game link is broken or unreadable.', 'Đi trước nước (premove): chọn sẵn nước khi chưa tới lượt': 'Premove: queue a move before your turn', 'Rung khi đi quân (điện thoại)': 'Vibrate on moves (phones)', 'Băng giá': 'Frost', 'Hỏa ngục': 'Inferno', 'Hoàng kim': 'Gilded', 'Rừng thiêng': 'Sacred forest', 'Rừng rêu': 'Moss', 'Thiên hà': 'Galaxy', 'Dung nham': 'Lava', 'Pha lê': 'Crystal', 'Gỗ khắc': 'Carved wood', 'Ngọc': 'Jewel',
    'Khách': 'Guest',

    // ----- Phím tắt -----
    'Bấm': 'Press', 'ở bất cứ đâu để mở bảng này': 'anywhere to open this list', 'Đi lại / đi tiếp': 'Undo / redo', 'Gợi ý nước đi': 'Hint',
    'Xoay bàn cờ': 'Flip the board', 'Xem lại nước trước / sau': 'Step back / forward through moves', 'Về thế cờ hiện tại, đóng hộp thoại': 'Back to live position, close dialogs',
    'Chuột phải': 'Right click', 'Đánh dấu ô trên bàn cờ': 'Mark a square', 'Chọn đáp án / kiểm tra khi học cờ': 'Pick answer / check in lessons',

    // ----- Đăng nhập -----
    'Không xác minh được tài khoản. Hãy đăng xuất rồi đăng nhập lại; nếu vẫn lỗi, chủ web cần dán firebase-rules.json mới (mục "recovery").': 'Could not verify your account. Log out and back in; if it still fails, the site owner needs to publish the new firebase-rules.json ("recovery" section).',
    'Máy chủ email đang lỗi hoặc chưa cài xong (Apps Script), thử lại sau.': 'The email server is down or not fully set up (Apps Script). Try again later.',
    'Không tải được, kiểm tra mạng': 'Could not load, check your connection',
    'Máy chủ chặn quyền đọc – chủ web cần dán firebase-rules.json mới (mục "recovery") vào Firebase rồi bấm Publish': 'The server denied access – the site owner must paste the new firebase-rules.json ("recovery" section) into Firebase and press Publish',
    'Phiên đăng nhập đã hết hạn – đăng xuất rồi đăng nhập lại': 'Your session expired – log out and log in again', 'Không có mạng, thử lại sau': 'No connection, try again later',
    'Không tải được, thử lại sau': 'Could not load, try again later', 'Không kết nối được máy chủ email, kiểm tra mạng rồi thử lại.': 'Could not reach the email server, check your connection and try again.',
    'Không xác minh được tài khoản. Hãy đăng xuất rồi đăng nhập lại; nếu vẫn lỗi, chủ web cần dán firebase-rules.json mới (mục "recovery") vào Firebase rồi bấm Publish.': 'Could not verify your account. Log out and log in again; if it still fails, the site owner must paste the new firebase-rules.json ("recovery" section) into Firebase and press Publish.',
    'Gửi lại / nhập Gmail khác': 'Resend / use another Gmail',
    'Quên mật khẩu?': 'Forgot password?', 'Quên mật khẩu': 'Forgot password', 'Quay lại đăng nhập': 'Back to log in', 'Mã & mật khẩu mới': 'Code & new password', 'Nhập tên đăng nhập. Chúng tôi sẽ gửi mã 6 số tới Gmail khôi phục của tài khoản.': 'Enter your username. We will send a 6-digit code to the account\'s recovery Gmail.', 'Mã xác nhận': 'Verification code', 'Không thấy thư? Xem cả mục Spam.': 'No email? Check your Spam folder too.', 'Gửi lại mã': 'Resend code', 'Gửi mã': 'Send code', 'Đặt lại mật khẩu': 'Reset password', 'Đang gửi mã…': 'Sending code…', 'Đang đặt lại…': 'Resetting…', 'Đang xác nhận…': 'Verifying…', 'Gmail khôi phục': 'Recovery Gmail', 'Chỉ dùng được khi tài khoản đã thêm Gmail khôi phục (Hồ sơ › Cài đặt). Tài khoản Google thì bấm “Đăng nhập bằng Google”.': 'Only works if the account has a recovery Gmail (Profile › Settings). Google accounts: use “Sign in with Google”.', 'Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.': 'Password reset. Log in with your new password.', 'Nhập đủ 6 số của mã xác nhận': 'Enter all 6 digits of the code', 'Mã đã hết hạn hoặc nhập sai quá nhiều lần. Bấm "Gửi lại mã" để nhận mã mới.': 'The code expired or was entered wrong too many times. Click "Resend code" for a new one.', 'Mã xác nhận không đúng': 'Incorrect code', 'Tài khoản này chưa thêm Gmail khôi phục nên không gửi mã được. Hãy nhờ admin hỗ trợ.': 'This account has no recovery Gmail, so no code can be sent. Please ask an admin for help.', 'Không tìm thấy tài khoản có tên này': 'No account with this username', 'Tài khoản này đăng nhập bằng Google, hãy bấm "Đăng nhập bằng Google".': 'This account uses Google sign-in. Click "Sign in with Google".', 'Vừa gửi mã rồi, đợi 1 phút rồi thử lại.': 'A code was just sent. Wait a minute and try again.', 'Hôm nay máy chủ đã gửi hết lượt email, hãy thử lại vào ngày mai.': 'The server has used up today\'s email quota. Please try again tomorrow.', 'Địa chỉ email không hợp lệ': 'Invalid email address', 'Chủ web chưa bật máy chủ email (mailApi trong config.js, xem README).': 'The site owner has not enabled the email server (mailApi in config.js, see README).', 'Dùng để lấy lại mật khẩu khi quên và nhận thông báo qua Gmail': 'Used to recover your password and receive Gmail notifications', 'Gửi mã xác nhận': 'Send verification code', 'Xác nhận': 'Confirm', 'Gỡ Gmail khôi phục': 'Remove recovery Gmail', 'Thêm': 'Add', 'Đổi': 'Change', 'Chưa có – thêm để lấy lại mật khẩu khi quên': 'None – add one so you can recover your password', 'Đã gỡ Gmail khôi phục': 'Recovery Gmail removed', 'Gỡ Gmail khôi phục? Bạn sẽ không lấy lại được mật khẩu qua email và không nhận thông báo qua Gmail nữa.': 'Remove your recovery Gmail? You will no longer be able to recover your password by email or receive Gmail notifications.', 'Thêm Gmail khôi phục (ở dưới) để nhận thông báo qua Gmail.': 'Add a recovery Gmail (below) to receive notifications by email.', 'Gửi cả về Gmail cho người chơi đã bật thông báo (Apps Script gửi trong vòng 5 phút)': 'Also email players who turned on Gmail notifications (Apps Script sends within 5 minutes)', 'Đã đăng thông báo. Email sẽ được gửi tới người đã bật thông báo Gmail trong vòng 5 phút.': 'Announcement posted. Emails go out to players with Gmail notifications on within 5 minutes.',
    'Đổi mật khẩu': 'Change password', 'Nhập mật khẩu hiện tại rồi chọn mật khẩu mới': 'Enter your current password, then choose a new one', 'Mật khẩu hiện tại': 'Current password', 'Mật khẩu mới': 'New password', 'Ít nhất 6 ký tự': 'At least 6 characters', 'Nhập lại mật khẩu mới': 'Repeat new password', 'Mật khẩu hiện tại không đúng': 'Your current password is incorrect', 'Mật khẩu mới phải khác mật khẩu hiện tại': 'The new password must differ from the current one', 'Tài khoản Google không dùng mật khẩu riêng ở đây. Đổi mật khẩu trong tài khoản Google của bạn.': 'Google accounts have no separate password here. Change it in your Google account.', 'Nhập mật khẩu hiện tại': 'Enter your current password', 'Đang đổi…': 'Changing…', 'Đã đổi mật khẩu': 'Password changed', 'Sau khi đổi, các thiết bị khác đang đăng nhập tài khoản này sẽ phải đăng nhập lại.': 'After the change, other devices signed in to this account will need to log in again.', 'Tài khoản cục bộ: mật khẩu mới chỉ áp dụng trên trình duyệt này.': 'Local account: the new password applies only in this browser.',
    'Chào mừng trở lại! Đăng nhập để tiếp tục.': 'Welcome back! Log in to continue.', 'Tạo tài khoản miễn phí để có rank, Elo và chơi Online.': 'Create a free account to get a rank, Elo and play online.', 'Chơi cờ vua, học cờ và leo rank ngay trên trình duyệt': 'Play chess, learn and climb the ranks right in your browser', 'Online & Contest': 'Online & Contests', 'ví dụ: magnus_vn': 'e.g. magnus_vn', '3–20 ký tự: chữ không dấu, số và dấu _': '3–20 characters: letters, digits and _', 'Chỉ dùng chữ không dấu, số và dấu _ (không dấu cách)': 'Use only letters, digits and _ (no spaces)', 'Tên bắt đầu bằng "admin" chỉ dành cho chủ web': 'Names starting with "admin" are reserved for the site owner', 'Tên hợp lệ': 'Username looks good', 'Quá ngắn (cần ít nhất 6 ký tự)': 'Too short (at least 6 characters)', 'Yếu': 'Weak', 'Tạm được': 'Fair', 'Mạnh': 'Strong', 'Rất mạnh': 'Very strong', 'Caps Lock đang bật': 'Caps Lock is on', 'Chưa có tài khoản?': 'No account yet?', 'Đăng ký miễn phí': 'Sign up free', 'Đã có tài khoản?': 'Already have an account?', 'Đang đăng nhập…': 'Logging in…', 'Đang tạo tài khoản…': 'Creating account…', 'Hiện mật khẩu': 'Show password', 'Ẩn mật khẩu': 'Hide password', 'Stockfish 19, 4 mức độ, có gợi ý': 'Stockfish 19 at 4 levels, with hints', 'Tìm trận, rank, huy chương': 'Matchmaking, ranks, medals', 'Nước thiên tài, nước hớ, độ chính xác': 'Brilliant moves, blunders, accuracy', '159 bài · 20 chủ đề từ cơ bản tới nâng cao': '159 lessons · 20 topics from basic to advanced',
    'Đăng nhập': 'Log in', 'Đăng ký': 'Sign up', 'Tên đăng nhập': 'Username', 'Mật khẩu': 'Password', 'Nhập lại mật khẩu': 'Repeat password', 'Tạo tài khoản': 'Create account',
    'Bạn là ai?': 'Who are you?', 'Chọn trình độ cờ của bạn để có Elo khởi điểm. Sau đó Elo tăng giảm theo kết quả từng ván, nên hãy chọn đúng sức nhé!': 'Pick your level to get a starting Elo. It then goes up and down with every game, so choose honestly!',
    'Chưa chơi bao giờ hoặc vừa mới học luật': 'Never played or just learned the rules', 'Biết cách đi các quân nhưng hay bị mất quân': 'Knows how pieces move but often loses material',
    'Chơi khá đều, biết vài khai cuộc và chiến thuật cơ bản': 'Plays regularly, knows some openings and basic tactics', 'Chơi lâu năm, tính trước được nhiều nước, ít mắc lỗi': 'Experienced, calculates ahead, rarely blunders',
    'Thành thạo chiến thuật, tàn cuộc; từng đấu câu lạc bộ hoặc giải': 'Strong at tactics and endgames; has played clubs or tournaments',
    'Tên đăng nhập 3–20 ký tự, chỉ gồm chữ không dấu, số và dấu _': 'Usernames are 3–20 characters: letters, digits and _ only', 'Mật khẩu cần ít nhất 6 ký tự': 'Passwords need at least 6 characters',
    'Hai mật khẩu không khớp': 'The passwords do not match', 'Tên đăng nhập này đã có người dùng': 'That username is taken',
    'Tên bắt đầu bằng "admin" chỉ dành cho chủ web, hãy chọn tên khác': 'Names starting with "admin" are reserved for the owner, choose another',
    'Sai tên đăng nhập hoặc mật khẩu': 'Wrong username or password', 'Thử quá nhiều lần, hãy đợi một lúc rồi thử lại': 'Too many attempts, wait a moment and try again',
    'Không kết nối được máy chủ. Kiểm tra mạng Internet.': 'Cannot reach the server. Check your Internet connection.',
    'Máy chủ chưa bật đăng nhập Email/Password (xem README).': 'The server has not enabled Email/Password sign-in (see README).',
    'Máy chủ từ chối truy cập, kiểm tra lại luật Firebase (xem README).': 'The server denied access; check the Firebase rules (see README).',
    'Chế độ cục bộ: tài khoản và bảng xếp hạng chỉ có trên trình duyệt này (bật bản toàn thế giới: xem README).': 'Local mode: accounts and leaderboard exist only in this browser (for the global version see README).',
    'Có lỗi xảy ra, thử lại sau.': 'Something went wrong, try again later.',

    // ----- Thư viện -----
    'Thư viện khai cuộc': 'Opening library', 'Danh sách': 'All openings', 'Tìm: Sicily, gambit, Najdorf, c4…': 'Search: Sicilian, gambit, Najdorf, c4…',
    'Tìm khai cuộc': 'Search openings', 'Minh họa thế cờ': 'Position diagram', 'Thế xuất phát': 'Starting position', 'Nước trước (←)': 'Previous move (←)',
    'Nước sau (→)': 'Next move (→)', 'Nước cuối': 'Last move', 'Ván mở': 'Open games', 'Nửa mở': 'Semi-open', 'Ván đóng': 'Closed games',
    'Ấn Độ & 1.d4': 'Indian & 1.d4', 'Khai cuộc cánh': 'Flank openings', 'Đặt lên bàn (2 người)': 'Set up on board (2 players)',
    'Không tìm thấy khai cuộc nào khớp. Thử tên tiếng Anh (Sicilian, Gambit…) hoặc một nước như "c4".': 'No matching openings. Try a name (Sicilian, Gambit…) or a move such as "c4".',

    // ----- Nhật ký -----
    'Nhật ký ván đấu': 'Game history', 'Tự lưu sau mỗi ván · xem lại · sao chép PGN': 'Saved after every game · replay · copy PGN', 'Xóa hết': 'Clear all',
    'Chưa có ván nào được lưu.': 'No saved games yet.', 'Chơi xong một ván (máy / online) sẽ xuất hiện ở đây.': 'Finished games (vs computer / online) appear here.',
    'Đã tải ván từ nhật ký': 'Game loaded from history', 'Xóa toàn bộ nhật ký ván đấu?': 'Delete the whole game history?', 'Xem': 'View',

    // ----- Bảng xếp hạng -----
    'Bảng xếp hạng': 'Leaderboard', 'Người chơi': 'Player', '(bạn)': '(you)',
    'Toàn thế giới · xếp theo exp rank (chỉ ván Online) · cột Elo tính cả ván đấu máy': 'Worldwide · sorted by rank exp (online games only) · Elo includes games vs computer',
    'Chỉ gồm tài khoản trên máy này · bảng toàn thế giới: xem README': 'Only accounts on this device · for the worldwide board see README',
    'Chưa có ai trên bảng. Chơi một ván Online để có tên ở đây!': 'Nobody here yet. Play an online game to get on the board!',
    'Không tải được bảng xếp hạng. Kiểm tra mạng và cấu hình Firebase.': 'Could not load the leaderboard. Check your connection and Firebase settings.',

    // ----- Contest -----
    'Tạo contest (Admin)': 'Create contest (admin)', 'Tên contest': 'Contest name', 'Mô tả (không bắt buộc)': 'Description (optional)',
    'Bắt đầu lúc': 'Starts at', 'Thời lượng': 'Duration', '1 giờ': '1 hour', '2 giờ': '2 hours', '3 giờ': '3 hours', '1 ngày': '1 day', '7 ngày': '7 days',
    '‹ Tất cả contest': '‹ All contests', 'Điểm': 'Pts', 'Ván': 'Games',
    'Thắng +2 · Hòa +1 · Thua 0 · Chỉ ván từ 4 nước trở lên, bắt đầu trong giờ contest mới được tính · Kết thúc: hạng 1, 2, 3 nhận huy chương Vàng, Bạc, Đồng': 'Win +2 · Draw +1 · Loss 0 · Only games of 4+ moves started during the contest count · At the end, places 1, 2 and 3 win gold, silver and bronze',
    'Tên contest cần 3–60 ký tự.': 'Contest names need 3–60 characters.', 'Thời gian không hợp lệ (contest dài tối đa 7 ngày).': 'Invalid time (contests last at most 7 days).',
    'Giờ bắt đầu phải ở tương lai để mọi người kịp đăng ký.': 'The start time must be in the future so people can register.',
    'Máy chủ từ chối: chỉ admin mới tạo / xóa được contest. Nếu bạn là admin, hãy dán lại firebase-rules.json mới rồi bấm Publish (xem README).': 'Denied by the server: only admins can create / delete contests. If you are an admin, paste the new firebase-rules.json and press Publish (see README).',
    'Contest đã bắt đầu nên đã đóng đăng ký.': 'The contest has started; registration is closed.', 'Mở đăng ký': 'Registration open', 'Đã kết thúc': 'Finished',
    'Đăng ký trước · đến giờ web tự ghép cặp · Thắng +2 · Hòa +1 · Thua 0 · Top 3 nhận huy chương': 'Register in advance · automatic pairing at start time · Win +2 · Draw +1 · Loss 0 · Top 3 win medals',
    'Chế độ cục bộ: contest chỉ có trên trình duyệt này (bật bản toàn thế giới: xem README)': 'Local mode: contests exist only in this browser (for the global version see README)',
    'Chỉ admin mới tạo được contest.': 'Only admins can create contests.', 'Sắp diễn ra': 'Upcoming', 'Vô địch': 'Champion', 'Đã đăng ký ✓': 'Registered ✓',
    'Chưa có contest nào.': 'No contests yet.', 'Hãy bấm "Tạo contest" ở trên.': 'Press "Create contest" above.',
    'Không tải được bảng điểm. Kiểm tra mạng và luật Firebase.': 'Could not load the standings. Check your connection and the Firebase rules.',
    'Chưa có ai đăng ký. Hãy là người đầu tiên!': 'Nobody has registered yet. Be the first!', 'Không có ai đăng ký contest này.': 'Nobody registered for this contest.',
    'Hủy đăng ký': 'Unregister', 'Đến giờ bắt đầu, web sẽ tự ghép cặp bạn với những người đã đăng ký. Chỉ cần mở web lúc đó.': 'At the start time you will be paired automatically with other registered players. Just keep the site open.',
    'Đăng ký tham gia': 'Register', 'Đăng ký đóng khi contest bắt đầu.': 'Registration closes when the contest starts.', 'Đang tự ghép cặp…': 'Pairing…',
    'Đang thi đấu': 'Playing', 'Tiếp tục thi đấu': 'Resume playing', 'Vào thi đấu ngay': 'Play now',
    'Web tự ghép cặp bạn với người đã đăng ký đang mở web; xong ván sẽ tự tìm ván tiếp.': 'You are paired with registered players who have the site open; after each game the next one is found automatically.',
    'Đăng ký đã đóng': 'Registration closed', 'Contest đã bắt đầu, chỉ người đăng ký trước mới được thi đấu.': 'The contest has started; only players who registered beforehand can play.',
    'Xóa contest': 'Delete contest', 'Đã kết thúc · kết quả chung cuộc': 'Finished · final results', 'Đã kết thúc · đang chờ các ván cuối': 'Finished · waiting for last games',
    'Muốn được nhắc giờ? Bật "Thông báo" trong Hồ sơ › Cài đặt.': 'Want a reminder? Turn on "Notifications" in Profile › Settings.', 'Đã hủy đăng ký.': 'Registration cancelled.',
    'Bạn đang trong phòng hoặc ván Online khác. Hãy rời phòng trước.': 'You are in another online room or game. Leave it first.', 'Bạn đang trong phòng Online khác, hãy rời phòng trước.': 'You are in another online room, leave it first.',
    'Đã tạo contest! Người chơi có thể đăng ký tới giờ bắt đầu.': 'Contest created! Players can register until it starts.', 'Quay lại Royal Gambit để được ghép cặp thi đấu.': 'Come back to Royal Gambit to get paired.',
    'Bạn đã đăng ký contest này. Hãy mở sẵn web để được ghép cặp.': 'You registered for this contest. Keep the site open to get paired.', 'Tạm dừng': 'Pause',

    // ----- Admin -----
    'Bảng quản trị': 'Admin panel', 'Tìm người chơi…': 'Search players…', 'Tìm người chơi': 'Search players', 'Bỏ mute': 'Unmute', 'Cho phép chat lại': 'Allow chat again',
    'Tắt chat vì nói tục / spam': 'Mute for abuse / spam', 'Cấp danh hiệu (GM, IM, …)': 'Grant title (GM, IM, …)', 'Thu hồi': 'Revoke', 'Cấp admin': 'Make admin',
    'Không có người chơi nào khớp.': 'No matching players.', 'Nói tục / spam trong chat': 'Abuse / spam in chat',
    'Chủ web cấp / thu hồi quyền admin. Admin được dùng Gợi ý trong ván Online (vẫn tính Elo/rank) và có thể': 'The owner grants / revokes admin rights. Admins can use Hint in online games (still rated) and can',
    'người chơi nói tục. Cần luật Firebase có mục': 'abusive players. Requires Firebase rules with a',
    'Mới chỉ có tài khoản ADMIN. Người khác cần đăng ký và vào web ít nhất một lần thì mới hiện ở đây.': 'Only the ADMIN account exists. Others appear here after signing up and opening the site once.',
    'Máy chủ từ chối: chỉ chủ web và admin mới cấp được danh hiệu. Hãy dán luật Firebase mới (mục "titles") rồi Publish.': 'Denied by the server: only the owner and admins can grant titles. Paste the new Firebase rules (titles section) and Publish.',
    'Với quyền admin, bạn có thể mute chat người chơi, cấp / gỡ danh hiệu và đăng thông báo toàn web. Bạn không mute được admin khác và chủ web.': 'As an admin, you can mute players, grant or remove titles and post site-wide announcements. You cannot mute other admins or the owner.',
 'Có lỗi, thử lại. Hãy Publish luật Firebase mới (mục titles).': 'Error, try again. Publish the new Firebase rules (titles section).',
    'Chỉ admin / chủ web mới mute được. Hãy dán luật Firebase mới (có mục "mutes") rồi Publish.': 'Only admins / the owner can mute. Paste the new Firebase rules (with "mutes") and Publish.',
    'Máy chủ từ chối: hãy dán luật Firebase mới (có mục "admins") và bấm Publish.': 'Denied by the server: paste the new Firebase rules (with "admins") and press Publish.',
    'Chế độ cục bộ: chỉ thấy tài khoản tạo trên trình duyệt này, người chơi ở máy khác sẽ không hiện ở đây (bật Firebase: xem README).': 'Local mode: only accounts created in this browser are listed (enable Firebase: see README).',
    'Chưa đọc được danh sách admin: hãy dán luật Firebase mới (có mục "admins") rồi bấm Publish. Tới lúc đó nút cấp / thu hồi chưa hoạt động.': 'Could not read the admin list: paste the new Firebase rules (with "admins") and press Publish. Until then grant / revoke does not work.',
    'Kiểm tra mạng Internet.': 'Check your Internet connection.', 'Máy chủ từ chối đọc, kiểm tra luật Firebase.': 'The server denied reading; check the Firebase rules.',
    'Kiểm tra lại databaseURL trong config.js.': 'Check databaseURL in config.js.', 'Kiểm tra mạng và cấu hình Firebase (xem README).': 'Check your connection and Firebase settings (see README).',
    // Trang chủ (v25)
    'Trang chủ': 'Home', 'Sắp xếp danh sách': 'Sort the list', 'Lọc theo chế độ chơi': 'Filter by game mode', 'Bắt đầu nhanh': 'Quick start',
    'Chơi với máy': 'Play the computer', 'Chọn nhân vật bot · có tính Elo': 'Pick a bot character · rated', 'Đấu Online': 'Play online',
    'Tìm trận nhanh hoặc mời bạn bè': 'Quick match or invite a friend', 'Luyện chiến thuật mỗi ngày': 'Sharpen your tactics daily',
    'Lộ trình từ cơ bản đến nâng cao': 'A path from basics to advanced', 'Việc hôm nay': "Today's tasks", 'Ván gần đây': 'Recent games',
    'Xem nhật ký': 'Open history', 'Top kỳ thủ': 'Top players',
    'Chúc một đêm nhiều nước hay': 'Late-night chess time', 'Chào buổi sáng': 'Good morning', 'Chào buổi trưa': 'Good afternoon',
    'Chào buổi chiều': 'Good afternoon', 'Chào buổi tối': 'Good evening', 'Xem luật rank': 'See rank rules',
    'Exp tới ngôi sao tiếp theo': 'Exp to the next star', 'Rank cao nhất': 'Highest rank', 'Elo hiện tại': 'Current Elo',
    'Ván đã chơi': 'Games played', 'Số ván trong nhật ký trên máy này': 'Games in the history on this device', 'Tỉ lệ thắng': 'Win rate',
    'Câu đố đã giải': 'Puzzles solved', 'Ván Online đang diễn ra': 'Online game in progress', 'Bài học đang dở': 'Lesson in progress',
    'Câu đố đang giải': 'Puzzle in progress', 'Ván 2 người đang dở': 'Two-player game in progress', 'Ván đấu máy đang dở': 'Game vs computer in progress',
    'nước': 'moves', 'Giải câu đố hôm nay': "Solve today's puzzle", 'Đã xong': 'Done', 'Mỗi ngày một thế cờ mới': 'A new position every day',
    'Đạt mục tiêu học hằng ngày': 'Reach your daily study goal', 'Ôn sổ luyện lỗi': 'Review your mistake notebook',
    'Không có thế cờ nào đến hạn': 'Nothing due right now', 'Chơi ít nhất 1 ván': 'Play at least 1 game', 'Đấu máy hoặc Online': 'Vs computer or online',
    'Chưa có ván nào. Chơi ván đầu tiên nhé!': 'No games yet. Play your first one!', 'Chơi ngay': 'Play now', 'Khai cuộc hôm nay': 'Opening of the day',
    'Không tải được danh sách contest.': 'Could not load contests.', 'Chưa có contest nào sắp diễn ra.': 'No upcoming contests.',
    'Kết thúc sau': 'Ends in', 'Bắt đầu sau': 'Starts in', 'Không tải được bảng xếp hạng.': 'Could not load the leaderboard.',
    'Chưa có ai trên bảng xếp hạng.': 'Nobody on the leaderboard yet.',
    // Mất kết nối Online (v28)
    'Đối thủ mất kết nối': 'Opponent disconnected', 'Đối thủ mất kết nối.': 'Opponent disconnected.', 'Mất kết nối với đối thủ.': 'Lost connection to the opponent.',
    'Đối thủ đã thoát khỏi trang.': 'Your opponent left the page.', 'Đối thủ đã rời phòng.': 'Your opponent left the room.', 'Đối thủ đã kết nối lại.': 'Your opponent reconnected.',
    'Đối thủ thoát quá 15 giây – Bạn thắng': 'Opponent gone for over 15 seconds – You win', 'Đối thủ thoát quá 15 giây': 'Opponent gone for over 15 seconds',
    'Bạn mất kết nối quá 15 giây – xử thua': 'You were disconnected for over 15 seconds – loss', 'Mất kết nối quá 15 giây': 'Disconnected for over 15 seconds',
    'Bạn rời ván quá 15 giây – xử thua': 'You left the game for over 15 seconds – loss', 'Rời ván quá 15 giây': 'Left the game for over 15 seconds',
    'Bạn đã vắng mặt quá 15 giây nên bị xử thua.': 'You were away for over 15 seconds, so you lose.', 'Bạn đã rời ván quá 15 giây nên bị xử thua.': 'You left the game for over 15 seconds, so you lose.',
    'Đối thủ vắng mặt quá 15 giây nên bị xử thua.': 'Your opponent was away for over 15 seconds and loses.', 'Ván bị huỷ vì đối thủ thoát trước khi ván bắt đầu.': 'Game cancelled: your opponent left before it started.',
    'Bạn đang mất kết nối mạng…': 'You are offline…',
    // Xoá contest (v27)
    'Xoá contest': 'Delete contest', 'Xoá': 'Delete',
    'Contest đang diễn ra: các ván đang đấu sẽ không được tính nữa.': 'This contest is live: games in progress will no longer count.',
    'Huy chương của contest này cũng sẽ bị xoá khỏi hồ sơ người chơi.': "This contest's medals will also be removed from player profiles.",
    // Học cờ (v26)
    'Mục tiêu hôm nay': "Today's goal", 'bài xong': 'lessons done', 'sao': 'stars', 'Tổng số sao đã đạt': 'Total stars earned',
    'Thành tích': 'Achievements', 'Khoá học cờ vua': 'Chess course', 'Hoàn thành khoá học!': 'Course complete!', 'Tiếp theo:': 'Next:',
    'Thử thách hiện tại': 'Current challenge', 'Số sao đạt được trong phần này': 'Stars earned in this unit', 'Đã nhận cúp': 'Trophy earned',
    'Học bài tiếp theo': 'Next lesson', 'Bước đầu tiên': 'First step', 'Hoàn thành bài học đầu tiên': 'Finish your first lesson',
    'Nhập môn': 'Beginner', 'Hoàn thành Phần 1': 'Finish Unit 1', 'Chăm chỉ': 'Diligent', 'Học 3 ngày liên tiếp': 'Study 3 days in a row',
    'Kiên trì': 'Persistent', 'Học 7 ngày liên tiếp': 'Study 7 days in a row', 'Hoàn hảo': 'Perfect', '10 bài đạt 3 sao': '10 lessons with 3 stars',
    'Chăm học': 'Hard worker', 'Đạt 500 XP': 'Reach 500 XP', 'Nửa chặng đường': 'Halfway there', 'Hoàn thành một nửa khoá học': 'Finish half of the course',
    'Tốt nghiệp': 'Graduate', 'Hoàn thành cả khoá học': 'Finish the whole course',
    // ----- Trợ lý AI, cài ứng dụng (PWA), đăng nhập Google trên điện thoại -----
    "Trợ lý AI": "AI Coach",
    "Trợ lý AI gợi ý": "AI Coach suggests",
    "Lộ trình": "Roadmap",
    "Trợ lý AI chọn lộ trình học theo ván đấu và lỗi sai của bạn": "The AI coach picks a study path from your games and mistakes",
    "Đọc ván đấu và lỗi sai của bạn để chọn lộ trình học phù hợp": "Reads your games and mistakes to pick the right study path",
    "Lộ trình đề xuất cho bạn": "Your suggested roadmap",
    "Chẩn đoán từ ván của bạn": "Diagnosis from your games",
    "Theo giai đoạn ván": "By game phase",
    "Khai cuộc bạn hay chơi": "Your most played openings",
    "Hỏi trợ lý": "Ask the coach",
    "Thư viện kiến thức": "Knowledge library",
    "Chưa có ván nào": "No games yet",
    "Stockfish 19 chấm xong thì lộ trình sát với lỗi của bạn hơn.": "Once Stockfish 19 analyses them, your plan matches your mistakes more closely.",
    "Nhờ trợ lý nhận xét ván này": "Ask the coach to review this game",
    "Nhờ Trợ lý Royal Gambit nhận xét ván này cùng Stockfish 19": "Ask the Royal Gambit Coach to review this game with Stockfish 19",
    "Ván cờ nổi tiếng": "Famous games",
    "Lịch sử & kiến thức chung": "History & general",
    "Đặt thế này lên bàn": "Set up this position",
    "Tra Wikipedia": "Searching Wikipedia",
    "Nguồn ngoài:": "External sources:",
    "Về đầu": "Start",
    "Lùi": "Back",
    "Tiến": "Forward",
    "Về cuối": "End",
    "Câu hỏi và số liệu ván được gửi tới máy chủ của Royal Gambit (mô hình Gemini 3.5 Flash-Lite của Google) để trả lời, thế cờ có thể được gửi tới Lichess. Stockfish 19 chạy trên máy bạn.": "Your question and game data are sent to the Royal Gambit server (Google's Gemini 3.5 Flash-Lite model) to answer; positions may be sent to Lichess. Stockfish 19 runs on your device.",
    "Ván đấu": "Games",
    "Mới": "New",
    "Bấm Nhận xét để huấn luyện viên phân tích cùng Stockfish 19": "Press Review to let the coach analyse it with Stockfish 19",
    "Bước ngoặt, bài học và bài tập từ ván vừa chơi": "Turning point, lesson and exercise from your last game",
    "Mình hay sai ở đâu và sửa thế nào": "Where I go wrong and how to fix it",
    "Kế hoạch 30 phút hợp với trình độ": "A 30-minute plan for your level",
    "Stockfish 19 + lời giải thích dễ hiểu": "Stockfish 19 plus a clear explanation",
    "Bộ khai cuộc phù hợp với bạn": "Openings that suit you",
    "Nguyên nhân từ các ván đã chấm": "Causes from your analysed games",
    "Kế hoạch ngắn theo lộ trình": "A short plan from your roadmap",
    "Bộ khai cuộc theo Elo": "Openings by Elo",
    "Những gì bạn làm tốt": "What you do well",
    "Các bước để tăng Elo": "Steps to raise your Elo",
    "chính xác": "accuracy",
    "Hoà": "Draw",
    "Trợ lý": "Coach",
    "Trợ lý Royal Gambit": "Royal Gambit Coach",
    "Huấn luyện viên riêng của bạn": "Your personal coach",
    "Trò chuyện": "Chat",
    "Kiến thức": "Knowledge",
    "Trò chuyện với huấn luyện viên": "Chat with your coach",
    "Cuộc trò chuyện mới": "New conversation",
    "Lộ trình cho bạn": "Your plan",
    "Chẩn đoán lối chơi": "Playing-style diagnosis",
    "Khai cuộc của bạn": "Your openings",
    "Thư viện kiến thức cờ vua": "Chess knowledge library",
    "Kiến thức chung": "General knowledge",
    "Nhận xét": "Review",
    "Đặt lên bàn": "Set up on board",
    "Đọc thêm": "Read more",
    "Hỏi huấn luyện viên về bài này": "Ask the coach about this",
    "Nhận xét ván gần nhất": "Review my last game",
    "Điểm yếu lớn nhất": "Biggest weakness",
    "Hôm nay tập gì?": "What to practise today?",
    "Phân tích thế cờ trên bàn": "Analyse the board position",
    "Chọn khai cuộc": "Choose openings",
    "Nhắn cho huấn luyện viên…": "Message your coach…",
    "Tìm: ghim, tốt thông, Lucena, Sicily, nhà vô địch…": "Search: pin, passed pawn, Lucena, Sicilian, champions…",
    "Đang trực tuyến · kiểm tra nước đi bằng Stockfish 19": "Online · moves checked with Stockfish 19",
    "Chế độ cơ bản · chẩn đoán bằng Stockfish 19 trên máy bạn": "Basic mode · diagnosis with Stockfish 19 on your device",
    "Máy chủ tạm bận · đang dùng chế độ cơ bản, 1 phút nữa thử lại": "Server busy · basic mode, retrying in a minute",
    "Stockfish 19 phân tích thế cờ": "Stockfish 19 analysing the position",
    "Xem lại ván với Stockfish 19": "Reviewing the game with Stockfish 19",
    "Stockfish 19 đang chấm ván…": "Stockfish 19 is analysing the game…",
    "Thế cờ đã phân tích": "Analysed position",
    "Thế tàn cuộc": "Endgame position",
    "Cần ít nhất 2 ván đã được Stockfish 19 chấm để chẩn đoán lối chơi.": "At least 2 games analysed by Stockfish 19 are needed for a diagnosis.",
    "Chưa có ván nào trong Nhật ký.": "No games in your history yet.",
    "chưa chấm": "not analysed",
    "Mọi phân tích chạy ngay trên máy bạn (Stockfish 19 và Thư viện kiến thức). Không gửi dữ liệu ra ngoài.": "All analysis runs on your device (Stockfish 19 and the Knowledge library). No data is sent anywhere.",
    "Tự tra Thư viện kiến thức, ván đấu của bạn, máy phân tích Lichess / Stockfish và bảng tàn cuộc trước khi trả lời.": "Looks up the Knowledge library, your games, Lichess / Stockfish analysis and endgame tablebases before answering.",
    "Câu hỏi của bạn cùng số liệu ván cờ cần để trả lời (Elo, điểm yếu, nước đi trong ván) được gửi tới máy chủ AI Gemini 3.5 Flash-Lite của Google; thế cờ cần phân tích được gửi tới Lichess. Bản chấm ván vẫn chạy trên máy bạn bằng Stockfish.": "Your question and the game data needed to answer it (Elo, weaknesses, moves) are sent to Google's Gemini 3.5 Flash-Lite AI server; positions to analyse are sent to Lichess. Game analysis still runs on your device with Stockfish.",
    "Tra Thư viện kiến thức": "Searching the Knowledge library",
    "Đọc hồ sơ lối chơi": "Reading your playing profile",
    "Xem các ván gần đây": "Checking recent games",
    "Xem thế cờ trên bàn": "Looking at the board",
    "Phân tích thế cờ": "Analysing the position",
    "Tra bảng tàn cuộc": "Checking the endgame tablebase",
    "Đã dừng.": "Stopped.",
    "Máy chủ AI tạm thời chưa trả lời được": "The AI server is not responding right now",
    "Trợ lý dùng chế độ cơ bản, khoảng 1 phút sau sẽ thử lại máy chủ.": "The coach uses basic mode and retries the server in about a minute.",
    "AI offline": "Offline AI",
    "Bạn hỏi hơi nhanh, đợi một phút rồi hỏi tiếp nhé.": "You are asking a bit fast, please wait a minute.",
    "Máy chủ AI đang bận.": "The AI server is busy.",
    "Không kết nối được máy chủ AI.": "Could not reach the AI server.",
    "Máy chủ AI gặp lỗi.": "The AI server had an error.",
    "Nhẹ": "Light",
    "Chuẩn": "Standard",
    "mã nguồn mở": "open source",
    "miễn phí": "free",
    "Tắt": "Turn off",
    "Dừng": "Stop",
    "Nguồn:": "Sources:",
    "Đọc cả bài": "Read the article",
    "Hỏi trợ lý về bài này": "Ask the coach about this",
    "Chế độ cơ bản.": "Basic mode.",
    "Hỏi về khai cuộc, tàn cuộc, chiến thuật, ván vừa chơi…": "Ask about openings, endgames, tactics, your last game…",
    "Tìm: ghim, tốt thông, Lucena, Sicily…": "Search: pin, passed pawn, Lucena, Sicilian…",
    "Trợ lý chạy ngay trên máy bạn, dựa trên các ván đã được Stockfish chấm và Thư viện kiến thức. Không gửi dữ liệu ra ngoài.": "The coach runs on your device, using your Stockfish-analysed games and the Knowledge library. No data is sent anywhere.",
    "Mình tìm thấy trong Thư viện kiến thức:": "Here is what I found in the Knowledge library:",
    "Không tìm thấy bài nào. Thử từ khác (có thể gõ không dấu).": "No articles found. Try another word.",
    "Mẫu chiếu hết": "Mating patterns",
    "Chiến lược": "Strategy",
    "Luật cờ": "Rules",
    "Chiến thuật": "Tactics",
    "Trợ lý đang trả lời câu trước, đợi chút nhé.": "The coach is still answering, please wait.",
    "Khai cuộc": "Opening",
    "Trung cuộc": "Middlegame",
    "ván trong nhật ký": "games in history",
    "ván đã chấm": "games analysed",
    "điểm số (thắng + ½ hòa)": "score (wins + ½ draws)",
    "Vì sao tôi hay thua?": "Why do I keep losing?",
    "Hôm nay nên tập gì?": "What should I practise today?",
    "Tôi nên chơi khai cuộc nào?": "Which openings should I play?",
    "Điểm mạnh của tôi là gì?": "What are my strengths?",
    "Làm sao để lên Elo?": "How do I gain Elo?",
    "Hỏi về khai cuộc, tàn cuộc, chiến thuật, Elo…": "Ask about openings, endgames, tactics, Elo…",
    "Câu hỏi cho trợ lý": "Question for the coach",
    "Xin chào! Mình là trợ lý của Royal Gambit. Hãy chọn một câu hỏi bên dưới, hoặc gõ câu hỏi của bạn.": "Hi! I'm the Royal Gambit coach. Pick a question below or type your own.",
    "Trợ lý chạy ngay trên máy bạn, dựa trên các ván đã được Stockfish chấm. Không gửi dữ liệu ra ngoài.": "The coach runs on your device, using games graded by Stockfish. No data leaves your device.",
    "Mình chưa hiểu câu hỏi. Hãy thử một trong các câu gợi ý bên dưới.": "I didn't get that. Try one of the suggested questions below.",
    "Mở phần học": "Open unit",
    "Giải câu đố": "Solve puzzles",
    "Mở Thư viện": "Open library",
    "Xem thế cờ": "View position",
    "Ôn": "Review",
    "Giải câu đố chiến thuật": "Solve tactics puzzles",
    "Giải câu đố: chiến thuật": "Puzzles: tactics",
    "Giải câu đố: mẫu chiếu hết": "Puzzles: mating patterns",
    "Giải câu đố: tàn cuộc": "Puzzles: endgames",
    "Luyện nhận ra mẫu hình nhanh hơn: 3–5 câu mỗi ngày.": "Train pattern recognition: 3–5 puzzles a day.",
    "Ôn thế Lucena và Philidor": "Review the Lucena and Philidor positions",
    "Hai thế tàn cuộc Xe quan trọng nhất, gặp rất thường xuyên.": "The two most important rook endgames, and they come up all the time.",
    "Xem từng nước rồi \"Tập với máy\" tới khi đi đúng mà không cần nhìn.": "Step through the moves, then \"Practise vs computer\" until you can play them without looking.",
    "Chiến thuật quyết định phần lớn ván cờ dưới 1800 Elo.": "Tactics decide most games below 1800 Elo.",
    "Áp dụng điều vừa học. Sau ván, web tự chấm từng nước để trợ lý hiểu bạn hơn.": "Use what you just learned. After the game every move is graded so the coach knows you better.",
    "Các thế cờ lấy từ chính nước sai của bạn, đang đến hạn ôn.": "Positions taken from your own mistakes, due for review.",
    "Phần này còn khoá: bấm \"Nhảy cóc\" để làm bài kiểm tra mở khoá, hoặc học các phần trước.": "This unit is locked: tap \"Jump ahead\" to take the unlock test, or finish the earlier units.",
    "Bạn đã học xong phần này. Chọn một bài để ôn lại.": "You have finished this unit. Pick a lesson to review.",
    "Để mất quân oan": "Losing pieces for nothing",
    "Bỏ lỡ đòn chiến thuật": "Missed tactics",
    "Bỏ lỡ chiếu hết": "Missed mates",
    "Khai cuộc chưa vững": "Shaky openings",
    "Vua kém an toàn": "Unsafe king",
    "Trung cuộc thiếu kế hoạch": "Planless middlegames",
    "Kết thúc ván / tàn cuộc": "Converting / endgames",
    "Cài ứng dụng": "Install app",
    "Cài Royal Gambit như một ứng dụng": "Install Royal Gambit as an app",
    "Cài Royal Gambit lên máy": "Install Royal Gambit",
    "Mở nhanh từ màn hình chính như một ứng dụng, toàn màn hình, chơi với máy cả khi mất mạng.": "Open it from your home screen like an app, full screen, and play the computer even offline.",
    "Ẩn": "Hide",
    "Cài ngay": "Install",
    "Khác": "More",
    "Cài Royal Gambit": "Install Royal Gambit",
    "Dùng như một ứng dụng trên điện thoại và máy tính": "Use it as an app on phone and computer",
    "iPhone / iPad (Safari)": "iPhone / iPad (Safari)",
    "Android (Chrome)": "Android (Chrome)",
    "Máy tính (Chrome, Edge)": "Computer (Chrome, Edge)",
    "Có phiên bản mới của Royal Gambit.": "A new version of Royal Gambit is available.",
    "Cập nhật": "Update",
    "Để sau": "Later",
    "Hồ sơ": "Profile",
    "Rank & Elo": "Rank & Elo",
    "Điều hướng": "Navigation",
    "Đang cài Royal Gambit…": "Installing Royal Gambit…",
    "Đã cài Royal Gambit! Mở từ màn hình chính hoặc menu ứng dụng.": "Royal Gambit is installed! Open it from your home screen or app menu.",
    "Đã có mạng trở lại": "Back online",
    "Mất mạng: vẫn chơi được với máy, câu đố, học cờ": "Offline: you can still play the computer, puzzles and lessons",
    "Mở bằng Chrome": "Open in Chrome",
    "Đã sao chép link, hãy dán vào Chrome / Safari": "Link copied, paste it into Chrome / Safari",
    "Trình duyệt đã chặn cửa sổ đăng nhập Google. Bấm lại nút \"Đăng nhập bằng Google\" (hoặc cho phép cửa sổ bật lên trong cài đặt trình duyệt).": "The browser blocked the Google sign-in window. Tap \"Sign in with Google\" again (or allow pop-ups in your browser settings).",
    "Google không cho đăng nhập trong trình duyệt của Zalo / Facebook / Messenger… Hãy mở web bằng Chrome hoặc Safari (hướng dẫn bên dưới).": "Google doesn't allow sign-in inside the Zalo / Facebook / Messenger… browser. Open the site in Chrome or Safari (see below).",
    "Trình duyệt đang chặn bộ nhớ web (chế độ ẩn danh hoặc chặn cookie). Tắt chế độ đó rồi thử lại.": "The browser is blocking site storage (private mode or blocked cookies). Turn that off and try again.",
    "Trình duyệt không giữ được kết quả đăng nhập Google. Hãy thử lại; nếu vẫn lỗi, chủ web nên đăng web lên Firebase Hosting (xem README).": "The browser lost the Google sign-in result. Try again; if it keeps failing, the site owner should host the site on Firebase Hosting (see README).",
    "Đăng nhập Google không thành công, thử lại sau.": "Google sign-in failed, please try again later.",

    // ----- Bổ sung sau khi quét toàn web ở chế độ English -----
    'Tới lượt bạn': 'Your move', 'Ván đã kết thúc': 'Game over', 'Đã có đối thủ': 'Opponent found', 'Chưa gửi được tin nhắn: đang mất kết nối.': 'Message not sent: connection lost.', 'Bạn đã xin hòa, đang chờ đối thủ trả lời.': 'You already offered a draw, waiting for your opponent.', 'Ván với chính tài khoản của bạn nên không tính rank và Elo': 'A game against your own account does not count for rank or Elo',
    'Tìm trong thư viện kiến thức': 'Search the Knowledge Library', 'Bài học trong web': 'Lessons on this site', 'Mở web trước giờ bắt đầu để được ghép cặp:': 'Open the site before the start time to be paired:', 'Công tước Brunswick & Bá tước Isouard': 'Duke of Brunswick & Count Isouard',
    'Chơi vài ván với máy hoặc Online: Stockfish 19 chấm từng nước và trợ lý sẽ tìm điểm yếu của bạn. Trong lúc chờ, đây là lộ trình theo tiến độ học.': 'Play a few games against the computer or online: Stockfish 19 grades every move and the assistant finds your weaknesses. Meanwhile, here is a plan based on your course progress.',
    'Thiên Hà': 'Galaxy', 'Đổi Hậu': 'Queen trade', 'Thí Hậu': 'Queen sacrifice', 'Tên': 'Name', 'Hoạt động gần nhất': 'Last active', 'Có lỗi, thử lại.': 'Something went wrong, try again.',
    'Ván cờ trên Royal Gambit': 'A game on Royal Gambit', 'Sao chép link này rồi mở bằng Chrome / Safari:': 'Copy this link, then open it in Chrome / Safari:', 'ứng dụng này': 'this app',
    'Ván thắng cũng nên xem lại: tìm 1–2 chỗ đối thủ có thể phòng thủ tốt hơn để lần sau tấn công chắc hơn.': 'Won games are worth reviewing too: find 1–2 places where your opponent could have defended better, so your next attack is more solid.',
    'Chưa có': 'Not set', 'Elo của máy ·': 'Computer Elo ·', 'Chế độ chơi': 'Game mode', 'Mức độ của máy': 'Computer level', 'Màu quân của chủ phòng': 'Host’s colour', 'Phần của trang Trợ lý': 'Assistant page sections', 'Câu hỏi cho Trợ lý Royal Gambit': 'Question for the Royal Gambit Assistant',
    'Trợ lý Royal Gambit: huấn luyện viên riêng, nhận xét ván và lộ trình học': 'Royal Gambit Assistant: your personal coach, game reviews and study plan',
    'Bước ngoặt, bài học và bài tập': 'Turning points, lessons and exercises', 'kiểm tra bằng Stockfish 19': 'checked with Stockfish 19',
    'Bấm nút': 'Tap the', 'Chia sẻ': 'Share', 'ở thanh dưới của Safari': 'button in Safari’s bottom bar', 'Chọn': 'Choose', 'Thêm vào MH chính': 'Add to Home Screen', ': biểu tượng Royal Gambit xuất hiện trên màn hình chính': ': the Royal Gambit icon appears on your home screen',
    'ở góc trên bên phải': 'in the top right corner', 'Cài đặt ứng dụng': 'Install app', '(hoặc': '(or', 'Thêm vào màn hình chính': 'Add to Home screen', 'Bấm biểu tượng': 'Click the icon', 'ở cuối thanh địa chỉ': 'at the end of the address bar', 'Hoặc menu': 'Or the menu', 'Cài đặt Royal Gambit': 'Install Royal Gambit', 'Ứng dụng › Cài đặt trang này': 'Apps › Install this site',
    'mọi mức Elo': 'any Elo', 'Giờ chiếu hết!': 'Now checkmate!',
    'ván': 'games', 'điểm số': 'score', 'Giải': 'Solve', 'Học': 'Learn', 'Ôn ngay': 'Review now', 'chiếu hết': 'checkmate', 'chiến thuật': 'tactics', 'tàn cuộc': 'endgame', 'khai cuộc': 'opening', 'trung cuộc': 'middlegame', 'mẫu chiếu hết': 'mating patterns', 'câu đố chiến thuật': 'tactics puzzles', 'Ôn Sổ luyện lỗi': 'Review the Mistake Notebook',
    'để mất quân oan': 'losing pieces needlessly', 'bỏ lỡ đòn chiến thuật': 'missing tactics', 'bỏ lỡ chiếu hết': 'missing checkmates', 'khai cuộc chưa vững': 'a shaky opening', 'vua kém an toàn': 'an unsafe king', 'trung cuộc thiếu kế hoạch': 'a middlegame without a plan', 'kết thúc ván / tàn cuộc': 'finishing games / endgames',
    'Trước mỗi nước, hỏi: "Đối thủ vừa dọa gì? Sau nước này quân nào của mình không được bảo vệ?"': 'Before each move, ask: “What did my opponent just threaten? After this move, which of my pieces is undefended?”',
    'Mỗi lượt, xét các nước chiếu, ăn quân và đe dọa trước tiên: đòn thắng thường nằm ở đó.': 'Every turn, look at checks, captures and threats first: the winning blow is usually there.',
    'Thuộc các mẫu chiếu hết (hàng cuối, Ả Rập, Boden, chiếu ngạt…) để thấy chúng ngay trong ván.': 'Learn the mating patterns (back rank, Arabian, Boden, smothered…) so you can see them during a game.',
    'Chiếm trung tâm, ra Mã và Tượng trước, nhập thành sớm; đừng đi một quân hai lần khi chưa cần.': 'Take the centre, develop knights and bishops first, castle early, and do not move a piece twice without need.',
    'Nhập thành trước nước 10 và giữ Tốt che Vua; khi Vua đối thủ còn ở giữa, hãy mở trung tâm tấn công.': 'Castle before move 10 and keep the pawns covering your king; when the enemy king is still in the middle, open the centre and attack.',
    'Khi không có chiến thuật: tìm quân kém nhất của mình và đưa nó tới ô tốt hơn, chiếm cột mở bằng Xe.': 'When there are no tactics: find your worst piece, bring it to a better square, and take open files with your rooks.',
    'Khi hơn quân: đổi bớt quân, đưa Vua lên, đẩy Tốt thông. Đừng vội: kiểm tra mỗi nước để không bị pat.': 'When ahead in material: exchange pieces, bring up your king and push a passed pawn. Do not rush: check every move so you do not stalemate.',
    'Đáp 1.e4 bằng 1...e5 (Ván mở)': 'Answer 1.e4 with 1...e5 (Open Game)', 'Đã học xong phần này, ôn lại cho chắc': 'Unit finished, review it to make it stick',
    'Chưa chấm được ván nào (đang bận phân tích ván khác?)': 'No games could be analysed (busy analysing another game?)', 'Chấm các ván chưa phân tích': 'Analyse unanalysed games', 'ở trên.': 'above.',
    ', nước tốt hơn là': ', a better move was', 'Kế hoạch khoảng 20 phút hôm nay:': 'A plan of about 20 minutes for today:', 'Cầm Trắng:': 'As White:', 'Cầm Đen gặp 1.e4:': 'As Black against 1.e4:', 'Cầm Đen gặp 1.d4:': 'As Black against 1.d4:', 'Khai cuộc bạn đang chơi kém nhất:': 'The opening you currently play worst:', 'Giai đoạn bạn chơi tốt nhất là': 'The phase you play best is', 'Bạn ít gặp vấn đề về:': 'You rarely have problems with:',
    'Mình chưa hiểu câu hỏi và cũng chưa tìm thấy bài nào phù hợp trong Thư viện kiến thức. Hãy thử một câu gợi ý bên dưới, hoặc gõ không dấu / từ khoá ngắn hơn (ví dụ: ghim, tốt thông, Lucena).': 'I did not understand the question and found no matching article in the Knowledge Library. Try a suggestion below, or a shorter keyword (for example: pin, passed pawn, Lucena).',
    'Máy chủ đang đông người dùng, bạn thử lại sau ít phút nhé.': 'The server is busy, please try again in a few minutes.', 'Không kết nối được máy chủ của trợ lý.': 'Could not connect to the assistant’s server.', 'Máy chủ đang đông, đang thử lại…': 'The server is busy, retrying…', 'Mình chưa nghĩ ra câu trả lời, bạn hỏi lại theo cách khác nhé.': 'I could not come up with an answer, please try asking another way.', 'Máy chủ của trợ lý gặp lỗi.': 'The assistant’s server had an error.', 'Stockfish 19 đang chấm ván': 'Stockfish 19 is analysing the game',
    'Chơi vài ván với máy hoặc Online: Stockfish 19 chấm từng nước và trợ lý sẽ tìm điểm yếu của bạn, rồi xây lộ trình riêng cho bạn.': 'Play a few games against the computer or online: Stockfish 19 grades every move, and the assistant finds your weaknesses and builds a plan for you.',
    'Chơi vài ván từ thế xuất phát để thấy khai cuộc bạn hay chơi và tỉ lệ điểm của từng khai cuộc.': 'Play a few games from the starting position to see your common openings and your score in each.',
    'Chưa có ván nào trong Nhật ký. Chơi một ván với máy hoặc Online, ván sẽ hiện ở đây để trợ lý nhận xét.': 'No games in your History yet. Play a game against the computer or online and it will appear here for the assistant to review.',
    'Nhận xét ván gần nhất của tôi': 'Review my latest game', 'Điểm yếu lớn nhất trong lối chơi của tôi là gì và sửa thế nào?': 'What is the biggest weakness in my play and how do I fix it?', 'Hôm nay tôi nên tập gì trong khoảng 30 phút?': 'What should I practise today for about 30 minutes?', 'Phân tích thế cờ đang trên bàn giúp tôi': 'Analyse the position on the board for me', 'Tôi nên chơi khai cuộc nào với trình độ của mình?': 'Which openings should I play at my level?',
    'Chào bạn, hôm nay mình giúp gì cho bạn?': 'Hi there, how can I help you today?', 'Mình đọc các ván của bạn, kiểm tra từng biến cờ bằng Stockfish 19 và tra Thư viện kiến thức trước khi trả lời.': 'I read your games, check every line with Stockfish 19 and look things up in the Knowledge Library before answering.',
    'Mình đọc các ván đã được Stockfish 19 chấm để tìm điểm yếu và gợi ý lộ trình. Gõ một khái niệm (ghim, Lucena, Sicily…) để tra Thư viện kiến thức.': 'I read games analysed by Stockfish 19 to find weaknesses and suggest a study plan. Type a concept (pin, Lucena, Sicilian…) to search the Knowledge Library.',
    'Điểm cần cải thiện nhất:': 'What to improve most:', 'Chơi vài ván để trợ lý tìm điểm yếu và xây lộ trình riêng cho bạn.': 'Play a few games so the assistant can find your weaknesses and build a plan for you.',
    // ----- Tháng 12/2026: Puzzle Rush, luyện toạ độ, Cờ 960, bạn bè, contest nâng cấp -----
    "Cờ 960": "Chess960", "Cờ thường": "Standard", "Biến thể": "Variant",
    "Ván Cờ 960 không tính Elo (chơi để luyện tư duy, không cần thuộc khai cuộc)": "Chess960 games are unrated (play to train your thinking, no opening theory needed)", "Cờ 960 (Fischer Random): hàng quân sau xếp ngẫu nhiên, không cần học khai cuộc": "Chess960 (Fischer Random): the back rank is shuffled, no opening theory needed", "Biến thể: Cờ 960 (không tính Elo).": "Variant: Chess960 (unrated).",
    "màu ngẫu nhiên": "random colour", "Màu ngẫu nhiên": "Random colour", "chuỗi thắng": "win streak",
    "🔥 chuỗi thắng": "🔥 win streak", "thưởng chuỗi thắng": "win-streak bonus", "Đây là vòng cuối, chờ các ván khác kết thúc để chốt kết quả": "This is the last round; wait for the other games to finish for the final result",
    "Xem bảng ghép": "View pairings", "Giới hạn Elo không hợp lệ (0–3500, Elo tối thiểu phải nhỏ hơn tối đa).": "Invalid Elo limits (0–3500, minimum must be below maximum).", "Số người tối đa phải từ 2 đến 1000 (để trống nếu không giới hạn).": "Max players must be 2–1000 (leave empty for no limit).",
    "Hệ Thuỵ Sĩ cần từ 2 đến 15 vòng.": "Swiss needs 2 to 15 rounds.", "Mỗi vòng quá ngắn so với thời gian mỗi ván. Hãy giảm số vòng, tăng thời lượng hoặc chọn thời gian ván ngắn hơn.": "Each round is too short for the time control. Use fewer rounds, a longer duration or a faster time control.", "Elo của bạn nằm ngoài giới hạn của contest này.": "Your Elo is outside this contest's limits.",
    "Contest đã đủ số người tối đa.": "This contest is full.", "Contest chính thức của Royal Gambit": "Official Royal Gambit contest", "Giải cờ vua cấp phường": "Ward-level chess tournament",
    "Giải cờ vua cấp thành phố": "City-level chess tournament", "CẤP PHƯỜNG": "WARD", "CẤP THÀNH PHỐ": "CITY",
    "Đấu trường": "Arena", "mỗi ván": "per game", "Hệ Thuỵ Sĩ": "Swiss",
    "Đăng ký trước · đến giờ web tự ghép cặp · Đấu trường hoặc Hệ Thuỵ Sĩ · Top 3 nhận huy chương": "Register in advance · automatic pairing at start time · Arena or Swiss · Top 3 win medals", "Đăng ký trước": "Register in advance", "đến giờ web tự ghép cặp": "automatic pairing at start time",
    "Đấu trường hoặc Hệ Thuỵ Sĩ": "Arena or Swiss", "Top 3 nhận huy chương": "Top 3 win medals", "Thắng +2": "Win +2",
    "Hòa +1": "Draw +1", "Thua 0": "Loss 0", "Thua 0.": "Loss 0.",
    "Thắng +2 · Hòa +1 · Thua 0": "Win +2 · Draw +1 · Loss 0", "Chuỗi thắng: từ ván thắng thứ 3 liên tiếp mỗi ván thắng +4": "Win streak: from the 3rd win in a row, each win scores +4", "Chỉ ván từ 4 nước trở lên, bắt đầu trong giờ contest mới được tính": "Only games of 4+ moves started during the contest count",
    "Kết thúc: hạng 1, 2, 3 nhận huy chương Vàng, Bạc, Đồng": "At the end: places 1, 2, 3 win gold, silver and bronze medals", "Miễn đấu / đối thủ vắng mặt +2": "Bye / opponent no-show +2", "Bằng điểm xét hệ số Buchholz (BH)": "Ties broken by Buchholz (BH)",
    "Chưa ghép cặp: bảng ghép được tạo khi người chơi đầu tiên vào vòng.": "Not paired yet: pairings are made when the first player enters the round.", "(bạn)": "(you)", "Hệ số Buchholz: tổng điểm các đối thủ đã gặp": "Buchholz: total points of the opponents you have played",
    "Elo của bạn ngoài giới hạn": "Your Elo is outside the limits", "Đã đủ người": "Full", "Mỗi vòng web tự đưa bạn vào phòng với đúng đối thủ được ghép. Đối thủ không vào trong vài phút thì bạn được xử thắng.": "Each round the site takes you into a room with your paired opponent. If they do not show up within a few minutes, you win by forfeit.",
    "Đối thủ vòng này không vào trận.": "Your opponent for this round did not show up.", "đối thủ": "opponent", "đã xong": "done",
    "bạn đã đấu xong vòng này": "you have finished this round", "bạn được miễn đấu (+2)": "you have a bye (+2)", "đối thủ vắng mặt, bạn được xử thắng": "opponent absent, you win by forfeit",
    "bạn vào muộn nên đối thủ được xử thắng": "you joined late, so your opponent wins by forfeit", "bạn vào quá muộn để đấu vòng này": "you joined too late to play this round", "bạn không có tên trong bảng ghép vòng này": "you are not in this round's pairings",
    "Nhân bản contest": "Duplicate contest", "(bản sao)": "(copy)", "Nhân bản": "Duplicate", "Sửa contest": "Edit contest",
    "Contest đã bắt đầu: chỉ sửa được tên, mô tả và nhãn.": "The contest has started: only the name, description and label can be changed.", "Đã chép mọi tuỳ chọn của contest cũ. Chọn giờ bắt đầu mới rồi bấm Tạo contest.": "All options were copied from the old contest. Pick a new start time, then press Create contest.", "Chọn giờ bắt đầu.": "Choose a start time.",
    "Xem trước": "Preview", "Chưa chọn giờ bắt đầu": "No start time yet", "Thắng +2 (từ ván thắng thứ 3 liên tiếp: +4) · Hòa +1 · Thua 0.": "Win +2 (from the 3rd win in a row: +4) · Draw +1 · Loss 0.",
    "Thắng +2 (từ ván thắng thứ 3 liên tiếp: +4)": "Win +2 (from the 3rd win in a row: +4)", "Arena hoặc hệ Thuỵ Sĩ · gắn nhãn Official, cấp phường, cấp thành phố": "Arena or Swiss · Official, ward or city labels", "Thiết lập giải đấu, người chơi đăng ký trước giờ bắt đầu": "Set up a tournament; players register before it starts",
    "VD: Giải cờ nhanh học sinh tháng 12": "E.g. December student rapid tournament", "Mô tả": "Description", "· không bắt buộc": "· optional",
    "Giải thưởng, đối tượng, lưu ý cho người chơi…": "Prizes, who can play, notes for players…", "Nhãn contest": "Contest label", "Không gắn nhãn": "No label",
    "Không nhãn": "No label", "Giải giao lưu": "Friendly event", "Giải chính thức": "Official event",
    "Giải trong phường": "Within the ward", "Giải toàn thành phố": "Across the city", "Thể thức": "Format",
    "Đấu trường (Arena)": "Arena", "Hệ Thuỵ Sĩ (Swiss)": "Swiss", "Arena · xong ván là ghép ngay ván mới, chơi càng nhiều càng nhiều điểm": "Arena · a new game right after each one; the more you play, the more you score",
    "Swiss · chia vòng, mỗi vòng gặp người ngang điểm, không gặp lại": "Swiss · played in rounds against players on equal points, no rematches", "xong ván là ghép ngay ván mới, chơi càng nhiều càng nhiều điểm": "a new game right after each one; the more you play, the more you score", "chia vòng, mỗi vòng gặp người ngang điểm, không gặp lại": "played in rounds against players on equal points, no rematches",
    "Số vòng": "Rounds", "2–15 vòng": "2–15 rounds", "Bớt một vòng": "One round fewer",
    "Thêm một vòng": "One more round", "Thưởng chuỗi thắng": "Win-streak bonus", "Từ ván thắng thứ 3 liên tiếp, mỗi ván thắng được +4 thay vì +2": "From the 3rd win in a row, each win scores +4 instead of +2",
    "Thời gian mỗi ván": "Time per game", "Lịch thi đấu": "Schedule", "Điều kiện tham gia": "Entry requirements",
    "để trống = không giới hạn": "empty = no limit", "Elo tối thiểu": "Min Elo", "Elo tối đa": "Max Elo",
    "Số người tối đa": "Max players", "Không giới hạn": "No limit", "Đã tạo contest! Người chơi có thể đăng ký tới giờ bắt đầu.": "Contest created! Players can register until it starts.",
    "Đã lưu thay đổi.": "Changes saved.", "Mở đăng ký ngay khi tạo": "Registration opens once created", "Sống còn": "Survival",
    "Tìm ô": "Find the square", "Đọc ô": "Name the square", "Rush 3 phút": "Rush 3 min",
    "Rush 5 phút": "Rush 5 min", "Rush sống còn": "Rush survival", "Toạ độ · tìm ô": "Coordinates · find",
    "Toạ độ · đọc ô": "Coordinates · name", "Toạ độ": "Coordinates", 
    "Bảng kỷ lục cần bản toàn cầu (Firebase). Kỷ lục của bạn vẫn được lưu trên máy này.": "The record table needs the online version (Firebase). Your records are still saved on this device.", "Không tải được bảng kỷ lục.": "Could not load the record table.",
    "Chưa có kỷ lục nào. Hãy là người đầu tiên!": "No records yet. Be the first!", "câu": "puzzles", "ô": "squares",
    "🏆 Kỷ lục mới!": "🏆 New record!", "Kỷ lục mới!": "New record!", "Chơi lại": "Play again",
    "Giải càng nhiều câu càng tốt · câu sau khó hơn · sai 3 lần là hết lượt": "Solve as many as you can · each puzzle is harder · 3 mistakes and you are out", "Giải càng nhiều câu càng tốt": "Solve as many as you can", "câu sau khó hơn": "each puzzle is harder",
    "sai 3 lần là hết lượt": "3 mistakes and you are out", "Luyện toạ độ": "Coordinate training", "30 giây · nhớ tên từng ô để đọc ván và ghi biên bản nhanh hơn": "30 seconds · learn every square to read games and keep score faster",
    "nhớ tên từng ô để đọc ván và ghi biên bản nhanh hơn": "learn every square to read games and keep score faster", "30 giây": "30 seconds", "Bảng kỷ lục": "Record table",
    "Đã bắt đầu lượt mới": "New run started", "Không tải được kho câu đố. Kiểm tra mạng rồi thử lại.": "Could not load the puzzle set. Check your connection and try again.", "câu đúng": "solved",
    "Kết thúc lượt": "End run", "Bạn đã kết thúc lượt": "You ended the run", "Sai 3 lần": "3 mistakes",
    "Đã rời Puzzle Rush": "Left Puzzle Rush", "Hết giờ": "Time is up", "Bấm \"Bắt đầu\", rồi bấm đúng ô được gọi tên.": "Press \"Start\", then click the square that is named.",
    "Bấm \"Bắt đầu\", rồi chọn tên của ô được tô sáng.": "Press \"Start\", then pick the name of the highlighted square.", "Ô được tô sáng là ô nào?": "Which square is highlighted?", "Hết 30 giây": "30 seconds are up",
    "không giới hạn": "unlimited",
    "30 giây · càng nhiều ô đúng càng tốt": "30 seconds · as many correct squares as you can", "càng nhiều ô đúng càng tốt": "as many correct squares as you can", "Kiểu luyện": "Mode",
    "Tìm ô (bấm ô được gọi tên)": "Find the square (click the named square)", "Đọc ô (chọn tên ô được tô)": "Name the square (pick the highlighted square's name)", "Hướng bàn cờ": "Board orientation",
    "Nhìn từ phía Trắng": "From White's side", "Nhìn từ phía Đen": "From Black's side", "Hiện toạ độ": "Show coordinates",
    "ô đúng": "correct squares", "tìm nước mạnh nhất": "find the best move", "Tìm nước mạnh nhất.": "Find the best move.",
    "Trắng đi": "White to move", "Đen đi": "Black to move", "Bạn bè và thách đấu trực tiếp cần bản toàn cầu (Firebase).": "Friends and direct challenges need the online version (Firebase).",
    "Đăng nhập để kết bạn và thách đấu trực tiếp.": "Sign in to add friends and challenge them directly.", "Đang online": "Online", "Đang chơi": "Playing",
    "Ngoại tuyến": "Offline", "Tên đăng nhập của bạn bè": "Friend's username", "Tên bạn bè": "Friend's name",
    "Kết bạn": "Add friend", "Thách đấu": "Challenge", "Xoá khỏi danh sách bạn bè": "Remove from friends",
    "Chưa có bạn bè. Nhập tên đăng nhập ở trên, hoặc bấm \"Kết bạn\" trên trang hồ sơ của người khác.": "No friends yet. Enter a username above, or press \"Add friend\" on someone's profile.", "Đang tìm…": "Searching…", "Không thể tự kết bạn với chính mình.": "You cannot add yourself as a friend.",
    "Danh sách bạn bè tối đa 100 người.": "You can have at most 100 friends.", "Hãy đăng nhập trước.": "Please sign in first.", "Không có mạng, thử lại sau.": "No connection, try again later.",
    "Bạn đang ở trong phòng hoặc ván khác. Hãy rời phòng trước.": "You are already in another room or game. Leave it first.", "Không tạo được phòng, thử lại sau.": "Could not create a room, try again later.", "Không gửi được lời mời. Phòng vẫn mở: hãy gửi mã phòng cho bạn.": "Could not send the invite. The room is still open: send the room code to your friend.",
    "Nhận lời": "Accept", "Bạn bè": "Friends", "bạn bè · thách đấu trực tiếp": "friends · direct challenge",
    "Mời chơi một ván": "Invite to a game", "Chỉ thách đấu được bạn đang online": "You can only challenge friends who are online", "Chỉ thách đấu được khi bạn ấy đang online": "You can only challenge them while they are online",
    "Lời thách đấu đã hết hạn.": "The challenge has expired.", "cầm Trắng": "plays White", "cầm Đen": "plays Black",
    // ----- Giao diện mới: Luyện toạ độ, Câu đố -----
    "Bấm ô được gọi tên": "Click the named square", "Chọn tên ô được tô": "Name the highlighted square", "Thời gian còn lại": "Time left",
    "Ô cần tìm sẽ hiện ở đây": "The square to find appears here", "Web gọi tên một ô (ví dụ e4), bạn bấm đúng ô đó trên bàn cờ.": "The site names a square (for example e4); click that square on the board.",
    "Web tô sáng một ô, bạn chọn đúng tên ô (phím 1–4).": "The site highlights a square; pick its name (keys 1–4).", "Kỷ lục": "Record", "Chuỗi đúng dài nhất": "Longest streak", "Lần bấm sai": "Wrong clicks", "Bạn đã giải hết các câu ở mục này!": "You have solved every puzzle here!",
  };

  // Mẫu câu có biến: [tiếng Việt, tiếng Anh], {0} {1}… là phần thay đổi
  const TPL = [
    ["Đang chấm ván {0}/{1}…", "Analysing game {0}/{1}…"],
    ["Đang chấm ván {0}/{1} · {2}%", "Analysing game {0}/{1} · {2}%"],
    ["Chấm {0} ván gần nhất", "Analyse the latest {0} games"],
    ["Đã chấm xong {0} ván", "Finished analysing {0} games"],
    ["Ôn {0} thế cờ trong Sổ luyện lỗi", "Review {0} positions in the Mistake Notebook"],
    ["Chơi một ván với {0}", "Play a game against {0}"],
    ["Học tiếp phần \"{0}\"", "Continue the unit \"{0}\""],
    ["Ôn khai cuộc: {0}", "Review the opening: {0}"],
    ["{0} ván · {1}T {2}H {3}B", "{0} games · {1}W {2}D {3}L"],
    ["{0} ván · {1}T {2}H {3}B · {4}%", "{0} games · {1}W {2}D {3}L · {4}%"],
    ['Đang tìm đối thủ · {0}…', 'Finding an opponent · {0}…'], ['Thời gian: {0}', 'Time: {0}'],
    ['Elo của máy · {0}', 'Computer Elo · {0}'],
    ['Đồng hồ: {0} phút mỗi bên, cộng {1} giây mỗi nước.', 'Clock: {0} minutes per side, plus {1} seconds per move.'], ['Đồng hồ: {0} phút mỗi bên.', 'Clock: {0} minutes per side.'],
    ['độ sâu {0}', 'depth {0}'],
    ['Đã gửi mã 6 số tới {=0}', 'A 6-digit code was sent to {0}'], ['Đã gửi mã 6 số tới {=0}. Mở Gmail rồi nhập mã vào đây.', 'A 6-digit code was sent to {0}. Open Gmail and enter it here.'],
    ['Gửi lại mã ({=0}s)', 'Resend code ({0}s)'], ['Mã xác nhận không đúng (còn {=0} lần thử)', 'Incorrect code ({0} tries left)'],
    ['Đang dùng: {=0}', 'Current: {0}'], ['Đã lưu Gmail khôi phục: {=0}', 'Recovery Gmail saved: {0}'], ['Đã bật: thông báo sẽ được gửi về {=0}', 'On: notifications will be sent to {0}'],
    ['Độ mạnh: {0}', 'Strength: {0}'], ['Cần ít nhất 3 ký tự (còn thiếu {=0})', 'Needs at least 3 characters ({0} more)'],
    ['Lượt {0} đi', '{0} to move'], ['Chiếu hết! {0} thắng', 'Checkmate! {0} wins'], ['{0} – {1} thắng', '{0} – {1} wins'], ['Hòa – {0}', 'Draw – {0}'],
    ['{0} hết giờ', '{0} ran out of time'], ['{0} hết giờ nhưng {1} không đủ quân chiếu hết', '{0} ran out of time but {1} cannot mate'],
    ['{0} thắng!', '{0} wins!'], ['{0} xin thua', '{0} resigns'], ['{0} xin thua?', 'Does {0} resign?'],
    ['Thay phiên nhau đi', 'Take turns'], ['Đang đấu với {0}', 'Playing {0}'], ['{0} Elo', '{0} Elo'],
    ['Bạn cầm {0}', 'You play {0}'], ['{0} · Máy', '{0} · Computer'], ['Máy {0}', 'Computer {0}'], ['Máy · {0}', 'Computer · {0}'],
    ['Đánh giá thế cờ (ước lượng): {0} {1}', 'Evaluation (estimate): {0} {1}'], ['cân bằng', 'equal'],
    ['Đấu với máy {0} ({1} Elo) có tính Elo, không tính rank', 'Rated vs computer {0} ({1} Elo), Elo only, no rank'],
   
    ['Bạn thắng bằng chiếu hết sau {0} nước. Kết thúc gọn!', 'You won by checkmate in {0} moves. Clean finish!'],
    ['Bạn bị chiếu hết sau {0} nước. Hãy chú ý an toàn vua ở tàn cuộc.', 'You were mated after {0} moves. Watch your king\'s safety.'],
    ['{0} thắng bằng chiếu hết sau {1} nước.', '{0} won by checkmate after {1} moves.'], ['Ván kết thúc sớm ({0} nước): {1}.', 'The game ended early ({0} moves): {1}.'],
    ['Hòa vì hết nước đi (pat) sau {0} nước — vua không bị chiếu nhưng không còn nước hợp lệ.', 'Stalemate after {0} moves — the king is not in check but has no legal moves.'],
    ['Hòa sau {0} nước ({1}).', 'Draw after {0} moves ({1}).'], ['Ván dừng sau {0} nước.', 'The game stopped after {0} moves.'],
    ['Ván dài {0} nước: có sự giằng co ở trung cuộc/tàn cuộc.', 'A long game of {0} moves: a real fight in the middlegame/endgame.'],
    ['{0} chưa nhập thành — vua dễ bị tấn công giữa bàn.', '{0} did not castle — the king is exposed in the centre.'],
    ['{0} đưa Hậu ra rất sớm (nước {1}:', '{0} brought the queen out very early (move {1}:'],
    ['Bạn mất Hậu ở nước thứ {0}. Đây thường là bước ngoặt — hãy kiểm tra ô bị tấn công trước khi để Hậu đứng trên đường nguy hiểm.', 'You lost your queen on move {0}. That is usually the turning point — check attacked squares before placing your queen.'],
    ['Đối thủ mất Hậu ở nước {0} — bạn đã tận dụng tốt cơ hội.', 'Your opponent lost their queen on move {0} — well taken.'],
    ['Có tới {0} lần chiếu trong ván — nhịp tấn công khá cao.', '{0} checks in this game — a sharp, attacking game.'],
    ['Lợi thế chất liệu nghiêng về {0} ({1}–{2} điểm tạm tính).', 'Material favoured {0} ({1}–{2} by rough count).'],
    ['Điểm đáng chú ý: {0} dùng Hậu đổi quân nhỏ tại', 'Notable: {0} traded the queen for a minor piece on'],
    ['(nước {0}) — thường là thiệt lớn trừ khi có chiếu hết hoặc bắt lại ngay.', '(move {0}) — usually a big loss unless it leads to mate or an immediate recapture.'],
    ['(nước {0}) của {1} có vẻ đổi quân bất lợi.', '(move {0}) by {1} looks like a bad trade.'],
    ['Online với {=0}', 'Online vs {0}'], ['Độ chính xác {0}%', 'Accuracy {0}%'], ['{0} hớ', '{0} blunders'], ['{0} sai', '{0} mistakes'], ['{0} thiếu chính xác', '{0} inaccuracies'],
    ['Lỗi đáng tiếc nhất: nước {0} {1}, nên đi {2}.', 'Costliest mistake: move {0} {1}; better was {2}.'],
    ['Đã thêm {0} thế cờ vào Sổ luyện lỗi · Ôn ngay', 'Added {0} positions to your Mistake Notebook · Review now'],
    ['Lên rank {0}!', 'Promoted to {0}!'], ['Xuống rank {0}', 'Demoted to {0}'], ['+{0} điểm', '+{0} pts'],
    ['Web sẽ tự ghép ván contest tiếp theo sau {0} giây', 'The next contest game will be paired in {0} seconds'],
    ['Rank cao nhất · Tổng {0} exp', 'Top rank · {0} exp total'], ['{0}/{1} exp tới sao tiếp theo', '{0}/{1} exp to the next star'], ['Tổng {0} exp', '{0} exp total'],
    ['Rank chỉ tính ván Online', 'Rank counts online games only'], ['{0} exp = 1 sao', '{0} exp = 1 star'], ['đủ {0} sao thì lên rank tiếp theo.', '{0} stars to reach the next rank.'],
    ['từ {0} exp', 'from {0} exp'], ['{0} exp', '{0} exp'], ['{0} phút trước', '{0} min ago'], ['{0} giờ trước', '{0} h ago'], ['{0} ngày trước', '{0} days ago'],
    ['Hoạt động {0}', 'Active {0}'], ['{0} huy chương', '{0} medals'], ['{0} ván', '{0} games'], ['Cao nhất {0}', 'Peak {0}'], ['Thấp nhất {0}', 'Low {0}'],
    ['Mở contest "{=0}"', 'Open contest "{0}"'], ['Hạng {0}/{1}', 'Place {0}/{1}'], ['{0} điểm', '{0} pts'], ['Nếu bạn đấu với {=0}', 'If you played {0}'],
    ['{0}/{1} bài', '{0}/{1} lessons'], ['{0} nước', '{0} moves'], ['Huy chương {0}', '{0} medal'], ['{0} huy chương {1}', '{0} {1} medals'],
    ['Xem hồ sơ {=0}', 'View {0}\'s profile'], ['{0}/{1} exp tới sao tiếp theo · còn {2} exp lên {3}', '{0}/{1} exp to the next star · {2} exp to {3}'],
    ['còn {0} exp lên', '{0} exp to'], ['Rank cao nhất · {0} exp', 'Top rank · {0} exp'],
    ['Không tải được danh sách (mã lỗi: {=0}). {1}', 'Could not load the list (error: {0}). {1}'], ['{0} người chơi', '{0} players'], ['{0} admin', '{0} admins'], ['{0} bị mute chat', '{0} muted'],
    ['bởi {=0}', 'by {0}'], ['Đã cấp danh hiệu {=0} cho {=1}.', 'Granted the {0} title to {1}.'], ['Đã gỡ danh hiệu của {=0}.', 'Removed {0}\'s title.'],
    ['Mute chat của {=0}?\n(Tuỳ chọn) Lý do:', 'Mute {0}\'s chat?\n(Optional) Reason:'], ['Bỏ mute chat cho {=0}?', 'Unmute {0}?'],
    ['Đã mute chat của {=0}. Họ không gửi được tin nhắn trong ván online.', 'Muted {0}. They cannot send messages in online games.'], ['Đã bỏ mute chat cho {=0}.', 'Unmuted {0}.'],
    ['Cấp quyền admin cho {=0}?', 'Make {0} an admin?'], ['Thu hồi quyền admin của {=0}?', 'Revoke {0}\'s admin rights?'], ['Đã cấp quyền admin cho {=0}.', '{0} is now an admin.'],
    ['Đã thu hồi quyền admin của {=0}.', 'Revoked {0}\'s admin rights.'], ['Admin đã mute chat của {=0}.', 'An admin muted {0}\'s chat.'],
    ['{0} thế cờ đến hạn', '{0} positions due'], ['Cúp Phần {0}', 'Unit {0} trophy'], ['Đã hoàn thành Phần {0}!', 'Unit {0} complete!'],
    ['Học xong {0} bài để nhận cúp Phần {1}', 'Finish {0} lessons to earn the Unit {1} trophy'], ['{0} ván hôm nay', '{0} games today'],
    ['{0} ngày', '{0} days'], ['{0} giờ', '{0} h'], ['{0} phút', '{0} min'], ['{0} ngày {1} giờ', '{0} d {1} h'],
    ['Ván được chia sẻ: {=0}', 'Shared game: {0}'],
    ['Có {=0} khung', '{0} frames'],
    ['Đã cấp khung {=0} cho {=1}.', 'Granted the {0} frame to {1}.'],
    ['Đã thu hồi khung {=0} của {=1}.', 'Revoked the {0} frame from {1}.'],
    ['Đã thu hồi tất cả khung của {=0}.', 'Revoked all frames from {0}.'],
    ['Thu hồi tất cả khung của {=0}?', 'Revoke all frames from {0}?'],
    ['Chủ web vừa cấp cho bạn khung avatar {=0}! Vào Hồ sơ › Cài đặt để đeo.', 'The site owner granted you the {0} avatar frame! Open Profile › Settings to wear it.'],
    ['Ván Online với {=0} lần trước không phân định được nên bị huỷ, không ai mất Elo.', 'Your last Online game with {0} could not be decided, so it was cancelled with no Elo change.'],
    ['Trọng tài xử bạn thắng ván Online với {=0} lần trước.', 'The arbiter awarded you the win in your last Online game with {0}.'],
    ['Trọng tài xử bạn thua ván Online với {=0} lần trước vì mất kết nối.', 'The arbiter ruled you lost your last Online game with {0} because of a lost connection.'],
    ['Elo của bạn: {=0}', 'Your Elo: {0}'],
    ['Đang tìm trong Elo {=0}–{=1} · {=2} người khác đang tìm', 'Searching Elo {0}–{1} · {2} other players searching'],
    ['Đang tìm trong Elo {=0}–{=1}', 'Searching Elo {0}–{1}'],
    ['Đang tìm trong mọi mức Elo · {=0} người khác đang tìm', 'Searching all Elo levels · {0} other players searching'],
    ['Không tải được danh sách contest (mã lỗi: {=0}). Hãy thử lại sau.', 'Could not load contests (error: {0}). Please try again later.'],
    ['tạo bởi {=0}', 'by {0}'], ['Chúc mừng! Bạn giành huy chương {0} (hạng {1}) – huy chương đã được thêm vào trang Hồ sơ.', 'Congratulations! You won {0} (place {1}) – it has been added to your profile.'],
    ['Bạn xếp hạng {0}/{1}.', 'You placed {0}/{1}.'], ['{0} thắng', '{0} wins'], ['Còn {0}', '{0} left'], ['còn {0}', '{0} left'], ['Bắt đầu sau {0}', 'Starts in {0}'],
    ['Không đọc được nước "{=0}" (nước thứ {=1}). Hãy kiểm tra lại PGN.', 'Could not read the move "{0}" (move {1}). Please check the PGN.'],
    ['Đã nhập {=0} nước. Stockfish đang phân tích… {=1}%', 'Imported {0} moves. Stockfish is analysing… {1}%'],
    ['Đã nhập {=0} nước. Stockfish đang phân tích… 0%', 'Imported {0} moves. Stockfish is analysing… 0%'],
    ['Đã khôi phục ván đang dở ({=0} nước)', 'Restored your unfinished game ({0} moves)'],
    ['Hòa – {0}', 'Draw – {0}'], ['Lượt {0} đi – đang bị chiếu!', '{0} to move – in check!'],
    ['{0} Chuỗi câu đố hôm nay: {1} ngày.', '{0} Daily puzzle streak: {1} days.'],
    ['{0} ngày {1} giờ', '{0} d {1} h'], ['{0} phút trước', '{0} min ago'], ['{0} giờ trước', '{0} h ago'], ['{0} ngày trước', '{0} days ago'],
    ['Khai cuộc: {0} ({=1})', 'Opening: {1}'], ['Máy {0}', 'Computer {0}'], ['Online với {=0}', 'Online vs {0}'],
    ['{0} (mở)', '{0} (open)'], ['{0} (đã xong)', '{0} (done)'], ['{0} (đang khoá)', '{0} (locked)'],
    ['Xoá contest "{=0}" cùng toàn bộ bảng điểm? Không thể hoàn tác.', 'Delete contest "{0}" and all its standings? This cannot be undone.'],
    ['Xoá contest "{=0}" cùng toàn bộ bảng điểm? Không thể hoàn tác.\n\nContest đang diễn ra: các ván đang đấu sẽ không được tính nữa.', 'Delete contest "{0}" and all its standings? This cannot be undone.\n\nThe contest is live: games in progress will no longer count.'],
    ['Xoá contest "{=0}" cùng toàn bộ bảng điểm? Không thể hoàn tác.\n\nHuy chương của contest này cũng sẽ bị xoá khỏi hồ sơ người chơi.', 'Delete contest "{0}" and all its standings? This cannot be undone.\n\nIts medals will also be removed from players\' profiles.'],
    ['Đã xoá contest "{=0}".', 'Contest "{0}" deleted.'], ['Đã xoá contest "{=0}"', 'Contest "{0}" deleted'],
    ['Ván Online với {=0} lần trước bị tính thua vì bạn thoát trang giữa ván.', 'Your last online game against {0} was counted as a loss because you left the page mid-game.'],
    ['còn {0}', '{0} left'],
    ['{0} Nếu không quay lại trong {1} giây, đối thủ sẽ bị xử thua.', '{0} If they are not back within {1} seconds, they lose by forfeit.'],
    ['huỷ ván sau {0} giây', 'game cancelled in {0} s'], ['xử thắng sau {0} giây', 'you win in {0} s'],
    ['Mute chat của {=0}?\n(Tuỳ chọn) Lý do:', 'Mute {0}\'s chat?\n(Optional) Reason:'],
    ['{0} thế cờ đến hạn ôn hôm nay', '{0} positions due today'], ['{0} thế cờ lấy từ ván của bạn', '{0} positions from your games'], ['{0} đã thuộc', '{0} mastered'],
    ['độ chính xác TB {0}%', 'avg accuracy {0}%'], ['Ôn ngay ({0})', 'Review now ({0})'], ['Bài {0}/{1}', 'Lesson {0}/{1}'], ['{0} thử thách', '{0} challenges'],
    ['Giờ chiếu hết trong {0} nước!', 'Now mate in {0}!'],
    ['Gửi tới {=0}', 'Sent to {0}'],
    ['Đã đồng bộ với tài khoản {=0} · {1} ván · bấm để đồng bộ lại', 'Synced with account {0} · {1} games · tap to sync again'], ['Đã bật: thông báo contest sẽ được gửi về {=0}', 'On: contest notifications will be sent to {0}'],
    ['Chế độ khách không {0} được. Đăng nhập hoặc đăng ký tài khoản (miễn phí)?', 'Guests cannot {0}. Sign in or create a free account?'],
    ['Lỗi đáng tiếc nhất của bạn: nước {=0} {=1}, nên đi', 'Your most costly mistake: move {0} {1}; better was'],
    ['Đã phân tích xong · độ chính xác Trắng {=0}% · Đen {=1}%', 'Analysis done · accuracy White {0}% · Black {1}%'],
    ['Đã đăng ký! Contest bắt đầu lúc {0}, web sẽ tự ghép cặp cho bạn.', 'Registered! The contest starts at {0}; you will be paired automatically.'],
    ['Đã đăng ký! Contest bắt đầu lúc {0}, web sẽ tự ghép cặp cho bạn. Muốn được nhắc giờ? Bật "Thông báo" trong Hồ sơ › Cài đặt.', 'Registered! The contest starts at {0}; you will be paired automatically. Want a reminder? Turn on "Notifications" in Profile › Settings.'],
    ['Hủy đăng ký contest "{=0}"?', 'Unregister from "{0}"?'], ['Xóa contest "{=0}" cùng toàn bộ bảng điểm?', 'Delete "{0}" and all its standings?'], ['Đã xóa contest "{=0}".', 'Deleted "{0}".'],
    ['Chúc mừng! Bạn giành huy chương {0} ở contest "{=1}"', 'Congratulations! You won a {0} medal in "{1}"'], ['{=0} đã bắt đầu!', '{0} has started!'], ['{=0} bắt đầu sau {1} phút', '{0} starts in {1} min'],
    ['{=0} đang diễn ra ({1})', '{0} is live ({1})'], ['bạn đã tạm dừng tự ghép cặp', 'you paused auto-pairing'], ['ván tiếp theo sau {0} giây', 'next game in {0} s'],
    ['đang thi đấu ({0})', 'playing ({0})'], ['đang tự ghép cặp với người đã đăng ký… ({0})', 'pairing with registered players… ({0})'],
    ['web sẽ tự ghép cặp khi bạn xong việc đang làm', 'you will be paired when you finish what you are doing'], ['{=0} bắt đầu sau {1}', '{0} starts in {1}'],
    ['bạn đã đăng ký, đến giờ web sẽ tự ghép cặp', 'you are registered and will be paired automatically'],
    ['Bắt đầu ván mới – bạn cầm quân {0}.', 'New game – you play {0}.'], ['Mute chat của {=0}?', 'Mute {0}\'s chat?'],
    ['{0} đi', '{0} to move'], ['{0} nước', '{0} moves'], ['Ôn ngay ({0})', 'Review now ({0})'], ['{0} thế cờ đến hạn ôn hôm nay', '{0} positions due today'],
    ['{0} thế cờ lấy từ ván của bạn', '{0} positions from your games'], ['{0} đã thuộc', '{0} mastered'], ['độ chính xác TB {0}%', 'avg accuracy {0}%'],
    ['Nước {0} · {1}', 'Move {0} · {1}'], ['Nước {0}: {1}', 'Move {0}: {1}'], ['Câu đố hôm nay', 'Daily puzzle'], ['Câu đố hôm nay · {0}', 'Daily puzzle · {0}'], ['/{0} đã giải', '/{0} solved'],
    ['{0}/{1} đã giải', '{0}/{1} solved'], ['Sổ luyện lỗi', 'Mistake Notebook'], ['nước hớ', 'blunder'], ['nước sai', 'mistake'], ['hộp {0}/{1}', 'box {0}/{1}'],
    ['Trong ván "{=0}", bạn cầm {1} và đã đi {2}. Hãy tìm nước tốt hơn.', 'In "{0}" you played {1} and chose {2}. Find a better move.'],
    ['{0} đi. Chiếu hết trong {1} nước.', '{0} to move. Mate in {1}.'], ['{0} đi. Tìm nước mạnh nhất.', '{0} to move. Find the strongest move.'],
    ['Chính xác! Thế cờ lên hộp {0}, sẽ gặp lại sau {1} ngày.', 'Correct! The position moves to box {0} and returns in {1} days.'],
    ['Còn {0} thế cờ cần ôn.', '{0} positions left to review.'], ['Chuỗi câu đố hôm nay: {0} ngày.', 'Daily puzzle streak: {0} days.'],
    ['{0} nước · {1} chọn', '{0} moves · {1}\'s choice'], ['{0} khai cuộc và {1} thế tàn cuộc', '{0} openings and {1} endgames'], ['xem từng nước', 'step through moves'],
    ['tập với máy', 'practice vs computer'], ['Tập với máy', 'Practice vs computer'], ['bạn cầm {0}', 'you play {0}'], ['{0} đi trước', '{0} to move'],
    ['Nước {0}/{1}', 'Move {0}/{1}'], ['Tập {0} với máy', 'Practising {0} vs computer'], ['Đã đặt: {0}', 'Set up: {0}'],
    ['Nước {0}: bạn đã đi {1}', 'Move {0}: you played {1}'],
    ['Trong ván "{=0}", bạn đi {1} và mất khoảng {2}% cơ hội thắng. Có nước tốt hơn hẳn: hãy tìm nó.', 'In "{0}" you played {1} and lost about {2}% winning chances. There is a much better move: find it.'],
    ['Nhảy cóc tới Phần {0}', 'Skip ahead to Unit {0}'], ['Tốt lắm! Còn {0} ngôi sao.', 'Nice! {0} stars left.'], ['Tốt lắm! Còn {0} quân.', 'Nice! {0} pieces left.'],
    ['Giờ chiếu hết trong {0} nước!', 'Now mate in {0}!'], ['Giờ chiếu hết!', 'Now checkmate!'], ['Đã hết {0} nước.', 'Out of moves ({0}).'],
    ['Máy đang nghĩ… (nước {0}/{1})', 'Computer thinking… (move {0}/{1})'], ['Lượt bạn', 'Your move'], ['còn {0} nước', '{0} moves left'],
    ['Đáp án đúng: {0}', 'Correct answer: {0}'], ['Đã mở khoá Phần {0}!', 'Unit {0} unlocked!'], ['Đạt mục tiêu hằng ngày! Chuỗi {0} ngày học liên tiếp', 'Daily goal reached! {0}-day streak'],
    ['Chuỗi {0} ngày', '{0}-day streak'], ['hôm nay {0}/{1} XP', 'today {0}/{1} XP'], ['Phần {0}', 'Unit {0}'], ['Bài {0}', 'Lesson {0}'], ['Bài {0}/{1}', 'Lesson {0}/{1}'],
    ['{0}/{1} bài', '{0}/{1} lessons'], ['Tiếp theo: Phần {0}', 'Next: Unit {0}'], ['{0} bài', '{0} lessons'],
    ['Làm bài kiểm tra 6 câu để mở khoá Phần {0}? Sai 3 lần là không qua.', 'Take a 6-question test to unlock Unit {0}? Three mistakes and you fail.'],
    ['{0} ({1})', '{0} ({1})'], ['đang khoá', 'locked'], ['đã xong', 'done'], ['mở', 'open'], ['{0} thử thách', '{0} challenges'],
    ['Ôn lại +{0} XP', 'Review +{0} XP'], ['Bắt đầu +{0} XP', 'Start +{0} XP'], ['{0}/30 XP', '{0}/30 XP'],
    ['Elo qua {0} lần ghi, từ {1} tới {2}', 'Elo over {0} records, from {1} to {2}'], ['Chủ đề: {0}', 'Theme: {0}'], ['Gợi ý: {0}', 'Tip: {0}'],
    ['{0} và {1}', '{0} and {1}'], ['{0} và {1} chưa nhập thành — vua dễ bị tấn công giữa bàn.', '{0} and {1} did not castle — the kings are exposed in the centre.'],
    ['Lỗi đáng tiếc nhất: nước {0} {1}, nên đi {2}.', 'Costliest mistake: move {0} {1}; better was {2}.'],
    ['Lỗi đáng tiếc nhất: nước {0} {1}, nên đi', 'Costliest mistake: move {0} {1}; better was'],
    ['Vô địch: {=0} · {1} điểm', 'Champion: {0} · {1} pts'], ['Vô địch: {=0}', 'Champion: {0}'], ['cách #{0} {1}', '{1} behind #{0}'],
    ['Thắng {0} · Hòa {1} · Thua {2}', 'Wins {0} · Draws {1} · Losses {2}'], ['Đăng bởi {=0}', 'Posted by {0}'], ['tự ẩn sau {0}', 'hides in {0}'],
    ['Độ chính xác {0}% · đã thêm {1} thế cờ vào Sổ luyện lỗi', 'Accuracy {0}% · added {1} positions to the Mistake Notebook'],
    ['Độ chính xác {0}% · không có nước hớ nào', 'Accuracy {0}% · no blunders'], ['Hạng {0}/{1} · {2} ván', 'Place {0}/{1} · {2} games'],
    ['{0} ván đã đấu', '{0} games played'], ['bởi {=0}', 'by {0}'],
    // ----- Bổ sung sau khi quét toàn web ở chế độ English -----
    ['Danh hiệu {=0}', '{0} title'], ['cầm {0}', 'as {0}'], ['{0}. Nên đi {=1}.', '{0}. Better was {1}.'],
    ['Hai bên đổi Hậu ở nước {=0}: ván cờ chuyển sang thế ít quân, Vua có thể tham chiến sớm hơn.', 'Both sides traded queens on move {0}: with fewer pieces on the board, the king can join the fight sooner.'],
    ['Bạn thí Hậu ở nước {=0} để chiếu hết. Đòn kết thúc rất đẹp!', 'You sacrificed your queen on move {0} to deliver mate. A beautiful finish!'],
    ['Đối thủ thí Hậu ở nước {=0} để chiếu hết: khi Vua bị vây, luôn kiểm tra các nước chiếu bằng thí quân của đối thủ.', 'Your opponent sacrificed the queen on move {0} to deliver mate: when your king is hemmed in, always check for your opponent’s sacrificial checks.'],
    ['{0} hơn {=1} điểm quân khi kết thúc ({=2}–{=3}).', '{0} was {1} points of material ahead at the end ({2}–{3}).'],
    ['Dù kém {=0} điểm quân ({=1}–{=2}), {3} vẫn chiếu hết được: hoạt động của quân và an toàn của Vua quan trọng hơn số quân.', 'Despite being {0} points of material behind ({1}–{2}), {3} still delivered mate: piece activity and king safety matter more than material.'],
    ['Điểm đáng chú ý: {0} dùng Hậu ăn quân nhỏ tại', 'Worth noting: {0} used the queen to capture a small piece at'],
    ['(nước {=0}) rồi bị ăn lại Hậu ngay, thiệt khoảng {=1} điểm quân.', '(move {0}) and the queen was immediately recaptured, losing about {1} points of material.'],
    ['(nước {=0}) của {1} đổi quân bất lợi: quân ăn bị ăn lại ngay, thiệt khoảng {=2} điểm quân.', '(move {0}) by {1} was a bad exchange: the capturing piece was immediately recaptured, losing about {2} points of material.'],
    ['Độ mạnh: {=0}', 'Strength: {0}'], 
    ['Bạn đang mở web trong trình duyệt của', 'You are opening this site in the browser of'], [', Google không cho đăng nhập ở đây. Bấm', ', and Google does not allow sign-in here. Tap'], ['ở góc màn hình ›', 'in the corner of the screen ›'], ['Mở bằng trình duyệt', 'Open in browser'], ['({=0}), hoặc sao chép link rồi dán vào {=1}.', '({0}), or copy the link and paste it into {1}.'],
    ['cách #{=0} {1}', '{1} behind #{0}'], 
    ['Đang tìm trong {0}', 'Searching within {0}'], ['{=0} người khác đang tìm', '{0} others searching'],
    ['Giờ chiếu hết trong {=0} nước!', 'Now checkmate in {0} moves!'], ['độ chính xác TB {=0}%', 'avg accuracy {0}%'], ['{=0} thế cờ lấy từ ván của bạn', '{0} positions from your games'], ['{=0} đã thuộc', '{0} mastered'], ['Chiếu hết trong {=0} nước.', 'Checkmate in {0} moves.'], ['{0} đi. {1}', '{0} to move. {1}'],
    ['{=0} lần để quân bị ăn lời trong {=1} ván đã chấm', '{0} times leaving a piece to be won in {1} analysed games'], ['{=0} lần bỏ lỡ nước ăn quân / chiếu tốt hơn hẳn', '{0} times missing a clearly better capture or check'], ['{=0} lần bỏ lỡ (hoặc để tuột) chiếu hết', '{0} times missing (or letting slip) a checkmate'], ['{=0} ván bất lợi ngay sau 10 nước, {=1} ván ra Hậu trong 5 nước đầu', '{0} games worse after 10 moves, {1} games moving the queen in the first 5 moves'], ['{=0} ván chưa nhập thành sau 12 nước, {=1} ván bị chiếu hết', '{0} games not castled after 12 moves, {1} games checkmated'], ['{=0} lỗi lớn và {=1} nước thiếu chính xác ở trung cuộc', '{0} major mistakes and {1} inaccuracies in the middlegame'], ['{=0} ván đang hơn ≥ 3 điểm mà không thắng, {=1} lỗi lớn ở tàn cuộc', '{0} games not won while ≥ 3 points ahead, {1} major mistakes in the endgame'],
    ['Stockfish tuỳ chỉnh (~{=0})', 'Custom Stockfish (~{0})'], ['{0}: học phần "{1}"', '{0}: study unit "{1}"'], ['Giải câu đố: {0}', 'Solve puzzles: {0}'], ['Học: {0}', 'Learn: {0}'], ['Thư viện: {0}', 'Library: {0}'], ['Câu đố {0}', '{0} puzzles'], ['Mở {0}', 'Open {0}'], ['Phần học: {0}', 'Unit: {0}'],
    ['Mình cần ít nhất 2 ván đã được chấm bằng Stockfish để nhận xét chính xác (hiện có {=0}). Hãy chơi thêm vài ván, hoặc bấm', 'I need at least 2 games analysed by Stockfish to comment accurately (you have {0}). Play a few more games, or press'],
    ['Trong {=0} ván đã chấm, nguyên nhân lớn nhất là', 'In {0} analysed games, the biggest cause is'], ['({0}). Bạn mắc lỗi nhiều nhất ở', '({0}). You make the most mistakes in the'], ['({=0} lỗi lớn).', '({0} major mistakes).'], ['({=0} lỗi lớn). Ví dụ: nước {=1} ván với {=2}, bạn đi', '({0} major mistakes). Example: move {1} against {2}, you played'], ['Mẹo: {0}', 'Tip: {0}'],
    ['Với {=0} Elo, bộ khai cuộc dễ học và chắc chắn:', 'At {0} Elo, a solid repertoire that is easy to learn:'], ['(cầm {0}, {=1} ván, {=2}% điểm).', '(as {0}, {1} games, {2}% score).'], ['(độ chính xác ~{=0}%).', '(accuracy ~{0}%).'], ['Độ chính xác trung bình {=0}%.', 'Average accuracy {0}%.'], ['Giữ thói quen tốt đó và tập trung vào {0}.', 'Keep up those good habits and focus on {0}.'],
    ['Để từ {=0} lên {=1} Elo: (1) mỗi ngày 10–15 phút câu đố chiến thuật, (2) ôn Sổ luyện lỗi đều đặn, (3) chơi ván dài hơn (10 phút trở lên) với {2} và xem lại mọi ván thua, (4) sửa điểm yếu lớn nhất hiện tại:', 'To go from {0} to {1} Elo: (1) 10–15 minutes of tactics puzzles every day, (2) review the Mistake Notebook regularly, (3) play longer games (10 minutes or more) against {2} and review every loss, (4) fix your biggest current weakness:'],
    ['Tàn cuộc: {=0} nước đã chấm, {=1} lỗi lớn; {=2} ván đang thắng mà không thắng được. {3}', 'Endgame: {0} moves analysed, {1} major mistakes; {2} winning games not won. {3}'],
    ['Bạn đã bỏ lỡ {=0} đòn chiến thuật, {=1} lần chiếu hết và {=2} lần để quân bị ăn lời. {3}', 'You missed {0} tactics and {1} checkmates, and left a piece to be won {2} times. {3}'],
    ['Gồm bài soạn sẵn, {=0} khai cuộc và các thế tàn cuộc trong Thư viện, 20 phần Học cờ. Huấn luyện viên tra thư viện này trước khi giải thích.', 'Includes written articles, {0} openings and endgame positions from the Library, and the 20 Learn units. The coach checks this library before explaining.'],
    ['{0} Mình trả lời theo chế độ cơ bản nhé:', '{0} I will answer in basic mode:'], ['{=0} đã chấm', '{0} analysed'], ['còn {=0} ván chưa được chấm', '{0} games not analysed yet'], ['Cần thêm dữ liệu: còn {=0} ván chưa được chấm', 'More data needed: {0} games not analysed yet'], ['{=0} lỗi lớn', '{0} major mistakes'], ['Chấm {=0} ván', 'Analyse {0} games'], ['chính xác {=0}%', 'accuracy {0}%'],
    ['Chào {=0}, hôm nay mình giúp gì cho bạn?', 'Hi {0}, how can I help you today?'], ['Giải thích "{0}" và cho mình một ví dụ áp dụng vào ván của mình', 'Explain "{0}" and give me an example that applies to my games'], ['Đã đọc {=0} ván của bạn. Chơi và chấm thêm vài ván để trợ lý tìm điểm yếu chính xác hơn.', 'Read {0} of your games. Play and analyse a few more so the assistant can find your weaknesses more accurately.'], ['Đã đọc {=0} ván của bạn ({=1} ván đã chấm). Chơi và chấm thêm vài ván để trợ lý tìm điểm yếu chính xác hơn.', 'Read {0} of your games ({1} analysed). Play and analyse a few more so the assistant can find your weaknesses more accurately.'], ['Nhận xét ván số {=0} của tôi', 'Review my game number {0}'], ['Nhận xét ván số {=0} của tôi (gặp {=1})', 'Review my game number {0} (against {1})'],
    // ----- Tháng 12/2026 -----
    ["Đấu trường: trong {0}, ai xong ván là được ghép ván mới ngay. Thắng +2", "Arena: for {0}, you get a new game as soon as you finish one. Win +2"],
    ["Đấu trường: trong {0}, ai xong ván là được ghép ván mới ngay. Thắng +2 (từ ván thắng thứ 3 liên tiếp: +4)", "Arena: for {0}, you get a new game as soon as you finish one. Win +2 (from the 3rd win in a row: +4)"],
    ["+{=0} điểm", "+{0} points"],
    ["Web sẽ tự ghép ván contest tiếp theo sau {=0} giây", "The next contest game will be paired automatically in {0} seconds"],
    ["Hệ Thuỵ Sĩ {=0} vòng", "Swiss {0} rounds"],
    ["Elo từ {=0}", "Elo from {0}"],
    ["Elo tới {=0}", "Elo up to {0}"],
    ["Elo {=0}–{=1}", "Elo {0}–{1}"],
    ["Tối đa {=0} người", "Up to {0} players"],
    ["tạo bởi {=0}", "created by {0}"],
    ["{0} mỗi ván", "{0} per game"],
    ["Hệ Thuỵ Sĩ: {=0} vòng, mỗi vòng {1}; mỗi vòng ghép người cùng điểm, không gặp lại đối thủ cũ", "Swiss: {0} rounds of {1} each; each round pairs players on equal points, no rematches"],
    ["Vòng {=0}/{=1}", "Round {0}/{1}"],
    ["Vòng {=0}/{=1}: {2}", "Round {0}/{1}: {2}"],
    ["Vòng {=0}/{=1} đang diễn ra", "Round {0}/{1} in progress"],
    ["Miễn đấu vòng này (+2): {=0}", "Bye this round (+2): {0}"],
    ["Đang thắng {=0} ván liên tiếp – ván thắng tiếp theo được +4", "{0} wins in a row – the next win scores +4"],
    ["Còn {=0}/{=1} chỗ.", "{0}/{1} places left."],
    ["Contest dành cho Elo {=0}–{=1} (Elo của bạn: {=2}).", "This contest is for Elo {0}–{1} (your Elo: {2})."],
    ["Mỗi vòng chỉ {0}, cần ít nhất {1} cho một ván {2}. Giảm số vòng hoặc tăng thời lượng.", "Each round is only {0}; a {2} game needs at least {1}. Use fewer rounds or a longer duration."],
    ["{=0} giờ {=1} phút", "{0} h {1} min"],
    ["bắt đầu sau {0}", "starts in {0}"],
    ["Đấu trường: trong {0}, ai xong ván là được ghép ván mới ngay.", "Arena: for {0}, you get a new game as soon as you finish one."],
    ["Hệ Thuỵ Sĩ: {=0} vòng, mỗi vòng {1} (một ván {2} dài tối đa ~{3}). Lẻ người thì một người được miễn đấu (+2).", "Swiss: {0} rounds of {1} each (a {2} game lasts up to ~{3}). With an odd number of players, one gets a bye (+2)."],
    ["vòng {=0}: bạn được miễn đấu (lẻ người), +2 điểm.", "round {0}: you have a bye (odd number of players), +2 points."],
    ["đang chờ {=0}…", "waiting for {0}…"],
    ["đang chờ {=0} vào phòng…", "waiting for {0} to join…"],
    ["đang chờ đối thủ vào phòng…", "waiting for the opponent to join…"],
    ["vòng {=0}: {=1} không vào trận, bạn được xử thắng (+2).", "round {0}: {1} did not show up, you win by forfeit (+2)."],
    ["vòng {=0}: đối thủ không vào trận, bạn được xử thắng (+2).", "round {0}: your opponent did not show up, you win by forfeit (+2)."],
    ["vòng {=0} bắt đầu sau {=1}", "round {0} starts in {1}"],
    ["contest kết thúc sau {=0}", "contest ends in {0}"],
    ["web sẽ đưa bạn vào trận khi bạn xong việc đang làm", "you will be taken to your game when you finish what you are doing"],
    ["kỷ lục của bạn: {=0}", "your record: {0}"],
    ["Độ khó {=0}", "Difficulty {0}"],
    ["Kỷ lục {=0}", "Record {0}"],
    ["Kỷ lục {0}: {=1}", "{0} record: {1}"],
    ["Chưa đúng (đáp án: {=0}). Sang câu khác…", "Not quite (answer: {0}). Next puzzle…"],
    ["Bạn tìm đúng {=0} ô trong 30 giây.", "You found {0} squares in 30 seconds."],
    ["Bạn đọc đúng {=0} ô trong 30 giây.", "You named {0} squares correctly in 30 seconds."],
    ["🏆 Kỷ lục mới! Bạn tìm đúng {=0} ô trong 30 giây.", "🏆 New record! You found {0} squares in 30 seconds."],
    ["🏆 Kỷ lục mới! Bạn đọc đúng {=0} ô trong 30 giây.", "🏆 New record! You named {0} squares correctly in 30 seconds."],
    ["Không tìm thấy người chơi \"{=0}\".", "Player \"{0}\" not found."],
    ["Đã thêm {=0} vào danh sách bạn bè.", "{0} was added to your friends."],
    ["Xoá {=0} khỏi danh sách bạn bè?", "Remove {0} from your friends?"],
    ["Đã gửi lời thách đấu tới {=0}. Ván bắt đầu ngay khi bạn ấy nhận lời.", "Challenge sent to {0}. The game starts as soon as they accept."],
    ["Đã mời {=0}", "Invited {0}"],
    ["đang chờ trả lời", "waiting for a reply"],
    ["{=0} đã từ chối lời thách đấu.", "{0} declined the challenge."],
    ["{=0} thách đấu bạn!", "{0} challenges you!"],
    ["Chủ phòng {0}", "Host {0}"],
    ["Đã kết bạn với {=0}", "You are now friends with {0}"],
    ["{=0} không nhận lời thách đấu.", "{0} did not accept the challenge."],
  ];

  // Tên / mô tả nội dung (khai cuộc, tàn cuộc, câu đố) lấy bản tiếng Anh ngay trong dữ liệu
  let contentReady = false;
  let articlesReady = false;
  const flatKey = s => s.normalize('NFC').replace(/\s*\n\s*/g, ' ');
  const CAT_EN = { gambit: 'Gambit', open: 'Open Game (1.e4 e5)', semi: 'Semi-Open (1.e4, Black avoids e5)', closed: 'Closed Game (1.d4 d5)', indian: 'Indian Defence (1.d4, Black avoids d5)', flank: 'Flank opening' };
  // Thư viện kiến thức: bài soạn sẵn (knowledge-en.js) và bài tự gộp từ Thư viện khai cuộc, Học cờ.
  // Chạy khi mọi file đã tải xong; không đè bản dịch giao diện đã có.
  function loadArticles() {
    if (articlesReady || document.readyState === 'loading' || typeof Knowledge === 'undefined') return;
    articlesReady = true;
    const add = (vi, en) => { const k = flatKey(vi); if (en && !Object.prototype.hasOwnProperty.call(EN, k)) EN[k] = en; };
    const byId = new Map((typeof Library !== 'undefined' ? Library.OPENINGS.concat(Library.ENDGAMES) : []).map(o => [o.id, o]));
    const units = new Map((typeof COURSE !== 'undefined' ? COURSE : []).map(u => ['unit:' + (u.key || u.title), u]));
    const vi = s => translateCore(String(s).normalize('NFC'), false);
    for (const a of Knowledge.list()) {
      const tr = typeof KNOWLEDGE_EN !== 'undefined' ? KNOWLEDGE_EN[a.id] : null;
      const o = a.lib ? byId.get(a.lib) : null;
      const u = units.get(a.id);
      if (tr) { add(a.title, tr[0]); add(a.body, tr[1]); }
      else if (o) {
        add(a.title, o.name);
        if (o.descEn) add(a.body, o.cat === 'endgame' ? o.descEn : `${CAT_EN[o.cat] || ''}. Moves: ${o.moves}. ${o.descEn}`);
      } else if (u) {
        const titles = (u.lessons || []).map(l => l.title).filter(Boolean);
        add(a.body, `${vi(u.desc)}. ${titles.length} lessons: ${titles.map(vi).join(', ')}.`);
      }
    }
  }

  function loadContent() {
    loadBaseContent();
    loadArticles();
  }
  function loadBaseContent() {
    if (contentReady) return;
    contentReady = true;
    if (typeof OPENINGS !== 'undefined') {
      for (const o of OPENINGS.concat(typeof ENDGAMES !== 'undefined' ? ENDGAMES : [])) {
        if (o.nameVi && o.name) EN[o.nameVi] = o.name;
        if (o.desc && o.descEn) EN[o.desc] = o.descEn;
        if (o.cat === 'endgame' && o.movesEn) EN[o.moves] = o.movesEn;
      }
    }
    if (typeof PUZZLES !== 'undefined') {
      for (const p of PUZZLES) if (p.en) { EN[p.title] = p.en.title; EN[p.hint] = p.en.hint; }
    }
    if (typeof OPENING_BOOK !== 'undefined' && OPENING_BOOK.pairs) for (const [vi, en] of OPENING_BOOK.pairs()) if (!EN[vi]) EN[vi] = en;
    // Nội dung khoá Học cờ (lessons-en.js)
    if (typeof LESSONS_EN !== 'undefined') for (const [vi, en] of LESSONS_EN) { const k = vi.normalize('NFC'); if (!EN[k]) EN[k] = en; }
  }

  const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
  // Chữ chỉ có trong tiếng Việt (không tính é, á… có trong tên tiếng Anh / Pháp như "Réti")
  const VI_ONLY = /[ăâđêôơưạảãầấậẩẫằắặẳẵẹẻẽềếệểễỉịĩọỏõồốộổỗờớợởỡụủũừứựửữỳỵỷỹ]/i;
  const esc = s => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
  // {0} = phần biến phải dịch được (nếu không, bỏ qua mẫu này), {=0} = tên riêng, giữ nguyên
  const compiled = TPL.map(([vi, en]) => {
    vi = vi.normalize('NFC');
    const parts = vi.split(/\{(=?)(\d)\}/);
    let src = '^', literal = 0;
    const order = [], free = [];
    for (let i = 0; i < parts.length; i += 3) {
      src += esc(parts[i]);
      literal += parts[i].length;
      // chỗ trống không vượt qua dấu " · " (để câu ghép được dịch từng đoạn)
      if (i + 2 < parts.length) { src += '([^·]+?)'; free.push(parts[i + 1] === '='); order.push(Number(parts[i + 2])); }
    }
    return { re: new RegExp(src + '$'), order, free, en, literal };
  }).sort((a, b) => b.literal - a.literal); // mẫu cụ thể (nhiều chữ cố định) được thử trước
  for (const k of Object.keys(EN)) { const n = k.normalize('NFC'); if (n !== k) EN[n] = EN[k]; }

  function lookup(core, toLang = true) {
    if (Object.prototype.hasOwnProperty.call(EN, core)) return toLang ? out(EN[core]) : EN[core];
    for (const c of compiled) {
      const m = c.re.exec(core);
      if (!m) continue;
      const vals = [];
      let ok = true;
      c.order.forEach((idx, k) => {
        // Kiểm tra trên bản tiếng Anh: chữ Bồ Đào Nha / Pháp (â, ê, ô, ã…) không bị tưởng là tiếng Việt chưa dịch
        const vEn = c.free[k] ? m[k + 1] : translateCore(m[k + 1], false);
        if (!c.free[k] && VI_ONLY.test(vEn)) ok = false; // phần biến chưa dịch được: không dịch nửa vời
        vals[idx] = c.free[k] || !toLang ? vEn : translateCore(m[k + 1], true);
      });
      if (!ok) continue;
      return (toLang ? out(c.en) : c.en).replace(/\{(\d)\}/g, (_, i) => vals[i] != null ? vals[i] : '');
    }
    return null;
  }

  // toLang = true: dịch sang ngôn ngữ đang chọn; false: chỉ sang tiếng Anh (dựng nội dung thư viện)
  function translateCore(core, toLang = true) {
    if (!/[^\x00-\x7F]/.test(core)) { // chữ không dấu: chỉ tra nguyên câu
      if (!Object.prototype.hasOwnProperty.call(EN, core)) return core;
      return toLang ? out(EN[core]) : EN[core];
    }
    const hit = lookup(core, toLang);
    if (hit != null) return hit;
    // Câu ghép bằng " · ": dịch từng đoạn
    if (core.includes(' · ')) {
      const parts = core.split(' · ');
      const segs = parts.map(p => { const h = lookup(p.trim(), toLang); return h != null ? h : p; });
      if (segs.some((x, i) => x !== parts[i])) return segs.join(' · ');
    }
    // Tên kèm sao rank: "Vàng ★★☆"
    const star = /^(.*?)(\s+[★☆][★☆\d×]*)$/.exec(core);
    if (star) { const h = lookup(star[1], toLang); if (h != null) return h + star[2]; }
    // Dấu "…" cuối câu
    if (core.endsWith('…')) { const h = lookup(core.slice(0, -1), toLang); if (h != null) return h + '…'; }
    return core;
  }

  // Dịch một chuỗi (giữ khoảng trắng đầu/cuối). Dùng cho confirm/alert và chỗ cần dịch trong JS.
  function t(s) {
    if (lang === 'vi' || typeof s !== 'string' || !s) return s;
    loadContent();
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s.normalize('NFC'));
    const core = translateCore(m[2]);
    if (core !== m[2]) return m[1] + core + m[3];
    if (!m[2].includes('\n')) return s;
    // Xuống dòng và thụt lề trong mã HTML chỉ là khoảng trắng khi hiển thị
    const flat = m[2].replace(/\s*\n\s*/g, ' ');
    const line = translateCore(flat);
    return line === flat ? s : m[1] + line + m[3];
  }

  // ----- Dịch DOM -----
  const ATTRS = ['title', 'placeholder', 'aria-label'];
  const orig = new WeakMap();     // text node → chữ gốc
  const wrote = new WeakMap();    // text node → chữ mình vừa ghi (để bỏ qua mutation của chính mình)
  const origAttr = new WeakMap(); // element → { attr: gốc }
  const wroteAttr = new WeakMap();

  function doText(node) {
    const cur = node.data;
    if (wrote.get(node) === cur) return;
    if (!/[^\x00-\x7F]/.test(cur) && !Object.prototype.hasOwnProperty.call(EN, cur.trim())) { orig.delete(node); return; }
    const p = node.parentNode;
    if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA')) return;
    if (p && p.closest && p.closest('[data-raw]')) return; // chữ do AI viết: giữ nguyên
    orig.set(node, cur);
    const out = t(cur);
    if (out !== cur) { wrote.set(node, out); node.data = out; }
  }

  function doAttrs(el) {
    if (!el.getAttribute) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v) continue;
      const w = wroteAttr.get(el) || {};
      if (w[a] === v) continue;
      const o = origAttr.get(el) || {};
      o[a] = v;
      origAttr.set(el, o);
      const out = t(v);
      if (out !== v) { w[a] = out; wroteAttr.set(el, w); el.setAttribute(a, out); }
    }
  }

  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }

  // Trả chữ về tiếng Việt gốc và xoá dấu "mình vừa ghi": nếu giữ dấu đó (bằng chữ gốc), lần chọn English sau
  // doText / doAttrs tưởng chữ gốc là chữ mình đã dịch nên bỏ qua, trang không đổi sang tiếng Anh được nữa.
  // Lúc này lang = 'vi' nên MutationObserver bỏ qua các thay đổi do chính hàm này gây ra.
  function restore(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) {
        const o = orig.get(n);
        if (o != null && n.data === wrote.get(n)) n.data = o;
        wrote.delete(n);
      } else {
        const o = origAttr.get(n), w = wroteAttr.get(n);
        if (o && w) for (const a in w) if (n.getAttribute(a) === w[a]) n.setAttribute(a, o[a]);
        wroteAttr.delete(n);
      }
    }
  }

  let observer = null;
  function observe() {
    if (observer || !document.body) return;
    observer = new MutationObserver(list => {
      if (lang === 'vi') return;
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function apply() {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
    if (!document.body) return;
    observe();
    // Luôn trả về tiếng Việt gốc trước: đổi thẳng từ ngôn ngữ này sang ngôn ngữ khác (vd. English → 中文) vẫn dịch lại đủ
    restore(document.body);
    if (lang !== 'vi') walk(document.body);
    listeners.forEach(f => { try { f(lang); } catch {} });
  }

  // Tải gói dịch lang/<mã>.js (chỉ một lần, chỉ khi cần)
  const loading = {};
  function loadPack(l) {
    if (l === 'vi' || l === 'en' || PACKS[l]) return Promise.resolve();
    if (!loading[l]) {
      loading[l] = new Promise(resolve => {
        const script = document.createElement('script');
        script.src = `lang/${l}.js?v=${PACK_V}`;
        script.onload = script.onerror = () => {
          script.remove();
          resolve();
        };
        document.head.appendChild(script);
      }).finally(() => { delete loading[l]; });
    }
    return loading[l];
  }
  function addPack(l, map) { PACKS[l] = map; }

  const listeners = [];
  function setLang(l) {
    if (!CODES.includes(l)) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch {}
    apply(); // chưa có gói thì tạm hiện tiếng Anh
    if (!PACKS[l]) loadPack(l).then(() => { if (lang === l && PACKS[l]) apply(); });
  }

  // Hộp thoại gốc của trình duyệt cũng được dịch
  const nativeConfirm = window.confirm.bind(window), nativeAlert = window.alert.bind(window), nativePrompt = window.prompt.bind(window);
  window.confirm = m => nativeConfirm(t(String(m)));
  window.alert = m => nativeAlert(t(String(m)));
  window.prompt = (m, d) => nativePrompt(t(String(m)), d);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
  const initialLang = lang;
  loadPack(initialLang).then(() => {
    if (lang === initialLang && PACKS[initialLang] && document.readyState !== 'loading') apply();
  });

  return {
    t, setLang, lang: () => lang, LANGS, onChange: f => listeners.push(f), apply, addPack,
    locale: () => LOCALE[lang] || 'vi-VN', viName: () => VI_NAME[lang] || 'tiếng Việt', rtl: (l = lang) => RTL.has(l),
    name: l => (LANGS.find(x => x[0] === (l || lang)) || LANGS[0])[1],
  };
})();
