# NFilm

NFilm là web xem phim tiếng Việt viết bằng HTML, CSS và JavaScript. Web hỗ trợ lọc phim chiếu rạp, tìm theo tên hoặc mã IMDb và đổi nguồn phát. Tủ phim và lịch sử được lưu trong trình duyệt theo từng địa chỉ web.

## NFilm TV cho Android

[Tải APK từ GitHub Releases](https://github.com/NFuoq/NFilm/releases/latest) · [Mã nguồn và hướng dẫn](android/README.md)

Bản TV dùng remote, hỗ trợ KKPhim, VSMov, VodPhim và Nguồn C. Bộ lọc nâng cao trên KKPhim cho phép kết hợp nhiều tiêu chí. Luồng trực tiếp phát qua Media3, trình phát nhúng chỉ mở khi cần. Lịch sử xem lưu riêng trên thiết bị.

## Chạy trên máy

Dùng Node.js 22 trở lên. Trên Windows, mở `Mo-MePhim.cmd`. Trên các hệ điều hành khác, chạy `node server.cjs` rồi truy cập [NFilm trên máy](http://127.0.0.1:8177/).

## GitHub Pages

Trong **Settings → Pages**, chọn **GitHub Actions**. Mỗi lần đẩy lên nhánh `main`, [workflow Pages](.github/workflows/pages.yml) kiểm tra cú pháp và triển khai các tệp tĩnh. Có thể chạy lại trong mục **Actions**.

Trang công khai gọi trực tiếp các API. Máy chủ Node cục bộ hỗ trợ chuyển tiếp yêu cầu tới Nguồn C và VodPhim, đồng thời kiểm tra một số liên kết StreamC trước khi phát. GitHub Pages không chạy máy chủ này. Khả năng phát tùy thuộc chính sách của từng nguồn.

## Kiểm thử

Dùng Chrome và Node.js. Chạy `npm install --no-save --package-lock=false playwright-core` rồi `node check.cjs`. Bộ kiểm thử dùng cả API trực tuyến và dữ liệu mẫu.

Thư viện hls.js đi kèm [giấy phép](hls.LICENSE.txt).
