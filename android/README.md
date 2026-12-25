# NFilm TV

Ứng dụng Android 6.0 trở lên, dành cho màn hình ngang và remote. APK dùng chung cho chip ARM, ARM64 và x86, không cần chạy máy chủ trên máy tính.

## Cài trên Android TV

1. Tải [APK bản 1.1.0](https://github.com/NFuoq/NFilm/releases/download/tv-v1.1.0/NFilm-TV-1.1.0.apk) từ repo NFuoq/NFilm và chép vào USB. Nếu đã cài 1.0.0, chọn **Cập nhật** để giữ lịch sử.
2. Trên TV, dùng trình quản lý tệp mở APK. Nếu được hỏi, cho phép ứng dụng quản lý tệp này cài ứng dụng từ nguồn ngoài. Tắt lại quyền sau khi cài. Giữ nguyên Play Protect.
3. Mở **NFilm** trong danh sách ứng dụng.

## Nguồn và bộ lọc

- Chọn tên nguồn cạnh nút **Lọc phim** để đổi nguồn. Nút **Chiếu rạp** dùng KKPhim hoặc VodPhim.
- **KKPhim** cho phép kết hợp loại phim, nhiều thể loại, quốc gia, năm và ngôn ngữ. Chọn **Xong** sau khi chọn thể loại, sau đó **Áp dụng**. **Đặt lại** xóa các tiêu chí.
- **VSMov**, **VodPhim** và **Nguồn C** hỗ trợ một tiêu chí danh mục mỗi lần cùng với sắp xếp. VSMov có Thịnh hành và TV thực tế. VodPhim có Đang chiếu, không có lọc ngôn ngữ.
- Mặc định theo thứ tự cập nhật của nguồn. KKPhim hỗ trợ sắp xếp theo năm trên toàn bộ danh mục. Các cách sắp xếp cục bộ áp dụng trong trang đang xem. Hot TMDB theo số lượt đánh giá khi có, Hot trên TV theo lượt mở tập trong 7 ngày.
- Trong **Tìm phim**, chọn **Tìm** để tra một nguồn hoặc **Cả 4 nguồn** để xem trang đầu mỗi nguồn. Mỗi bản có nhãn nguồn riêng. **Tìm bản khác** tra lại tên phim trên cả bốn nguồn.

## Điều khiển

- Dùng phím mũi tên chọn mục, bấm OK để mở. Phím lên từ hàng phim đầu tiên đưa bạn đến các danh mục và tìm kiếm.
- Chọn máy chủ và mức chất lượng ở phía trên danh sách tập. Mặc định ưu tiên 720p. Chọn 480p khi TV yếu hoặc mạng chậm. Nếu nguồn chỉ có một độ phân giải, ứng dụng dùng bản có sẵn và không chuyển mã.
- Khi xem, OK phát hoặc tạm dừng. Trái và phải tua 10 giây. Back quay lại danh sách tập.
- **Xem tiếp** lưu tối đa 24 phim trên thiết bị. Dữ liệu độc lập với trình duyệt, mất khi xóa dữ liệu ứng dụng.
- HLS và MP4 dùng trình phát Android. Với bản nhúng, ứng dụng dùng Android System WebView của TV. Khả năng phát, tua và chất lượng phụ thuộc trình phát của nguồn. App có thể nhớ tập nhưng không nhớ được thời điểm xem trong bản nhúng.
- Nếu nguồn báo 403, yêu cầu xác minh hoặc màn hình đen, chọn **Tìm bản khác** hoặc nhấn Back. Dùng nút **Web** khi muốn mở bằng trình duyệt ngoài.

## Biên dịch

Dùng JDK 17 hoặc 21, Android SDK 36, Android Build Tools 35.0.0. Từ thư mục `android` chạy `gradlew.bat assembleDebug` trên Windows hoặc `./gradlew assembleDebug` trên Linux. APK thử nghiệm nằm trong `build/outputs/apk/debug/`.

Dùng `./gradlew lintRelease assembleRelease` để kiểm tra và tạo APK chưa ký. Bản phát hành cần được ký riêng bằng `apksigner`. Không đưa khóa ký hay mật khẩu vào repo.
