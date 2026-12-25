# NFilm TV

Ứng dụng Android 6.0 trở lên, dành cho màn hình ngang và remote. APK dùng chung cho chip ARM, ARM64 và x86, không cần chạy máy chủ trên máy tính.

## Cài trên Android TV

1. Tải [APK bản 1.0.0](https://github.com/NFuoq/NFilm/releases/download/tv-v1.0.0/NFilm-TV-1.0.0.apk) từ repo NFuoq/NFilm và chép vào USB.
2. Trên TV, dùng trình quản lý tệp mở APK. Nếu được hỏi, cho phép ứng dụng quản lý tệp này cài ứng dụng từ nguồn ngoài. Tắt lại quyền sau khi cài. Giữ nguyên Play Protect.
3. Mở **NFilm** trong danh sách ứng dụng. Có thể cần kết nối lại USB sau khi TV nhận thiết bị.

## Điều khiển

- Dùng phím mũi tên chọn mục, bấm OK để mở. Phím lên từ hàng phim đầu tiên đưa bạn đến các danh mục và tìm kiếm.
- Chọn máy chủ và mức chất lượng ở phía trên danh sách tập. Mặc định ưu tiên 720p. Chọn 480p khi TV yếu hoặc mạng chậm. Nếu nguồn chỉ có một độ phân giải, ứng dụng dùng bản có sẵn và không chuyển mã.
- Khi xem, OK phát hoặc tạm dừng. Trái và phải tua 10 giây. Back quay lại danh sách tập.
- **Xem tiếp** lưu tối đa 24 phim trên thiết bị. Dữ liệu độc lập với trình duyệt, mất khi xóa dữ liệu ứng dụng.
- Bản TV phát trực tiếp từ KKPhim. Nút **Mở trên web** dành cho phim chưa có luồng trực tiếp hoặc khi cần đổi nguồn. Trang web có thêm các bộ lọc và nguồn phụ.

## Biên dịch

Dùng JDK 17 hoặc 21, Android SDK 36, Android Build Tools 35.0.0. Từ thư mục `android` chạy `gradlew.bat assembleDebug` trên Windows hoặc `./gradlew assembleDebug` trên Linux. APK thử nghiệm nằm trong `build/outputs/apk/debug/`.

Dùng `./gradlew lintRelease assembleRelease` để kiểm tra và tạo APK chưa ký. Bản phát hành cần được ký riêng bằng `apksigner`. Không đưa khóa ký hay mật khẩu vào repo.
