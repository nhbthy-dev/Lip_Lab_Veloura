# Son của tui (My Lip Lab) – Veloura

Tính năng đặc trưng số 3 của website **Veloura** (Wix Studio + Velo): khách **tự phối màu son**, xem mô phỏng ngay, đặt tên, khắc chữ lên vỏ, lưu thiết kế và **thêm vào giỏ hàng chung** của web để thanh toán cùng các sản phẩm khác. Kèm một **trang quản trị riêng** cho tính năng.

> Tên cũ trong code và giao diện vẫn là "My Lip Lab". Tên mới của tính năng là "Son của tui".

- Website: https://velourabeautyshop1.wixstudio.com/veloura
- Trang quản trị riêng: `/lip-lab-admin`
- Repo trang quản trị tổng của web (đơn hàng, kho, doanh thu): `nhbthy-dev/admin_veloura`

## Cấu trúc repo

```
src/
├── pages/
│   ├── son-cua-tui.js          Code trang Son của tui (iframe #lipFrame)
│   └── lip-lab-admin.js        Code trang Lip Lab Admin (iframe #lipAdminFrame)
├── backend/
│   ├── lipLab.web.js           Đơn son của khách (đọc đơn Wix), yêu cầu đặt son cũ
│   ├── shop.web.js             Thêm son tự phối vào giỏ hàng Wix + thông báo của khách
│   ├── lipThumbnail.js         Vẽ ảnh PNG thỏi son theo màu, tải lên Media Manager
│   ├── lipLabAdmin.web.js      Dữ liệu cho trang quản trị riêng
│   └── adminAuth.js            assertAdmin() – bản sao, dùng chung với admin_veloura
├── public/
│   └── lipMix.js               Công thức trộn màu dùng chung frontend + backend
└── embeds/
    ├── son-cua-tui-ui.html     Giao diện khách (dán vào phần tử Embed HTML)
    └── lip-lab-admin-ui.html   Giao diện quản trị (dán vào phần tử Embed HTML)
docs/
├── LUONG-HOAT-DONG.md          Luồng hoạt động chi tiết
└── TIEN-DO.md                  Tiến độ thực hiện, việc còn lại
```

## Cài đặt trên Wix

| Thành phần | Nơi đặt |
|---|---|
| `src/pages/son-cua-tui.js` | Khung code của trang Son của tui |
| `src/pages/lip-lab-admin.js` | Khung code của trang Lip Lab Admin |
| `src/backend/*`, `src/public/*` | Mục Backend / Public trong bảng Code |
| `src/embeds/*.html` | Phần tử **Embed HTML** (ID `lipFrame` / `lipAdminFrame`) → Edit Code |
| Gói npm | `pngjs` (cho `lipThumbnail.js`) |

### Collection CMS

| Collection | Vai trò | Quyền |
|---|---|---|
| `LipPalette` | Bảng màu: `title`, `hex`, `type` (`base`/`mix`), `active`, `sortOrder` | Ai cũng đọc |
| `LipFinishes` | Chất son: `key` (matte/satin/gloss), `title`, `description`, `extraPrice` | Ai cũng đọc |
| `LipDesigns` | Thiết kế của khách: `title`, `baseColor`, `mixRecipe`, `intensity`, `finish`, `resultHex`, `engravingEnabled`, `engravingText` | Site member author |
| `LipOrderRequests` | Yêu cầu đặt son kiểu cũ (trước khi dùng giỏ hàng) | Chỉ backend |

### Sản phẩm Wix Stores

"Son My Lip Lab – màu tự phối": product `884b99b2-90a9-45c9-9fb0-a1c00084e758`, variant `de7f2df4-73ff-45e2-b596-23fb66c0fbe1`, giá 299.000đ, có ô chữ tự do **"Thông tin son tự phối"**.
