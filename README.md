# <img width="64" height="64" alt="image" src="https://github.com/user-attachments/assets/78f0a244-6b0c-4638-8bcf-cd04c28ed057" />  Royal Gambit

<img width="1200" height="630" alt="og-image" src="https://github.com/user-attachments/assets/173c965d-c8b1-4dc3-8f8d-18469d42c338" />


Web chơi cờ vua viết bằng HTML, CSS và JavaScript thuần: không cần build. Thư viện duy nhất là [PeerJS](https://peerjs.com/), chỉ được tải khi bạn dùng chế độ Online.

## Tính năng

- **Ứng dụng cho điện thoại và máy tính (PWA)**: cài Royal Gambit lên màn hình chính Android / iPhone / iPad hoặc thành ứng dụng trên Windows / macOS (Chrome, Edge) bằng nút **Cài ứng dụng**; mở toàn màn hình, có biểu tượng riêng, lối tắt (nhấn giữ biểu tượng: Chơi với máy, Học cờ, Câu đố, Trợ lý), **chạy khi mất mạng** (đấu máy, câu đố, học cờ, thư viện), tự báo **"Có phiên bản mới"** để cập nhật. Điều hướng chỉ có hai kiểu: **điện thoại** dùng thanh dưới đáy (Trang chủ, Chơi, Học cờ, Câu đố, Trợ lý, Khác; Hồ sơ, Rank, Ngôn ngữ, Cài ứng dụng nằm trong Khác), **máy tính bảng và máy tính** dùng thanh bên trái (thu gọn thành cột biểu tượng khi cửa sổ hẹp hơn 1200px) và màn hình **luôn sáng khi đang đánh cờ**. Xem mục [Ứng dụng (PWA)](#ứng-dụng-pwa)
- **Trợ lý Royal Gambit** (tab **Trợ lý**, trang riêng; thẻ trên Trang chủ): huấn luyện viên cờ riêng cho từng người chơi.
  - **Trò chuyện như với huấn luyện viên thật**: nhận xét cả ván (bước ngoặt, bài học, bài tập tự tìm nước đúng), giải thích một nước đi, chọn khai cuộc, lên kế hoạch tập. Trước khi trả lời, trợ lý tự tra cứu: hồ sơ lối chơi, các ván gần đây, **Stockfish 19** (chấm cả ván nếu chưa chấm, phân tích thế cờ kèm đe doạ của đối thủ, đối chiếu Lichess cloud eval), bảng tàn cuộc Lichess (≤ 7 quân) và Thư viện kiến thức. Câu trả lời kèm **bàn cờ minh hoạ** (nút *Đặt lên bàn*), nút mở bài học / câu đố / khai cuộc liên quan và nguồn đã dùng. Không phân tích ván đang đấu (giữ công bằng).
  - **Lộ trình** (chạy hoàn toàn trên máy): chẩn đoán điểm yếu từ các ván đã được Stockfish 19 chấm (mất quân oan, bỏ lỡ chiến thuật / chiếu hết, khai cuộc, Vua kém an toàn, trung cuộc, tàn cuộc), lỗi theo giai đoạn, khai cuộc hay chơi, danh sách ván gần đây (*Nhận xét*, *Xem lại*), lộ trình từng bước.
  - **Thư viện kiến thức cờ vua**: gần 270 bài (135 bài soạn sẵn + 100 khai cuộc, thế tàn cuộc và 20 phần Học cờ) theo 9 chủ đề: khai cuộc và ý tưởng từng khai cuộc, chiến thuật, mẫu chiếu hết, chiến lược, tàn cuộc, **ván cờ nổi tiếng** (11 ván kinh điển kèm toàn bộ nước đi, xem lại từng nước ngay trong bài: Ván cờ bất tử, Ván cờ thường xanh, Ván cờ trong nhà hát, Bẫy Legal, Rotlewi – Rubinstein, Botvinnik – Capablanca, Ván cờ của thế kỷ, Fischer – Spassky 1972, Short – Timman, Deep Blue – Kasparov 1997, Kasparov – Topalov 1999; nước đi đã được kiểm tra hợp lệ bằng chess.js), lịch sử và kiến thức chung (các trận tranh ngôi vô địch thế giới, máy tính và cờ vua, kỳ thủ vĩ đại, Olympiad, danh hiệu FIDE, ký hiệu, FEN / PGN, cờ vua Việt Nam), luật cờ, luyện tập. Tìm có dấu hoặc không dấu, cả từ tiếng Anh (*fork*, *pin*).
  - **Nhờ nhận xét ngay sau ván**: hộp kết quả có nút *Nhờ trợ lý nhận xét ván này*; mỗi ván trong Nhật ký có nút *Nhận xét*. Cuộc trò chuyện được giữ lại khi rời trang hoặc tải lại web (lưu 20 tin gần nhất trên trình duyệt, riêng từng tài khoản; nút *Mới* để bắt đầu lại).
  - **Tra cứu bên ngoài**: khi Thư viện không có, trợ lý tra **Wikipedia** tiếng Việt / tiếng Anh (API công khai, miễn phí) cho lịch sử, kỳ thủ, giải đấu, ván cờ khác, và dẫn link nguồn dưới câu trả lời.
  - Trò chuyện qua máy chủ trả lời theo ngôn ngữ của câu hỏi mới nhất hoặc theo ngôn ngữ người chơi yêu cầu. Các nút gợi ý và câu trả lời theo mẫu ở chế độ cơ bản dùng ngôn ngữ giao diện. Xem [cách thiết lập máy chủ Trợ lý Royal Gambit](#trợ-lý-royal-gambit-máy-chủ).
- **Trang chủ** (tab đầu tiên, hoặc bấm logo): lời chào, rank + thanh exp, Elo, số ván, tỉ lệ thắng, chuỗi ngày học, số câu đố đã giải; thẻ **Ván đang dở** (bấm Tiếp tục để quay lại bàn); 4 nút bắt đầu nhanh (Chơi với máy, Online, Câu đố, Học cờ); **Câu đố hôm nay**; danh sách **Việc hôm nay** (giải câu đố, mục tiêu học, ôn Sổ luyện lỗi, chơi 1 ván); 5 ván gần đây; contest đang / sắp diễn ra kèm đếm ngược; top 5 Elo; **Khai cuộc hôm nay**. Vào web là mở Trang chủ (trừ khi vào bằng link mời phòng)
- **Contest**: lọc Đang diễn ra / Sắp diễn ra / Đã kết thúc / Của tôi; mỗi contest hiện đồng hồ đếm ngược, số người tham gia, nhà vô địch. Trang chi tiết có thanh tiến độ thời gian, thống kê, thẻ "Thành tích của bạn", **link chia sẻ** (`#contest/<id>` mở thẳng contest đó), **Thêm vào lịch** (file .ics, nhắc trước 10 phút) và nút **Sửa** / **Nhân bản** cho admin (đổi tên / mô tả / nhãn bất cứ lúc nào; giờ và tuỳ chọn thi đấu khi chưa bắt đầu). Khi tạo contest admin chọn **thời gian mỗi ván** (1 phút · 3+2 · 5 · 10 · 15+10), **giới hạn Elo** và **số người tối đa**, thể thức **Đấu trường** (có thể bật **thưởng chuỗi thắng**) hoặc **Hệ Thuỵ Sĩ**, và **nhãn** **OFFICIAL** (giải chính thức, vàng) · **CẤP PHƯỜNG** (xanh lá) · **CẤP THÀNH PHỐ** (xanh dương). Xem mục [Contest](#contest)
- **Nhật ký ván**: lưu riêng theo tài khoản (tối đa 100 ván) và **đồng bộ qua tài khoản** ở bản Firebase: chơi trên máy tính thì mở trên điện thoại vẫn thấy, xoá ở máy này thì máy kia cũng xoá, chơi lúc mất mạng thì có mạng lại tự đồng bộ (dòng trạng thái ☁ trong hộp Nhật ký). **Cần dán lại `firebase-rules.json` mới (có mục `history`) rồi bấm Publish**; ghi đối thủ, màu quân, Elo ± và độ chính xác; thống kê tổng, lọc Thắng / Hòa / Thua và theo chế độ, tìm kiếm, nhóm theo ngày, bàn cờ thu nhỏ. **Xem lại** từng nước trên bàn, **Phân tích** / **Xem phân tích** (xếp loại từng nước), sao chép / **tải PGN** các ván đang lọc. Ván 2 người cùng máy hiện "Trắng thắng / Đen thắng" và không tính vào tỉ lệ thắng của bạn
- **Nhập PGN / FEN** (nút **Nhập PGN** trong Nhật ký): dán PGN một ván từ chess.com, lichess… (chấp nhận chú thích, đồng hồ `[%clk]`, biến phụ, ký hiệu `$1`, `0-0`…), chọn bên bạn cầm (tự nhận ra nếu tên trong PGN trùng tên tài khoản), web lưu ván, phân tích bằng Stockfish rồi mở chế độ xem lại từng nước. Dán một thế cờ FEN thì thế cờ được đặt lên bàn 2 người
- **Mũi tên và đánh dấu**: chuột phải kéo từ ô này sang ô khác để vẽ mũi tên, chuột phải bấm một ô để đánh dấu ô; bấm chuột trái hoặc đi nước là xoá. Khi xem phân tích, mũi tên xanh chỉ nước tốt nhất
- **Tự lưu ván đang dở**: ván đấu máy / 2 người / ván tập được lưu sau mỗi nước; tải lại trang hay tắt trình duyệt rồi vào lại thì ván được khôi phục (ván tính Elo vẫn tính Elo, đồng hồ giữ thời gian còn lại)
- **Bàn cờ nổi 3D** (mặc định bật): khung bàn có độ dày, ô có cạnh vát, ánh sáng phủ, quân có bóng đổ và nhấc lên khi rê chuột / khi được chọn. Tuỳ chọn **Góc nhìn nghiêng 3D**: bàn nghiêng ra sau, quân đứng thẳng trên bàn (vẫn bấm và kéo thả bình thường). Chọn trong Hồ sơ › Cài đặt › **Góc nhìn bàn cờ**: Phẳng / Nổi 3D / Nghiêng 3D (nghiêng luôn kèm khung nổi)
- **Khung avatar** (9 khung: Vương Miện, Long Hỏa, Băng Tinh, Ánh Neon, Thiên Hà, Cổ Thụ, Lôi Thần, Kỳ Vương, Royal Gambit): chủ web có sẵn tất cả; cấp hoặc thu hồi cho từng người ở tab **Admin** › nút **Khung**. Người được cấp tự chọn đeo khung nào trong Hồ sơ › Cài đặt; khung hiện ở mọi nơi có avatar, cả với đối thủ Online. Thu hồi đúng khung đang đeo thì khung tự tháo. Luật Firebase ở mục `frameGrants`, `frameOn` chặn người khác tự cấp. Vẽ lại / thêm khung: `node tools/make-frames.js`.
- **Bảng xếp hạng**: 3 bảng **Rank · Elo · Huy chương**, bục top 3, tìm người chơi, thẻ "Vị trí của bạn" (cách người phía trên bao nhiêu)
- **Bảng quản trị**: ô thống kê (người chơi, hoạt động 7 ngày, tổng ván, admin, bị mute), lọc / sắp xếp, **mute có thời hạn** (1 giờ / 1 ngày / 7 ngày / vĩnh viễn) kèm lý do, **xuất CSV**, và **Thông báo toàn web** (thanh ở đầu trang cho mọi người, 3 kiểu, tự ẩn sau 1–7 ngày). **Cần dán lại `firebase-rules.json` mới (có mục `announce`) rồi bấm Publish**
- **Phân tích ván kiểu chess.com**: sau mỗi ván (đấu máy, Online, 2 người cùng máy, từ 8 nước), Stockfish 19 (độ sâu 22, khoảng 1–7 giây mỗi thế cờ) chạy ngay trên máy chấm **mọi nước của cả hai bên** và xếp loại: **Thiên tài !!** (thí quân mà thế cờ vẫn tốt), **Tuyệt vời !** (nước duy nhất giữ được thế cờ), Tốt nhất, Xuất sắc, Nước tốt, Lý thuyết (còn trong sách khai cuộc), Thiếu chính xác ?!, Sai lầm ?, **Bỏ lỡ** (không trừng phạt được sai lầm của đối thủ), Nước hớ ??, Bắt buộc. Hộp kết quả có độ chính xác hai bên, bảng đếm từng loại và đồ thị đánh giá; bấm **Xem lại từng nước** để duyệt ván trên bàn: biểu tượng loại nước hiện ở ô vừa đi và trong biên bản, kèm lời nhận xét, điểm đánh giá và nước nên đi. Bản phân tích được lưu vào Nhật ký (nút **Xem phân tích**). Dùng **Stockfish 19** (bản lite, 1 luồng); trình duyệt cũ không chạy được thì tự lùi về `stockfish.js` cũ
- **Sổ luyện lỗi (huấn luyện viên riêng)**: tối đa 3 nước hớ / sai lầm / bỏ lỡ nặng nhất của bạn mỗi ván được biến thành **câu đố riêng từ chính ván của bạn**, ôn theo kiểu lặp lại ngắt quãng (đúng thì gặp lại sau 1 → 3 → 7 → 21 ngày, sai thì gặp lại sau 10 phút). Ôn trong mục Câu đố; tab Câu đố hiện số thế cờ đến hạn. Nước khác nước của máy nhưng tốt ngang ngửa vẫn được tính đúng. Không có Stockfish thì dùng bộ đánh giá dự phòng của `ai.js` (yếu hơn). Dữ liệu lưu trong trình duyệt theo tài khoản (`coach.js`)
- **Chọn trong 21 ngôn ngữ** ở thanh bên, mục Khác trên điện thoại, màn đăng nhập hoặc Hồ sơ › Cài đặt. Các gói trong `lang/` được tải khi chọn ngôn ngữ và bao gồm giao diện, 159 bài Học cờ, 23 câu đố, thư viện khai cuộc / tàn cuộc và bài viết kiến thức. Tiếng Ả Rập, Urdu và Punjabi Shahmukhi dùng bố cục phải sang trái. Bản tiếng Anh là nguồn dự phòng cho các chuỗi chưa có bản dịch.
- **Bảng đấu máy**: chọn đối thủ bằng thẻ (Tốt Con 800 · Mã Chiến 1200 · Hậu Đen 1600 · **Stockfish 19** 3200, chơi toàn lực), màu quân Trắng / Ngẫu nhiên / Đen, thời gian bằng nút bấm; chọn xong bấm **Bắt đầu ván** thì ván mới bắt đầu (cầm Đen thì máy chưa tự đi trước khi bấm), đang đánh bấm **Ván mới** để về màn chọn; khi đang đánh, phần cài đặt thu gọn thành thẻ tóm tắt
- **Sảnh Online**: thẻ Tìm trận nhanh (kèm rank, Elo của bạn), thẻ Chơi với bạn bè, màn tìm trận dạng radar, mã phòng hiển thị lớn, chat dạng bong bóng
- Đủ luật cờ vua: nhập thành, bắt tốt qua đường, phong cấp (chọn Hậu/Xe/Tượng/Mã)
- Nhận biết chiếu, chiếu hết, hết nước đi (pat), luật 50 nước, lặp lại 3 lần, không đủ quân
- Chơi 2 người trên cùng máy, hoặc đấu với máy ở 4 mức độ (Dễ / Trung bình / Khó / Stockfish 19), có nút **Gợi ý** nước đi (Stockfish 16; dùng trong ván tính Elo thì ván không tính Elo, admin cũng vậy)
- **Online**: bấm **Tìm trận** để tự ghép với người khác đang tìm trận, hoặc tạo phòng và gửi mã / link mời cho bạn bè; có chat, xin hòa, xin thua, chơi ván mới (đổi màu). **Đối thủ thoát / mất kết nối quá 15 giây thì bị xử thua**: hai bên gửi tín hiệu "nhịp tim" mỗi 2 giây, im lặng 5 giây thì hiện đếm ngược. Đóng tab hay tải lại trang giữa ván cũng bị tính thua (trừ ở lần mở web sau)
- **Tìm trận ưu tiên Elo gần nhất**: ai đang tìm trận được xếp vào hàng đợi trên Firebase (`matchq`), cặp lệch Elo ít nhất được ghép trước. Khoảng Elo chấp nhận mở rộng theo thời gian chờ: ±100 → ±200 (5 giây) → ±400 (10 giây) → ±800 (15 giây) → mọi mức (20 giây), nên ít người chơi vẫn có ván. Cần dán `firebase-rules.json` mới vào Firebase; chưa dán thì web tự dùng cách cũ (ai đến trước ghép trước). Ván Contest vẫn dùng cách ghép riêng.
- **Đổi mạng giữa ván không bị xử thua**: đường nối thẳng chết (Wi-Fi sang 4G…) thì hai bên tự chuyển sang đường dự phòng qua Firebase, bù các nước bị mất và chỉnh lại đồng hồ. Chủ phòng rớt máy chủ PeerJS thì tự nối lại với đúng mã phòng; khách bỏ đi giữa lúc đang nối thì phòng vẫn mở.
- **Trọng tài cho ván Online** (không cần máy chủ riêng, dùng mục `arbiter` trong luật Firebase): mỗi bên ghi "tôi còn đây" lên Firebase bằng giờ máy chủ, ngắt quãng rồi thì không sửa lại được. Khi cả nối thẳng lẫn đường dự phòng cùng đứt: ai còn liên lạc được lâu hơn đối thủ từ 15 giây trở lên thì thắng; người mất mạng thấy "chưa xác định" và được xử khi có mạng lại (kể cả ở lần mở web sau); không phân định được thì huỷ ván, không ai mất Elo. Luật chưa dán thì xử như cũ. Chưa chống được người cố tình sửa code, vì mỗi máy vẫn tự ghi Elo của mình.
- **Contest**: tab **Contest** cạnh tab Online. Chỉ **admin** tạo được contest. Người chơi **đăng ký trước giờ bắt đầu**; đến giờ web **tự ghép cặp** những người đã đăng ký, ván xong tự ghép ván tiếp. Thắng +2 điểm, hòa +1, thua 0. Kết thúc contest, hạng 1 / 2 / 3 nhận **huy chương Vàng / Bạc / Đồng** hiện trong trang Hồ sơ và bảng xếp hạng; bảng điểm contest đã kết thúc có bục trao giải
- **Học cờ kiểu Duolingo**: **159 bài trong 20 phần (chủ đề)**, chia 2 chặng. Chặng 1: làm quen bàn cờ tới chiếu hết 2 nước, tàn cuộc, khai cuộc và ván đấu với máy. Chặng 2: Phòng thủ & giữ quân, Chiến thuật nâng cao (chiếu đôi, đòn lôi, phá phòng thủ, quá tải), Mẫu chiếu hết nâng cao (Opera, Boden, Ả Rập, Damiano), Tấn công Vua (Fried Liver, món quà Hy Lạp), Trung cuộc & kế hoạch, Tàn cuộc Tốt, Tàn cuộc Xe (Lucena, Philidor), Tính toán & bài kiểm tra tốt nghiệp. Có lộ trình zig-zag, 3 tim mỗi bài, sao, XP, chuỗi ngày học, mục tiêu hằng ngày và bài kiểm tra **Nhảy cóc**. Đầu lộ trình có thẻ tổng quan (phần đang học, bài tiếp theo, vòng tiến độ khoá học, mục tiêu hôm nay, Học tiếp / Luyện tập); mỗi phần có số sao và **cúp** cuối phần; thẻ **Thành tích** với 8 huy hiệu; câu hỏi trắc nghiệm không cần bàn cờ hiện thành màn hỏi đáp rộng; học xong có nút **Học bài tiếp theo** và thanh tiến độ của phần
- Giao diện mới: quân cờ SVG, **kéo thả** hoặc bấm để đi, hiệu ứng trượt quân, âm thanh, chuột phải để đánh dấu ô, 12 kiểu bàn cờ (3 bàn gradient có viền **toả sáng** và vệt sáng lướt qua)
- **Skin quân cờ**: 5 bộ đổi màu (Hoàng gia, Pha lê, Gỗ khắc, Ngọc, Cyber phát sáng) và 5 bộ **vẽ riêng** có hình trang trí: Băng giá (tinh thể băng mọc sau lưng, tuyết dưới chân), Hỏa ngục (lửa bùng phía sau, thân nứt dung nham), Hoàng kim (tia nắng, hào quang, vòng nguyệt quế), Rừng thiêng (tán lá xuân / lá thu, rêu, hoa, nấm), Thiên hà (tinh vân, bụi sao, vành hành tinh), và bộ **Neon** vẽ từ đầu (ống đèn neon có lõi trắng, thân kính, quầng sáng: Trắng xanh băng, Đen hồng tím). Kèm 5 **bàn cờ có hoạ tiết** cùng chủ đề (Băng giá, Dung nham, Hoàng kim, Rừng rêu, Thiên hà) và bàn **Neon**: dải gradient hồng → tím → xanh chảy chậm dưới ô kính, viền toả sáng, vệt sáng lướt, ô vừa đi viền neon. Đổi trong Hồ sơ › Cài đặt. Tạo lại các bộ quân: `node tools/make-skins.js` (bộ đổi màu) và `node tools/make-art-skins.js` (bộ vẽ riêng)
- **Studio giao diện** (nút *Giao diện* ở thanh bên, bảng điều khiển ván và menu Khác; Khách cũng dùng được): xem trước trực tiếp bằng chính CSS của bàn thật, 6 **bộ đôi** quân + bàn bấm một lần là đổi cả hai.
- **Đi trước nước (premove)**: khi chưa tới lượt, bấm hoặc kéo quân tới ô muốn đi (tô tím); tới lượt thì tự đi nếu nước còn hợp lệ, không hợp lệ thì bỏ qua. Chuột phải huỷ, tắt được trong Cài đặt. Có khi đấu máy và Online; không áp dụng cho câu đố, bài học.
- **Link chia sẻ ván** (nút *Link* ở Biên bản, *Chia sẻ ván này* ở hộp kết quả): cả PGN nằm trong địa chỉ `#game/…`, không cần máy chủ; người nhận mở ra là xem lại được từng nước.
- **Rung khi đi quân** trên điện thoại (tắt được trong Cài đặt) và **tiếng báo** khi đồng hồ của bạn sắp hết.
- Gợi ý các nước đi hợp lệ, tô sáng nước vừa đi và vua đang bị chiếu
- **Bảng phân tích Stockfish 19** (chỉ admin và chủ web thấy, kể cả trong ván Online; chọn 1 / 3 / 5 biến, nút **Đe doạ** cho biết đối thủ đang doạ đi nước gì bằng mũi tên đỏ; khung "Stockfish 19" trên Biên bản, phím **A**): điểm, độ sâu và 3 biến tốt nhất của thế cờ đang xem, kể cả khi lùi xem lại từng nước; mũi tên xanh dương chỉ nước tốt nhất, thanh đánh giá dùng điểm Stockfish. Tắt khi giải câu đố
- **Máy Elo tuỳ chỉnh** (thẻ "Stockfish tuỳ chỉnh", ai cũng dùng được): kéo thanh chọn Elo 1350–3190 trước khi bắt đầu ván (Stockfish tự giới hạn sức mạnh bằng `UCI_Elo`); có tính Elo theo đúng mức đã chọn
- **PGN+** (cạnh nút PGN / FEN của Biên bản, khi ván đã có bản phân tích): tải file PGN kèm điểm Stockfish `[%eval]`, ký hiệu `!! ! ?! ? ??` và nước nên đi; nhập thẳng vào lichess / chess.com được
- Thanh đánh giá thế cờ cạnh bàn (ước lượng nhanh bằng hàm đánh giá của `ai.js`) khi chơi với máy / 2 người; tự ẩn trong ván Online, khi học cờ và khi giải câu đố
- **Tài khoản**: phải đăng nhập hoặc đăng ký (tên đăng nhập + mật khẩu) mới vào chơi được; có ảnh đại diện, đăng xuất trong trang Hồ sơ
- **Trang Hồ sơ** (bấm tên mình ở thanh bên, địa chỉ `#profile`): Elo và trình độ, rank kèm sao và tiến độ lên rank, tỉ lệ thắng / hòa / thua, biểu đồ diễn biến Elo, tủ huy chương contest, lịch sử contest, tiến độ học cờ, ván gần đây và cài đặt giao diện. **Bấm vào huy chương (hoặc một dòng lịch sử contest) là mở thẳng bảng điểm contest đó.** Bấm tên người khác trên bảng xếp hạng / bảng điểm contest để xem hồ sơ của họ (`#profile/<uid>`), kèm số Elo được / mất nếu đấu với họ. Biểu đồ Elo lấy từ lịch sử lưu trong trình duyệt nên chỉ có từ lúc cập nhật bản này, và chỉ hiện trên hồ sơ của chính mình
- **Bảng xếp hạng toàn thế giới**: tab **Xếp hạng** cạnh tab Online, xếp theo exp rank, có thêm cột Elo
- **Admin**: tài khoản tên **ADMIN** (chủ web) có thêm tab **Admin** cạnh tab Online để cấp / thu hồi quyền admin cho người khác. Admin (và chủ web) có **bảng phân tích Stockfish 19**, dùng vẫn được tính Elo và rank (cả Online lẫn đấu máy). **Gợi ý** thì ai dùng cũng làm ván không tính Elo; ván Online không có Gợi ý cho ai cả. Tên đăng nhập không được trùng nhau (không phân biệt hoa thường)
- **Rank kiểu Free Fire** (chỉ tính ván Online): thắng +15 exp, hòa +5 exp, thua -10 exp. Cứ 30 exp được 1 sao, đủ 3 sao thì lên rank tiếp theo: Đồng → Bạc → Vàng → Bạch Kim → Kim Cương → Cao Thủ → Thách Đấu. Ván Online dưới 4 nước không tính; rời ván giữa chừng bị tính thua
- **Elo kiểu chess.com** (hệ thống riêng, không ảnh hưởng rank): lần đầu đăng nhập phải chọn trình độ (ví dụ Expert = 1200 Elo). Cả ván Online lẫn ván đấu với máy đều tính Elo; thắng đối thủ mạnh hơn được nhiều hơn
- Biên bản ván đấu theo ký hiệu đại số (SAN), hiện quân đã ăn và chênh lệch lực lượng
- **Đồng hồ cờ** khi đấu với máy hoặc 2 người cùng máy: 1 phút, 3+2, 5, 10, 15+10. Hết giờ là thua (hòa nếu đối phương chỉ còn Vua)
- **Đồng hồ Online**: chọn thời gian mỗi bên ở sảnh Online (∞ · 3+2 · 5 · 10 · 15+10, mặc định 10 phút). Tìm trận chỉ ghép người chọn cùng thời gian; phòng bạn bè dùng thời gian của chủ phòng; ván Contest dùng thời gian admin chọn khi tạo contest (mặc định 10 phút). Người đi gửi kèm giờ còn lại theo mỗi nước, máy bên kia chỉ chấp nhận chênh tối đa 2 giây (bù độ trễ mạng). Hết giờ thì máy người hết giờ tự báo thua; máy đó im lặng thì sau 2 giây máy đối thủ tự xử thắng. Bên còn giờ chỉ còn Vua thì hòa
- **Tên khai cuộc** hiện ngay dưới ô trạng thái khi đang chơi (bộ khai cuộc trong `openings.js`, thêm dòng mới vào cuối là được)
- **Puzzle Rush** (đầu cửa sổ Câu đố): giải liên tiếp càng nhiều câu càng tốt trong **3 phút**, **5 phút** hoặc **Sống còn** (không giới hạn giờ); câu sau khó hơn câu trước, sai 3 lần là hết lượt. Kho câu đố riêng (`rush-bank.js`) sinh bằng Stockfish 19 từ các ván tự đấu: mỗi nước của người giải là nước tốt duy nhất, câu chiếu hết kết thúc bằng chiếu hết, mọi nước chiếu hết đều được chấp nhận. Có kỷ lục cá nhân, lịch sử đúng / sai của lượt vừa chơi và **bảng kỷ lục** toàn web (`/drills` trong luật Firebase)
- **Luyện toạ độ** (cạnh Puzzle Rush): 30 giây **Tìm ô** (bấm đúng ô được gọi tên) hoặc **Đọc ô** (chọn tên ô được tô, phím 1–4), nhìn từ phía Trắng / Đen / ngẫu nhiên, bật tắt toạ độ; có kỷ lục và bảng kỷ lục
- **Cờ 960 (Fischer Random)**: chọn **Biến thể › Cờ 960** ở bảng đấu máy / 2 người, hoặc ở thẻ *Chơi với bạn bè* khi tạo phòng Online. Hàng quân sau xếp ngẫu nhiên theo 960 thế chuẩn (số Scharnagl, 518 = cờ thường), nhập thành theo luật 960 (bấm Vua rồi bấm Xe, hoặc ô đích c/g của Vua), Stockfish chơi với `UCI_Chess960`, PGN có `[Variant "Chess960"]`. Luật đã kiểm bằng perft, khớp Stockfish trên 60 thế ngẫu nhiên có nhập thành. Ván Cờ 960 không tính Elo; chơi lại phòng Online giữ nguyên thế xuất phát
- **Bạn bè và thách đấu trực tiếp** (bản Firebase): kết bạn bằng tên đăng nhập trong thẻ *Chơi với bạn bè* hoặc nút **Kết bạn** trên trang hồ sơ người khác; thấy bạn nào **đang online / đang chơi**; bấm **Thách đấu** để tạo phòng (theo màu, thời gian, biến thể đã chọn) và gửi lời mời, máy của bạn hiện hộp **Nhận lời / Từ chối** trong vòng 15 giây. Dữ liệu ở `/friends`, `/presence`, `/invites` trong luật Firebase
- **Câu đố**: 23 câu (chiếu hết 1–2 nước, chĩa đôi, ghim, xiên, chiếu mở, phong cấp), đều đã kiểm chứng bằng bộ giải. Câu nhiều nước thì máy tự đáp trả bằng nước chống cự dai nhất; mọi nước chiếu hết đúng đều được chấp nhận. Có **câu đố hôm nay** kèm chuỗi ngày, đánh dấu câu đã giải, lọc theo độ khó
- **Thư viện khai cuộc**: **100 khai cuộc** chia 6 nhóm (Gambit, Ván mở, Nửa mở, Ván đóng, Ấn Độ & 1.d4, Khai cuộc cánh), có cả Gambit Alien, Jerome, Halloween, Vienna, Tấn công Marshall và Bongcloud, và 13 thế tàn cuộc kinh điển. Có ô tìm kiếm (gõ không dấu cũng được), xem lại từng nước trên bàn minh hoạ, **Tập với máy** (máy đi lại đúng chuỗi nước, bạn cầm bên chọn khai cuộc đó) hoặc đặt lên bàn 2 người. Ván tập từ Thư viện không tính Elo, nhưng vẫn hiện kết quả, lưu vào Nhật ký và được Sổ luyện lỗi chấm. Khai cuộc chỉ lưu chuỗi nước trong `library.js`, thế cờ được tính tự động nên luôn khớp
- **Tuỳ chọn** trong trang Hồ sơ: bật / tắt toạ độ, chấm nước đi hợp lệ, hiệu ứng trượt quân, tự phong Hậu, và **thông báo trình duyệt** khi contest đã đăng ký sắp bắt đầu (5 phút trước và lúc bắt đầu; cần mở web trong một tab)
- Bấm **?** để xem bảng phím tắt; pháo giấy khi thắng, giành huy chương hoặc giải câu đố không sai lần nào
- Cài web như ứng dụng trên điện thoại / máy tính (`manifest.webmanifest`)
- Đi lại, xoay bàn cờ, dùng tốt trên điện thoại

## Chạy thử

Mở file `index.html` bằng trình duyệt là chơi được.

Chế độ Online cần mạng Internet. Hai trình duyệt kết nối trực tiếp với nhau qua WebRTC; máy chủ công cộng miễn phí của PeerJS chỉ dùng để hai bên tìm thấy nhau. Link mời có dạng `…/index.html?room=MÃPHÒNG`, nên nên đăng trang lên GitHub Pages để gửi link cho bạn bè.

**Chơi khác mạng (4G, Wi-Fi trường / công ty):** nhiều mạng (nhất là 4G dùng CGNAT) không cho hai máy nối thẳng với nhau. Khi đó, sau 5 giây chưa nối được, web tự chuyển sang **đường dự phòng qua Firebase**: tin nhắn của ván đi qua mục `/relay` trong Realtime Database, chậm hơn một chút nhưng chơi bình thường (khung chat báo "đi qua máy chủ dự phòng"). **Cần dán lại `firebase-rules.json` mới (có mục `relay`) vào Firebase › Realtime Database › Rules rồi bấm Publish**, nếu không thì khác mạng sẽ báo "Không nối được với đối thủ". Muốn nhanh hơn nữa có thể thêm máy chủ TURN riêng (ví dụ tài khoản miễn phí ở metered.ca) vào `iceServers` trong `config.js`. Máy chủ TURN mặc định cũ của PeerJS đã ngừng chạy nên web không dùng nữa.

## Cấu trúc

| File | Nội dung |
|------|----------|
| `index.html` | Khung trang |
| `style.css` | Giao diện |
| `chess.js` | Engine luật cờ: sinh nước đi, kiểm tra chiếu, kết thúc ván; Cờ 960 (`Chess.fen960(n)`, nhập thành 960, Shredder-FEN) |
| `ai.js` | AI: tìm kiếm negamax, cắt tỉa alpha-beta, đánh giá thế cờ |
| `lessons.js` | Nội dung 159 bài học (20 phần, mỗi phần có `key` chủ đề) và bộ giải nhỏ (gợi ý, kiểm tra bài) |
| `learn.js` | Chế độ học cờ kiểu Duolingo |
| `tools/check-lessons.js` | Kiểm tra mọi bài học giải được: `node tools/check-lessons.js` |
| `tools/email-notify.gs` | Google Apps Script: thông báo qua Gmail, Gmail khôi phục, quên mật khẩu (xem mục Cài Apps Script) |
| `tools/appsscript.json` | Manifest (quyền) cho Apps Script ở trên |
| `tools/make-skins.js` | Tạo các bộ quân skin trong `pieces/<skin>/` từ bộ gốc: `node tools/make-skins.js` |
| `tools/make-neon-skin.js` | Vẽ bộ quân Neon (pieces/neon/): `node tools/make-neon-skin.js` |
| `tools/make-frames.js` | Vẽ các khung avatar (img/frames/): `node tools/make-frames.js` |
| `tools/make-art-skins.js` | Tạo 5 bộ quân vẽ riêng (ice, fire, gold, forest, galaxy): `node tools/make-art-skins.js` |
| `online.js` | Chế độ chơi online (PeerJS / WebRTC), gồm tìm trận tự động |
| `fairplay.js` | Fair-play: khoá tab khác khi đang đấu Online, theo dõi rời trang, chấm độ trùng máy của đối thủ, báo cáo và khoá xếp hạng (Admin › Fair-play) |
| `contest.js` | Contest: tạo / sửa (admin) kèm tuỳ chọn thời gian, Elo, số người, nhãn; Đấu trường (thưởng chuỗi thắng) và Hệ Thuỵ Sĩ (ghép vòng, miễn đấu, Buchholz); đăng ký, cộng điểm, bảng điểm, huy chương |
| `profile.js` | Tài khoản, hồ sơ, rank (exp và sao), Elo và lịch sử Elo, ảnh đại diện, bảng xếp hạng |
| `config.js` | Cấu hình Firebase cho tài khoản và bảng xếp hạng toàn thế giới |
| `firebase-rules.json` | Luật bảo mật dán vào Firebase |
| `sound.js` | Âm thanh nước đi (Web Audio) |
| `pieces/` | Bộ quân cờ SVG |
| `openings.js` | Bộ khai cuộc để nhận diện tên khai cuộc trong ván |
| `puzzles.js` | Câu đố chiến thuật, câu đố hôm nay, tiến độ giải |
| `drills.js` | Puzzle Rush (3 phút / 5 phút / Sống còn) và Luyện toạ độ, kỷ lục và bảng kỷ lục |
| `rush-bank.js` | Kho câu đố Puzzle Rush (sinh bằng Stockfish 19, sắp theo độ khó), chỉ tải khi chơi Rush |
| `friends.js` | Bạn bè, trạng thái online, lời mời thách đấu trực tiếp |
| `app.js` | Vẽ bàn cờ, xử lý thao tác, chuyển chế độ, trang Hồ sơ |
| `assistant.js` | Trang Trợ lý Royal Gambit: chẩn đoán điểm yếu, lộ trình, trò chuyện với huấn luyện viên và các công cụ tra cứu (Stockfish 19, nhận xét ván, bảng tàn cuộc, Thư viện kiến thức) |
| `cloudai.js` | Gọi Cloudflare Worker (Gemini 3.5 Flash-Lite của Google), nhận câu trả lời từng chữ và yêu cầu tra công cụ của AI |
| `tools/ai-worker.js` | Cloudflare Worker giữ khoá API, cẩm nang huấn luyện viên + thuật ngữ cờ tiếng Việt, danh sách công cụ tra cứu của AI, gọi Gemini 3.5 Flash-Lite (hoặc Workers AI của Cloudflare), chặn web lạ, giới hạn 20 lượt / phút / IP |
| `knowledge.js` | Thư viện kiến thức: bài viết theo chủ đề và tìm kiếm không dấu, gộp cả Thư viện khai cuộc và Học cờ |
| `knowledge-en.js` | Bản tiếng Anh của các bài trong Thư viện kiến thức (thêm bài ở `knowledge.js` thì thêm một dòng ở đây) |
| `pwa.js` | Ứng dụng (PWA): đăng ký service worker, nút cài đặt, thanh cập nhật, thanh điều hướng dưới đáy trên điện thoại, giữ màn hình sáng |
| `sw.js` | Service worker: lưu file để mở nhanh và chơi khi mất mạng |
| `manifest.webmanifest` | Thông tin ứng dụng: tên, biểu tượng, lối tắt |
| `firebase.json`, `.firebaserc` | Cấu hình đăng web lên Firebase Hosting |
| `coach.js` | Phân tích ván kiểu chess.com (xếp loại từng nước, độ chính xác hai bên) và Sổ luyện lỗi: thẻ ôn tập lặp lại ngắt quãng |
| `i18n.js`, `lang/` | Bộ dịch, gói ngôn ngữ và bố cục phải sang trái |
| `engine.js` | Hai engine, mỗi engine một Web Worker (lùi về `stockfish.js` cũ nếu không tải được): Stockfish 19 cho máy đi, đánh giá thế cờ, bảng phân tích; Stockfish 16 cho nút Gợi ý thường. Các lệnh chạy lần lượt theo mức ưu tiên: máy đi / Gợi ý chen trước bảng phân tích, bảng phân tích chen trước phân tích ván chạy nền |
| `stockfish-nnue-16-single.js` / `.wasm` | Stockfish 16 1 luồng (npm `stockfish@16.0.0`, GPLv3) cho nút Gợi ý. Gói không kèm mạng NNUE (40 MB) nên chạy đánh giá cổ điển |
| `stockfish-19-lite-single.js` / `.wasm` | Stockfish 19 bản lite 1 luồng (npm `stockfish@19.0.1`, GPLv3), chạy trên host tĩnh không cần header COOP/COEP |

## Tìm trận tự động

Không cần máy chủ riêng. Mọi người bấm **Tìm trận** (tab Online) cùng tranh một "phòng chờ" có ID cố định trên PeerJS: ai giành được thì ngồi chờ, người đến sau thấy phòng chờ đã có người thì nối vào, thế là hai người được ghép và vào ván ngay (màu quân ngẫu nhiên). Ghép xong, người chờ nhả phòng chờ ra để cặp tiếp theo dùng, nên nhiều cặp có thể ghép liên tiếp.

- Ván ghép tự động tính **rank và Elo** như mọi ván Online khác.
- Tìm tối đa 3 phút; không có ai thì báo và bạn bấm tìm lại. Bấm **Hủy tìm trận** bất cứ lúc nào.
- Hiện tại ghép với **bất kỳ ai** đang tìm, chưa lọc theo Elo (cần máy chủ riêng mới lọc được chính xác).
- Hằng số `SEARCH_LIMIT` (thời gian tìm tối đa) và tên phòng chờ nằm đầu `online.js`.

## Contest

Tab **Contest** nằm cạnh tab Online.

- **Tạo contest: chỉ admin** (chủ web `ADMIN` hoặc tài khoản được cấp quyền admin). Nút "Tạo contest" chỉ hiện với admin; luật Firebase chặn ở máy chủ nên sửa code trình duyệt cũng không tạo được. Muốn chỉ chủ web mới tạo được thì đổi `Profile.isAdmin()` thành `Profile.isOwner()` trong `contest.js` và `app.js`, đồng thời bỏ vế `root.child('admins')...` trong mục `contests` của `firebase-rules.json`.
- Admin đặt tên, mô tả (tuỳ chọn), giờ bắt đầu và thời lượng (30 phút đến 7 ngày). Xóa contest cũng xóa luôn bảng điểm.
- **Tuỳ chọn khi tạo** (đều không bắt buộc):
  - **Thời gian mỗi ván**: 1 phút · 3+2 · 5 phút · 10 phút (mặc định) · 15+10.
  - **Elo tối thiểu / tối đa**: chỉ người có Elo trong khoảng này đăng ký được (luật Firebase kiểm tra Elo lúc đăng ký).
  - **Số người tối đa**: đủ người thì đóng đăng ký (kiểm tra trên trình duyệt).
  - **Thể thức Đấu trường (Arena)**: ghép liên tục như trước. Bật **Thưởng chuỗi thắng** thì từ ván thắng thứ 3 liên tiếp, mỗi ván thắng được **+4** thay vì +2 (bảng điểm hiện 🔥 cạnh người đang có chuỗi; luật Firebase kiểm tra chuỗi và số ván thưởng).
  - **Thể thức Hệ Thuỵ Sĩ (Swiss)**: chia thời lượng thành 2–15 vòng bằng nhau (form báo ngay nếu một vòng ngắn hơn thời gian tối đa của một ván). Đầu mỗi vòng, người đầu tiên vào vòng ghép cặp rồi ghi lên `/contestPairs` (ai cũng tính ra cùng một bảng ghép): xếp theo điểm → hệ số Buchholz → tên, người cao nhất gặp người kế tiếp **chưa từng gặp**; lẻ người thì người thấp nhất chưa từng được miễn đấu **miễn đấu (+2)**. Mỗi cặp vào phòng riêng; đối thủ không vào sau 5 phút (và mình đã chờ ít nhất 3 phút) thì mình được **xử thắng (+2)**. Kết quả từng vòng ở `/contestRes`. Bằng điểm xét **Buchholz (BH)** (tổng điểm các đối thủ đã gặp). Trang chi tiết hiện bảng ghép vòng hiện tại kèm kết quả.
  - **Nhãn**: **OFFICIAL** cho giải chính thức của web, **CẤP PHƯỜNG** và **CẤP THÀNH PHỐ** cho giải cấp phường / thành phố; nhãn hiện ở danh sách và trang chi tiết contest.
- **Sửa** đổi được tên, mô tả, nhãn bất cứ lúc nào; giờ và các tuỳ chọn thi đấu chỉ đổi được trước giờ bắt đầu. **Nhân bản** chép mọi tuỳ chọn sang contest mới (đặt giờ mới rồi bấm Tạo).
- **Đăng ký trước**: chỉ đăng ký (hoặc hủy đăng ký) được trước giờ bắt đầu. Contest đã bắt đầu thì đóng đăng ký. Admin phải đặt giờ bắt đầu ở tương lai để mọi người kịp đăng ký.
- **Tự ghép cặp**: đến giờ, ai đã đăng ký và đang mở web sẽ tự được chuyển sang Online và vào phòng chờ riêng của contest, ghép với người đã đăng ký khác. Ván xong, sau 8 giây web tự tìm ván tiếp theo cho tới hết giờ. Thanh thông báo dưới thanh trên cùng cho biết contest sắp / đang diễn ra, có nút **Tạm dừng** / **Tiếp tục thi đấu**.
- Không cắt ngang việc đang làm: đang chơi với máy hoặc đang làm bài học thì web đợi xong mới ghép. Bấm Hủy tìm trận, Rời phòng hoặc chuyển khỏi tab Online thì tạm dừng tự ghép.
- Trong contest không có "Chơi lại ván mới" với cùng đối thủ (chống hai người quen cày điểm cho nhau); mỗi ván mới đều ghép lại.
- Điểm contest: **thắng +2, hòa +1, thua 0** (Đấu trường có thưởng chuỗi thắng: +4 từ ván thắng thứ 3 liên tiếp). Xếp hạng theo điểm, rồi Buchholz (Hệ Thuỵ Sĩ), rồi số ván thắng, rồi ít ván hơn. Bằng hết thì cùng hạng.
- **Huy chương**: khi contest kết thúc hẳn (30 phút sau giờ kết thúc), hạng 1, 2, 3 nhận huy chương **Vàng, Bạc, Đồng** (phải chơi ít nhất 1 ván). Huy chương hiện trong trang **Hồ sơ** (bấm vào để mở contest đó), cạnh tên trên **bảng xếp hạng**, trên bục trao giải của contest, và web báo ngay khi bạn vừa giành huy chương. Không lọt top 3 thì không có huy chương.
- Ván contest vẫn tính **rank và Elo** như ván Online thường, và theo cùng luật: ván dưới 4 nước không tính điểm gì cả. Chỉ ván bắt đầu trong giờ contest mới được tính.
- Ván bắt đầu trước giờ kết thúc vẫn được tính tới 30 phút sau đó (hằng số `GRACE` trong `contest.js`, và con số `1800000` trong `firebase-rules.json`).
- Dữ liệu Firebase: `/contests/<id>` (chỉ admin ghi; có thêm `tc`, `minElo`, `maxElo`, `maxPlayers`, `format`, `rounds`, `streak`, `label`), `/contestPairs/<id>/<vòng>`, `/contestRes/<id>/<vòng>/<uid>` (Hệ Thuỵ Sĩ) và `/contestScores/<id>/<uid>` (mỗi người chỉ ghi dòng của mình, mỗi lần chỉ +1 ván và đúng số điểm). **Nếu bạn đã dán luật cũ thì phải dán lại toàn bộ `firebase-rules.json` mới rồi bấm Publish.**
- Mỗi người chỉ được ghi điểm cách nhau ít nhất 20 giây (luật Firebase kiểm tra bằng giờ máy chủ), chặn kiểu gửi điểm liên tục.
- Không có máy chủ riêng nên việc ghép chạy trên trình duyệt: người đã đăng ký phải **mở web** trong giờ contest thì mới được ghép.
- Chế độ cục bộ (chưa cấu hình Firebase): contest chỉ có trong trình duyệt này, nên chỉ hợp để chạy thử.
- Giống phần rank, điểm contest do trình duyệt gửi lên nên người rành kỹ thuật vẫn có thể gian lận dần; luật server chỉ chặn được kiểu cộng điểm khống.

## Học cờ

Tab **Học cờ** có lộ trình kiểu Duolingo: **12 phần, 106 bài**, đi từ cơ bản tới nâng cao: làm quen bàn cờ → cách đi từng quân → luật đặc biệt → chiếu và thoát chiếu → chiếu hết 1 nước → chiến thuật (chĩa đôi, ghim, xiên, chiếu đôi, phát hiện…) → chiếu hết 2 nước → tàn cuộc → khai cuộc → nâng cao (đấu với máy, bài kiểm tra cuối khoá).

- Mỗi bài có vài thử thách: trắc nghiệm, bấm vào ô, đi quân ăn sao, đi đúng chuỗi nước, giải thế cờ chiếu hết (máy chống đỡ), đấu với máy để chiếu hết hoặc phong cấp.
- Mỗi bài có **3 tim**, sai mất 1 tim, hết tim thì làm lại. Câu trắc nghiệm trả lời sai sẽ được hỏi lại ở cuối bài. Không sai và không dùng gợi ý thì được 3 sao.
- Bài mới +10 XP (+5 nếu 3 sao), ôn lại +5 XP. Mục tiêu hằng ngày 30 XP, học mỗi ngày để giữ chuỗi ngày học.
- Bài được mở lần lượt. Đã biết chơi thì bấm **Nhảy cóc** ở một phần đang khoá để làm bài kiểm tra 6 câu và mở khoá luôn phần đó.
- Tiến độ lưu trong trình duyệt theo từng tài khoản. Có thể dùng phím 1–4 để chọn đáp án và Enter để kiểm tra / tiếp tục.
- Thêm hoặc sửa bài trong `lessons.js` (đầu file có mô tả các loại thử thách), rồi chạy `node tools/check-lessons.js` để kiểm tra: thế cờ đúng luật, mọi ngôi sao ăn được, chuỗi nước hợp lệ, bài chiếu hết thật sự có lời giải đúng số nước.

## Hệ thống rank

Các hằng số (exp thắng/hòa/thua, exp mỗi sao, số sao mỗi rank, tên và màu rank) nằm ở đầu file `profile.js` nên dễ chỉnh. Nếu đổi exp thắng/hòa/thua thì nhớ sửa luôn `firebase-rules.json` (con số 15, 5, 10) cho khớp.

## Hệ thống Elo

Elo là hệ thống riêng, **không ảnh hưởng đến rank** ở trên (rank vẫn chỉ tính ván Online theo exp và sao). Công thức giống chess.com / FIDE:

```
Elo kỳ vọng  E = 1 / (1 + 10^((Elo đối thủ − Elo của bạn) / 400))
Elo mới        = Elo cũ + K × (kết quả − E)      (thắng 1, hòa 0.5, thua 0)
```

- **K** = 40 trong 20 ván Elo đầu, 24 khi Elo dưới 2000, 16 khi từ 2000 trở lên. Thắng luôn được ít nhất +1, thua luôn mất ít nhất −1. Elo thấp nhất là 100.
- **Elo khởi điểm**: lần đầu đăng nhập web hỏi bạn là ai: Người mới 400, Cơ bản 700, Trung cấp 1000, Expert 1200, Cao thủ 1500.
- **Elo của máy**: Dễ 800, Trung bình 1200, Khó 1600 (hằng số `BOT_ELO` trong `profile.js`; ô "Độ khó" trong `index.html` ghi cùng số này).
- **Ván Online**: đổi cả rank (exp) lẫn Elo, dùng Elo của đối thủ (hai bên gửi Elo cho nhau lúc vào phòng; bản Firebase còn lấy Elo, exp và danh hiệu của đối thủ từ máy chủ khi khớp được tài khoản, thay cho số do trình duyệt đối thủ tự khai). **Ván đấu máy**: chỉ đổi Elo.
- **Không tính Elo** nếu: ván dưới 4 nước, 2 người cùng máy, hoặc ván đấu máy có dùng **Gợi ý** / **Đi lại** (kể cả admin và chủ web). Bỏ ván đấu máy giữa chừng (bấm Ván mới, đổi chế độ) bị tính thua.

Các hằng số Elo (K, Elo khởi điểm, các mức trình độ, Elo của máy) nằm ở đầu `profile.js`. Nếu đổi mức trình độ hay K lớn nhất thì sửa luôn `firebase-rules.json` (con số 400, 1500 và 40) cho khớp.

## Admin

- **ADMIN** là tên đăng nhập của chủ web (so sánh không phân biệt hoa thường). Chỉ tài khoản này cấp / thu hồi được quyền admin cho người khác và có bảng quản trị đầy đủ (thêm khung avatar và CSV).
- Người được cấp quyền có nhãn **Admin** trong trang hồ sơ, ai bấm vào hồ sơ cũng thấy (giống nhãn Chủ web; không hiện ở bảng xếp hạng, ván đấu hay contest). Họ cũng thấy tab **Admin**, nhưng chỉ có **mute chat**, **cấp / gỡ danh hiệu** và **thông báo toàn web** (kể cả gửi về Gmail); không mute được admin khác và chủ web, không đổi được danh hiệu của chủ web.
- Người được cấp quyền là **admin**: có bảng phân tích Stockfish 19, dùng vẫn được tính Elo và rank; nút **Gợi ý** (Stockfish 16) và **Đi lại** khi đấu máy thì vẫn làm ván không tính Elo như mọi người. Ván Online không có Gợi ý cho admin lẫn người thường; admin và chủ web thấy bảng phân tích Stockfish 19, kể cả khi đang đánh Online. **Thanh đánh giá** bên cạnh bàn cờ chỉ hiện khi xem lại / phân tích ván đã xong, với mọi người kể cả admin (đang đánh với máy, 2 người hay Online đều ẩn). Admin mới được cấp quyền chỉ cần vào lại tab Online (hoặc tải lại trang) là thấy nút.
- **Hãy tự đăng ký tài khoản `ADMIN` trước khi gửi link web cho ai**, vì ai đăng ký tên này trước sẽ là chủ web. Tên bắt đầu bằng `admin` (ví dụ `admin2`, `Admin_VN`) bị chặn với mọi người khác để không ai mạo danh.
- Tên đăng nhập luôn duy nhất: `ADMIN`, `Admin` và `admin` là cùng một tên.
- Chế độ Firebase: quyền admin lưu ở `/admins/<uid>`, danh sách này công khai để mọi người thấy nhãn trong hồ sơ, còn luật server chỉ cho tài khoản có email `admin@rg-user.app` ghi vào đó, nên không ai tự cấp quyền cho mình được. **Nếu bạn đã dán luật cũ thì phải dán lại toàn bộ `firebase-rules.json` mới rồi bấm Publish.** Nếu đổi tên chủ web (hằng số `OWNER` trong `profile.js`) thì sửa luôn email `admin@rg-user.app` trong `firebase-rules.json` cho khớp.
- Nút Gợi ý của admin và bảng phân tích chạy ngay trên máy người dùng, server không chặn được ai sửa code để tự bật; đây cũng là giới hạn chung của cả hệ thống điểm (xem phần bên dưới).

## Tài khoản và bảng xếp hạng toàn thế giới

Web có 2 chế độ, tự chọn theo `config.js`:

- **Chế độ cục bộ** (mặc định, `config.js` để trống): tài khoản, rank và bảng xếp hạng chỉ có trong trình duyệt này. Dùng để chạy thử.
- **Toàn thế giới**: mọi người đăng ký trên web của bạn dùng chung một bảng xếp hạng. Cần cấu hình Firebase một lần (miễn phí, khoảng 5 phút):

1. Vào <https://console.firebase.google.com>, tạo project mới.
2. **Build → Authentication → Get started → Sign-in method**: bật **Email/Password** (chỉ cần bật mục đầu, không cần bật "Email link").
3. **Build → Realtime Database → Create database** (chọn khu vực Singapore), rồi sang tab **Rules**, dán toàn bộ nội dung file `firebase-rules.json` và bấm **Publish**. (Tài khoản và exp rank đã có vẫn giữ nguyên, người chơi cũ chỉ cần chọn trình độ một lần để có Elo. Luật này đã gồm cả phần Contest.)
4. **Project settings → General**: tạo một Web app nếu chưa có, chép **Web API Key**; chép địa chỉ database ở trang Realtime Database.
5. Điền 2 giá trị đó vào `config.js`, rồi đăng web lên mạng (mục dưới).

Cách hoạt động: tên đăng nhập được đổi thành email giả `tên@rg-user.app` để dùng đăng nhập email/mật khẩu của Firebase, nên **không có chức năng quên mật khẩu**. Luật server chặn tạo điểm khống: tài khoản mới bắt đầu từ 0 exp và 800 Elo, chỉ được chọn trình độ một lần (400–1500), mỗi ván chỉ được +15 / +5 / −10 exp, Elo mỗi ván đổi tối đa 40, hai ván cách nhau ít nhất 10 giây, và mỗi người chỉ sửa được dữ liệu của chính mình. Tuy vậy điểm vẫn do trình duyệt tự gửi lên, nên người rành kỹ thuật vẫn có thể gian lận dần; đây là bảng xếp hạng cho vui, không phải giải đấu.

## Đăng nhập bằng Google (Gmail)

Nút **Đăng nhập bằng Google** trên màn hình đăng nhập (chỉ hiện ở bản Firebase). Lần đầu đăng nhập, người chơi chọn **tên hiển thị** (giống tên đăng nhập: 3–20 ký tự, không trùng ai, không bắt đầu bằng `admin`); các lần sau vào thẳng. Tên được giữ duy nhất nhờ "sổ tên" `/usernames` trên Firebase (tài khoản tên + mật khẩu cũ tự ghi tên vào sổ ở lần đăng nhập tiếp theo).

Cài một lần trong Firebase Console:
1. **Authentication › Sign-in method › Add new provider › Google › Enable**, chọn email hỗ trợ, bấm Save.
2. **Authentication › Settings › Authorized domains**: thêm tên miền web (ví dụ `ten-ban.github.io`). `localhost` có sẵn để chạy thử.
3. Dán lại toàn bộ `firebase-rules.json` (có thêm `usernames`, `notify`, `history`) rồi bấm **Publish**.
4. `config.js` đã có `authDomain` (`<project-id>.firebaseapp.com`); đổi project thì sửa cho khớp.

### Đăng nhập Google trên điện thoại

Bản này đã sửa lỗi đăng nhập Google trên điện thoại:
- **Cửa sổ Google bị chặn**: trước đây web chỉ tải thư viện Firebase *sau khi* bấm nút, nên Safari / Chrome điện thoại coi cửa sổ Google là quảng cáo và chặn. Giờ thư viện được **tải sẵn** khi màn đăng nhập hiện ra và cửa sổ mở ngay trong lần bấm. Nếu trình duyệt vẫn chặn, web tự chuyển sang **đăng nhập bằng chuyển trang** (redirect) khi có thể.
- **Mở link trong Zalo, Facebook, Messenger, Instagram, TikTok…**: Google cấm đăng nhập trong trình duyệt nhúng của các app này (lỗi `403 disallowed_useragent`). Web tự nhận ra và hiện hướng dẫn **Mở bằng Chrome / Safari** (Android có nút mở thẳng Chrome) và nút **Sao chép link**.
- **Ứng dụng đã cài trên iPhone / iPad** (Thêm vào MH chính): iOS không cho cửa sổ Google gửi kết quả về ứng dụng, nên web dùng cách **chuyển trang thẳng**: Google trả mã về đúng địa chỉ web, web đổi mã lấy phiên Firebase. Cần cài **một lần** trong Google Cloud:
  1. Mở <https://console.cloud.google.com/apis/credentials?project=chess-ab046> bằng tài khoản Google chủ project.
  2. Mục **OAuth 2.0 Client IDs** › bấm **Web client (auto created by Google Service)**.
  3. **Authorized redirect URIs** › **Add URI** › dán đúng địa chỉ web, có dấu `/` ở cuối, ví dụ `https://phuchello2811-web.github.io/Royal-Gambit/`. Bấm **Save**, đợi khoảng 5 phút.
  4. Đổi tên miền (hoặc thêm tên miền khác) thì thêm địa chỉ đó vào danh sách này. Chưa thêm thì Google báo lỗi `redirect_uri_mismatch`.
- Trình duyệt chặn cookie bên thứ ba: để chắc chắn nhất, **đăng web lên Firebase Hosting** (mục bên dưới). Khi web chạy trên `<project-id>.web.app` hoặc `<project-id>.firebaseapp.com`, web tự dùng chính tên miền đó cho trang đăng nhập Google nên cả popup lẫn redirect đều chạy ổn trên mọi trình duyệt điện thoại.

## Thông báo qua Gmail

Người chơi bật **Gửi thông báo về Gmail** trong Hồ sơ › Cài đặt để nhận thư khi: admin đăng **thông báo toàn web** có tick "Gửi cả về Gmail", **có contest mới**, và **contest đã đăng ký sắp bắt đầu** (≤ 15 phút). Tài khoản Google dùng luôn Gmail đăng nhập; tài khoản tên + mật khẩu cần thêm **Gmail khôi phục** trước (xem mục dưới). Web là trang tĩnh nên không tự gửi email; việc gửi do một **Google Apps Script** chạy bằng Gmail của chủ web đảm nhận (miễn phí, khoảng 100 thư / ngày). Luật Firebase chỉ cho mỗi người đăng ký đúng Gmail đã xác minh của chính mình, nên không ai dùng được để gửi thư cho người khác. Thư được gửi trong vòng 5 phút sau khi đăng.

## Quên mật khẩu và Gmail khôi phục

Tài khoản tên + mật khẩu dùng email nội bộ (`ten@rg-user.app`) nên cần một Gmail thật để lấy lại mật khẩu:
- **Thêm Gmail khôi phục**: Hồ sơ › Cài đặt › **Gmail khôi phục** › Thêm › nhập Gmail › nhập mã 6 số được gửi về Gmail đó. Có thể đổi hoặc gỡ bất cứ lúc nào.
- **Quên mật khẩu**: ở màn hình đăng nhập bấm **Quên mật khẩu?** › nhập tên đăng nhập › nhập mã 6 số gửi về Gmail khôi phục cùng mật khẩu mới. Sau khi đổi, Gmail nhận thêm một thư báo "mật khẩu đã được đặt lại".
- Mã hết hạn sau 10 phút, sai 5 lần là huỷ; mỗi tài khoản tối đa 1 mã / phút và 5 mã / giờ. Tài khoản chưa thêm Gmail khôi phục thì không lấy lại được qua email (admin hỗ trợ trong Firebase Console › Authentication).
- Tài khoản Google không có mật khẩu riêng, cứ bấm "Đăng nhập bằng Google".
- Chưa điền `mailApi` trong `config.js` thì web ẩn các tính năng này.

## Cài Apps Script (thông báo Gmail + quên mật khẩu)

Làm một lần (đã cài bản cũ thì dán code mới đè lên rồi làm tiếp từ bước 2):
1. Vào <https://script.google.com> › **New project**, dán toàn bộ `tools/email-notify.gs` vào `Code.gs`, bấm Save. **Phải dùng tài khoản Google là chủ (Owner) project Firebase.**
2. **Project Settings** (bánh răng) › tick **Show "appsscript.json" manifest file in editor**. Quay lại Editor, mở `appsscript.json`, thay toàn bộ bằng nội dung `tools/appsscript.json`, bấm Save.
3. **Project Settings › Script properties**: thêm `DB_URL` (giống `databaseURL`), `DB_SECRET` (Firebase Console › Project settings › Service accounts › **Database secrets** › Show) và `SITE_URL` (địa chỉ web).
4. Chọn hàm **setup**, bấm **Run**, cho phép quyền (màn hình "Google hasn't verified this app" thì bấm Advanced › Go to … (unsafe), vì đây là script của chính bạn). Script tự chạy mỗi 5 phút.
5. Chọn hàm **testAdmin**, bấm **Run**: Execution log phải hiện `OK – project …`. Báo lỗi 403 thì kiểm tra lại bước 1 (tài khoản chủ project).
6. **Deploy › New deployment** › biểu tượng bánh răng › **Web app** › Execute as: **Me** › Who has access: **Anyone** › Deploy. Copy **Web app URL** (`https://script.google.com/macros/s/…/exec`) dán vào `mailApi` trong `config.js`, rồi up `config.js` lên.
7. Dán lại `firebase-rules.json` mới (có mục `recovery`) vào Firebase › Realtime Database › Rules › Publish.
8. (Tuỳ chọn) chạy **testEmail** để gửi thử thư cho chính bạn.

Sau này sửa code Apps Script: **Deploy › Manage deployments** › bút chì › Version: **New version** › Deploy (URL giữ nguyên).

`DB_SECRET` là khoá quản trị cơ sở dữ liệu: chỉ để trong Script properties, không dán vào file web. Web app URL thì công khai được (nó chỉ nhận các yêu cầu đã kiểm tra ở trên).

## Chế độ khách

Nút **Chơi với tư cách khách**: vào chơi không cần tài khoản (đấu máy, 2 người cùng máy, câu đố, học cờ, thư viện, nhật ký và phân tích trên máy này). Khách **không có rank / Elo** (đấu máy không tính Elo), **không chơi Online**, **không tham gia contest** (vẫn xem được bảng xếp hạng và danh sách contest). Bấm vào các tính năng đó, hoặc nút trên Trang chủ, để chuyển sang đăng nhập / đăng ký. Tiến độ của khách lưu trên máy này.

## Ứng dụng (PWA)

Royal Gambit là một Progressive Web App: cùng một mã nguồn chạy được trên web, điện thoại và máy tính, không cần lên kho ứng dụng.
- **Cài đặt**: Android / Chrome / Edge bấm nút **Cài ứng dụng** (thanh bên, Trang chủ hoặc mục **Khác** trên điện thoại). iPhone / iPad: Safari › **Chia sẻ** › **Thêm vào MH chính** (web hiện hướng dẫn khi bấm nút).
- **Bắt buộc HTTPS** (GitHub Pages, Firebase Hosting đều có sẵn); `localhost` cũng chạy được để thử.
- `sw.js` (service worker) lưu sẵn các file của web để mở nhanh và dùng được khi mất mạng; Stockfish được lưu ở lần dùng đầu. Các file trong `index.html` có `?v=N`: **tăng số này khi sửa file** để máy người chơi nhận bản mới (thanh "Có phiên bản mới" sẽ hiện). Thêm file mới cần có lúc offline thì thêm vào danh sách `CORE` trong `sw.js` và đổi `VERSION`.
- `manifest.webmanifest`: tên, màu, biểu tượng (`img/icon-192.png`, `img/icon-512.png`, `img/icon-maskable-512.png`) và lối tắt.
- Muốn đưa lên **Google Play / Microsoft Store**: dùng <https://www.pwabuilder.com>, dán địa chỉ web, tải gói Android (TWA) / Windows rồi nộp lên cửa hàng. Gói này chỉ là "vỏ" mở web của bạn nên mọi cập nhật trên web có hiệu lực ngay, không phải nộp lại.

## Đăng lên Firebase Hosting (khuyên dùng)

Cùng project với Firebase Auth / Realtime Database nên đăng nhập Google chạy tốt nhất trên điện thoại.
1. Cài Node.js, rồi chạy `npm install -g firebase-tools` và `firebase login`.
2. Trong thư mục web: `firebase deploy --only hosting` (`firebase.json` và `.firebaserc` đã có sẵn; đổi project thì sửa `.firebaserc`).
3. Web có địa chỉ `https://<project-id>.web.app`. Tên miền này đã nằm sẵn trong Authorized domains.

Muốn đăng luôn luật cơ sở dữ liệu từ máy: `firebase deploy --only database` (dùng `firebase-rules.json`).

## Đăng lên GitHub Pages

1. Đẩy code lên một repository GitHub.
2. Vào **Settings → Pages**.
3. Ở mục **Source** chọn **Deploy from a branch**, branch `main`, thư mục `/ (root)`, rồi bấm **Save**.
4. Sau khoảng 1 phút, trang có địa chỉ `https://<tên-tài-khoản>.github.io/<tên-repo>/`.

## Bản quyền

Bộ quân cờ `pieces/` là bộ *cburnett* của Colin M.L. Burnett, phát hành theo giấy phép GPLv2+ (lấy từ [lichess-org/lila](https://github.com/lichess-org/lila)).

## Fair-play (chống gian lận)

File `fairplay.js`. Web là trang tĩnh, hai người chơi nối thẳng với nhau, nên chống gian lận gồm nhiều lớp nhỏ thay vì một máy chủ theo dõi:

- **Khoá tab khác:** đang có ván Online thì mọi tab Royal Gambit khác trên cùng trình duyệt bị che lại (không dùng Gợi ý, chơi với máy, phân tích song song). Phím tắt ở tab đó cũng bị chặn.
- **Theo dõi rời trang:** trong ván Online, web đếm số lần rời tab / cửa sổ, số lần rời lúc đang tới lượt và số lần "rời ≥ 3 giây rồi quay lại đi ngay trong 2,5 giây". Lần đầu rời trang lúc tới lượt, người chơi được nhắc trong khung chat. Số liệu gửi kèm mỗi nước đi cho máy đối thủ.
- **Chấm độ trùng máy:** sau ván Online, Stockfish 19 vốn đã phân tích cả ván (Sổ luyện lỗi). Máy của **mỗi người chấm nước của đối thủ** (người gian lận không sửa được máy người khác): tỉ lệ trùng nước tốt nhất, độ chính xác so với Elo, số nước sai, độ đều của thời gian suy nghĩ, số lần rời trang. Bỏ qua khai cuộc, nước bắt buộc và thế cờ đã thắng / thua rõ (|đánh giá| ≥ 8). Nghi vấn cao thì tự gửi báo cáo cho admin (kèm PGN).
- **Báo cáo tay:** nút **Báo cáo gian lận** trong ván Online (cần đăng nhập). Mỗi người tối đa 1 báo cáo / 30 giây.
- **Admin › Fair-play:** danh sách người bị báo cáo, mức nghi vấn, số người báo, độ trùng máy trung bình, từng báo cáo (sao chép PGN để Nhập ván phân tích lại). Admin bấm **Khoá xếp hạng** / **Gỡ khoá**. Người bị khoá: không ghi được Elo / exp / điểm contest, không vào hàng đợi tìm trận (vẫn chơi phòng riêng không tính Elo), bị ẩn khỏi bảng xếp hạng; ván gặp họ không tính Elo cho cả hai bên. Admin không khoá được admin khác và chủ web.
- Firebase: `fpReports` (chỉ admin đọc), `fpBans` (công khai, chỉ admin ghi), `fpLast` (giới hạn tốc độ báo cáo). **Phải dán lại toàn bộ `firebase-rules.json` mới rồi bấm Publish.**
- Giới hạn: không lớp nào tuyệt đối (ví dụ dùng máy ở thiết bị khác). Một báo cáo tự động chưa đủ kết luận; nên xem nhiều ván, nhiều người báo trước khi khoá.

## Trợ lý Royal Gambit: máy chủ

Phần trò chuyện của Trợ lý dùng mô hình ngôn ngữ Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) của Google qua một **Cloudflare Worker** (miễn phí 100.000 lượt / ngày). Web là trang tĩnh nên không được để khoá API trong code; Worker giữ khoá giúp.

**Trợ lý "biết" cờ nhờ đâu.** Không cần huấn luyện lại mô hình; kiến thức được đưa vào ba chỗ:
- `tools/ai-worker.js` › `COACH`: cẩm nang huấn luyện viên (vai trò "Trợ lý Royal Gambit", cách chẩn đoán nguyên nhân gốc, ưu tiên theo từng mức Elo, cấu trúc nhận xét ván, cách giải thích và giao bài tập, quy ước ký hiệu) và bảng thuật ngữ cờ tiếng Việt. Sửa rồi **Deploy** lại Worker là có hiệu lực ngay, không cần đẩy web.
- `tools/ai-worker.js` › `TOOLS`: các công cụ AI được tự gọi. Trình duyệt người chơi thực hiện chúng (`assistant.js` › `runTool`): `search_knowledge` (Thư viện kiến thức), `get_player_profile`, `get_recent_games` (kèm nước sai và FEN), `review_game` (Stockfish 19 chấm cả ván, trả về các khoảnh khắc quyết định), `get_current_position`, `analyse_position` (Stockfish 19 trên máy người chơi + Lichess cloud eval), `endgame_tablebase` (bảng tàn cuộc Lichess, ≤ 7 quân), `search_wikipedia` (Wikipedia tiếng Việt / tiếng Anh). Nhờ vậy trợ lý dựa vào máy phân tích thật thay vì tự đoán biến cờ. **Sửa `COACH` / `TOOLS` thì phải dán lại code vào Worker và bấm Deploy.**
- `knowledge.js`: Thư viện kiến thức. Thêm bài ở đây là trợ lý tra được ngay.

1. **Chọn nơi chạy mô hình** (dùng được nhiều nguồn cùng lúc; Worker thử lần lượt **Gemini → Z.ai GLM → Workers AI**, nguồn trước hỏng / hết hạn mức thì tự chuyển sang nguồn sau):
   - **Gemini API của Google:** vào [Google AI Studio](https://aistudio.google.com) › **Get API key** › Create API key. Mô hình mặc định `gemini-3.5-flash-lite` có **gói miễn phí** (giới hạn số lượt mỗi phút / mỗi ngày; đông người hỏi thì có người gặp "Máy chủ AI đang bận"). Muốn nhiều lượt hơn thì bật thanh toán (Paid tier) cho project trong AI Studio. Lưu ý: ở gói miễn phí, Google có thể dùng nội dung gửi lên để cải thiện sản phẩm. Kiểm tra giá và hạn mức mới nhất trong AI Studio.
   - **Z.ai GLM (dự phòng):** vào [z.ai](https://z.ai) › API Keys › tạo khoá. Mô hình mặc định `glm-4.7-flash` (miễn phí). Chỉ dùng khi mọi khoá Gemini đều không dùng được.
   - **Workers AI của Cloudflare:** không cần khoá Gemini; Worker chạy `@cf/zai-org/glm-4.7-flash` ngay trên Cloudflare, có hạn mức miễn phí mỗi ngày rồi mới tính tiền.
2. **Tạo Worker:** [dash.cloudflare.com](https://dash.cloudflare.com) › Workers & Pages › Create › Create Worker › đặt tên (ví dụ `royal-gambit-ai`) › Deploy › **Edit code** › xoá hết, dán toàn bộ `tools/ai-worker.js` › **Deploy**.
3. **Cài biến:** Worker › Settings › Variables and Secrets:
   - `ALLOWED_ORIGINS` (Text) = địa chỉ web, ví dụ `https://phuchello2811-web.github.io` (không có đường dẫn phía sau; thêm `,http://localhost:8000` nếu chạy thử trên máy).
   - Gemini, **tối đa 10 khoá** (mỗi khoá một **Secret**): `GEMINI_API_KEY`, `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3` … `GEMINI_API_KEY_10` (hoặc một secret `GEMINI_API_KEYS` chứa nhiều khoá cách nhau dấu phẩy). Hạn mức miễn phí tính theo **project**, nên tạo khoá ở nhiều project / tài khoản Google khác nhau mới cộng dồn được. Mỗi lượt bắt đầu từ một khoá khác; khoá báo 429 (hết hạn mức) nghỉ 60 giây, khoá sai / bị thu hồi nghỉ 10 phút, Worker chuyển ngay sang khoá kế tiếp. Tuỳ chọn (Text): `MODEL` (đổi mô hình), `THINKING` = `low` / `medium` / `high` (suy nghĩ kỹ hơn nhưng chậm và tốn token hơn; mặc định để mức của mô hình), `FALLBACK_MODEL` (mô hình dự phòng khi quá tải, mặc định `gemini-flash-lite-latest`, đặt `none` để tắt).
   - Z.ai GLM, **2 khoá** (Secret): `ZAI_API_KEY_1`, `ZAI_API_KEY_2`. Tuỳ chọn (Text): `ZAI_MODEL` (mặc định `glm-4.7-flash`), `ZAI_BASE` (tài khoản GLM Coding Plan thì đặt `https://api.z.ai/api/coding/paas/v4`).
   - Workers AI (dự phòng cuối, nên thêm): Settings › Bindings › Add › **Workers AI**, tên biến `AI`.
4. Mở địa chỉ Worker (dạng `https://royal-gambit-ai.<tên>.workers.dev`) trên trình duyệt: thấy `{"ok":true,...,"sources":{"gemini":{"keys":10,...},"zai":{"keys":2,...}}}` là xong (chỉ hiện số khoá đã nạp và số khoá đang nghỉ, không bao giờ hiện khoá). Dán địa chỉ đó vào `aiApi` trong `config.js` rồi đẩy web lên.

Worker chỉ nhận yêu cầu từ các địa chỉ trong `ALLOWED_ORIGINS`, mỗi IP tối đa 20 lượt gọi mỗi phút (một câu hỏi thường cần 2–3 lượt vì AI tra công cụ), hội thoại tối đa 40 tin và 60.000 ký tự, chỉ các công cụ trong `TOOLS`; mô hình, số chữ trả lời và câu dặn "chỉ nói về cờ vua" do Worker quyết định nên trang web không đổi được. Lưu ý: `ALLOWED_ORIGINS` chặn được web khác dùng ké trên trình duyệt, nhưng ai biết địa chỉ Worker vẫn gọi trực tiếp được (trong giới hạn 20 lượt / phút / IP), vì vậy đừng bật mô hình tính tiền mà không đặt hạn mức chi tiêu trong Google AI Studio / Cloud Billing và Cloudflare.

