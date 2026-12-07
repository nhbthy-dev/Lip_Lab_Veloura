# Tiến độ thực hiện – Son của tui & Lip Lab Admin

Cập nhật: 07/12/2026

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| GĐ0 | Đọc cấu trúc site, lên mục tiêu và phạm vi, demo giao diện | ✅ Hoàn thành |
| GĐ1 | CMS: `LipPalette` (16 màu), `LipFinishes` (3 chất son), `LipDesigns`, `LipOrderRequests` | ✅ Hoàn thành |
| GĐ2 | `public/lipMix.js`: đọc bảng màu, kiểm tra công thức, trộn màu, tính giá | ✅ Hoàn thành |
| GĐ3 | Giao diện khách (Embed HTML) + code trang, giao tiếp postMessage | ✅ Đã chạy trên site |
| GĐ4 | Dùng chung đăng nhập của website, tự làm tiếp thao tác sau khi đăng nhập | ✅ Đã chạy trên site |
| GĐ5 | Lưu / mở lại / xoá thiết kế ("Son của tôi"), tối đa 20 thiết kế | ✅ Đã chạy trên site (10 thiết kế trong CMS) |
| GĐ6 | Trang Lip Lab Admin: KPI, lọc, tìm, cập nhật trạng thái, thiết kế khách lưu; phân quyền `assertAdmin()` | ✅ Đã chạy trên site |
| GĐ7 | Đặt son qua **giỏ hàng chung** + checkout gốc của Wix (thay cho form đặt son và checkout riêng) | ✅ Đã chạy trên site |
| GĐ8 | Khắc tên lên vỏ son (tối đa 20 ký tự, miễn phí), hiển thị trên mô phỏng, giỏ hàng, đơn | ✅ Đã chạy trên site |
| GĐ9 | Ảnh thỏi son đúng màu trong giỏ hàng (`lipThumbnail.js`, gói `pngjs`) | ✅ Đã chạy trên site |
| GĐ10 | Tab "Đơn đặt son" đọc đơn Wix của khách, hiện tiến trình 3 bước | ✅ Đã chạy trên site |
| GĐ11 | Nối với trang quản trị tổng: OrderMeta `hasLipLab` / `lipLabTotal`, danh mục doanh thu "My Lip Lab" | ✅ Hoàn thành (repo admin_veloura) |
| GĐ12 | Trang Lip Lab Admin đọc **đơn son qua giỏ hàng** và tính **doanh thu son riêng** | ⏳ Chưa làm |

## Đã xác minh

- Công thức màu ở iframe và backend cho cùng mã HEX (backend luôn tính lại).
- Khách chỉ thấy, sửa và bỏ vào giỏ thiết kế của chính mình.
- Son tự phối nằm chung giỏ với sản phẩm khác, thanh toán một lần bằng checkout của Wix.
- Tài khoản không phải admin mở `/lip-lab-admin` bị từ chối.

## Việc còn lại

- [ ] **GĐ12 – Admin Lip Lab theo đơn Wix.** Hiện `lipLabAdmin.web.js` vẫn đọc `LipOrderRequests` (luồng cũ, 3 bản ghi), nên KPI "Doanh thu" ở trang này không tính các đơn đặt qua giỏ hàng. Hướng làm: đọc `OrderMeta` (`hasLipLab`, `lipLabTotal`) hoặc `orders.searchOrders` rồi lọc dòng hàng son tự phối, giống `getMyLipOrders`; trạng thái lấy từ đơn Wix; bỏ phần sửa trạng thái (đã làm ở `/admin`).
- [ ] Hiện nội dung khắc ở trang quản trị (thẻ thiết kế, đơn).
- [ ] Dọn code luồng cũ không còn dùng: `submitLipOrder` / `cancelMyLipOrder` (backend), `submitOrder` / `cancelOrder` (code trang), hộp thoại "Gửi yêu cầu đặt son" trong iframe (không còn nút nào mở).
- [ ] Bổ sung màu chip cho trạng thái mới ("Chờ xác nhận", "Đã hoàn tất xử lý") trong iframe khách.
- [ ] Đổi chữ "My Lip Lab" trên giao diện thành "Son của tui" nếu muốn thống nhất tên.
- [ ] `lipThumbnail.js` tạo file mới mỗi lần thêm vào giỏ. Có thể dùng lại ảnh theo mã HEX để Media Manager không đầy file trùng.

## Vấn đề đã gặp & cách xử lý

| Vấn đề | Nguyên nhân | Xử lý |
|---|---|---|
| `$w(...).onMessage is not a function` | Đặt ID lên Section thay vì phần tử Embed | Đặt ID `lipFrame` cho đúng phần tử Embed HTML |
| Giao diện không khớp web, phải đăng nhập riêng | Bản đầu tự làm form đăng nhập | Dùng `promptLogin` + `onLogin/onLogout` của website, đổi bộ màu xanh rêu |
| Khung iframe cuộn bên trong | Embed HTML cao cố định | Đặt chiều cao cố định hợp lý, chia trang danh sách |
| `ITEM_NOT_FOUND_IN_CATALOG` khi thêm vào giỏ | Thiếu `variantId` (Catalog V3) và sản phẩm mới chưa kịp đồng bộ | Thêm `variantId`, thử lại sau khi đồng bộ |
| Đơn không vào checkout riêng | Gói Pro dùng checkout gốc của Wix | Bỏ checkout riêng, dùng giỏ hàng chung + OrderMeta |
| Không xem được trang admin ngoài chế độ chỉnh sửa | Quyền web method `Admin` | Đổi sang `SiteMember` + `assertAdmin()` theo email |
