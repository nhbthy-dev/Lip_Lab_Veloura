# Luồng hoạt động – Son của tui & Lip Lab Admin

## 1. Kiến trúc tổng thể

```mermaid
flowchart LR
  subgraph Browser["Trình duyệt"]
    UI["Embed HTML<br/>son-cua-tui-ui.html<br/>(#lipFrame)"]
    PC["Code trang<br/>pages/son-cua-tui.js"]
  end
  subgraph Backend["Backend Velo"]
    SHOP["shop.web.js<br/>addLipToCart"]
    THUMB["lipThumbnail.js"]
    LAB["lipLab.web.js<br/>getMyLipOrders"]
    MIX["public/lipMix.js<br/>buildRecipe"]
  end
  subgraph Wix["Dịch vụ Wix"]
    CMS["CMS: LipPalette, LipFinishes,<br/>LipDesigns"]
    CART["eCom: Cart → Checkout"]
    ORD["eCom: Orders"]
    MEDIA["Media Manager"]
    MEM["Members (đăng nhập)"]
  end
  UI -- "postMessage" --> PC
  PC --> MEM
  PC -- "đọc/ghi LipDesigns" --> CMS
  PC --> SHOP & LAB
  SHOP --> MIX & THUMB
  THUMB --> MEDIA
  SHOP --> CART
  CART --> ORD
  LAB --> ORD
  PC -- "postMessage" --> UI
```

- Giao diện chạy trong **Embed HTML** (iframe), không gọi Wix trực tiếp.
- Iframe và code trang nói chuyện bằng `postMessage`, nội dung là chuỗi JSON `{ type, ... }`.
- Code trang làm "người trung gian": đọc đăng nhập, đọc/ghi CMS, gọi backend, rồi gửi kết quả về iframe.

## 2. Tin nhắn giữa iframe và code trang

| Hướng | `type` | Ý nghĩa |
|---|---|---|
| iframe → trang | `ready` | Iframe đã tải xong, xin dữ liệu |
| iframe → trang | `login` | Mở hộp đăng nhập **của website** (`authentication.promptLogin`) |
| iframe → trang | `saveDesign` | Lưu / cập nhật thiết kế |
| iframe → trang | `addToCart` | Thêm son vào giỏ (`design` mới hoặc `designId` đã lưu) |
| iframe → trang | `goCart` | Chuyển tới trang giỏ hàng |
| iframe → trang | `deleteDesign` | Xoá thiết kế |
| trang → iframe | `init` | Bảng màu, chất son, giá gốc, trạng thái đăng nhập, tên khách |
| trang → iframe | `designs` | Danh sách "Son của tôi" |
| trang → iframe | `orders` | Danh sách "Đơn đặt son" |
| trang → iframe | `result` | Kết quả một thao tác `{ action, ok, message, data }` |

## 3. Luồng khách hàng

### 3.1 Mở trang
1. Iframe gửi `ready`. Code trang chạy `loadCatalog()` (LipPalette đang bật + LipFinishes) rồi gửi `init`.
2. Đã đăng nhập thì gửi luôn `designs` và `orders`.
3. Khách đăng nhập/đăng xuất bằng nút ở header của web thì `authentication.onLogin/onLogout` gọi lại `pushAll()`, nên trang tự cập nhật mà khách không phải đăng nhập lần nữa.

### 3.2 Phối màu (chạy ngay trong iframe)
1. Chọn **1 màu nền** (`type = base`).
2. Phối thêm các **tông màu** (`type = mix`), mỗi màu 0/10/20/30%, **tổng tối đa 50%**. Vượt quá thì báo lỗi, không nhận.
3. Chọn **độ đậm nhạt**: Nhạt / Vừa / Đậm.
4. Chọn **chất son**: Matte / Satin / Gloss (có thể cộng thêm giá).
5. (Tuỳ chọn) **Khắc tên** lên vỏ, tối đa 20 ký tự, một dòng, miễn phí.
6. Mô phỏng thỏi son, vệt son trên da, mã HEX, công thức và giá cập nhật ngay.

**Công thức trộn màu** (`lipMix.js`, iframe dùng bản giống hệt):

```
màu = màuNền × (100 − tổng%)/100 + Σ (màuPhối × %phối/100)   (tính riêng R, G, B)
Nhạt: màu × 0.75 + 255 × 0.25      Vừa: giữ nguyên      Đậm: màu × 0.8
giá = 299.000đ + extraPrice của chất son
```

### 3.3 Lưu thiết kế
1. Chưa đăng nhập: iframe ghi nhớ thao tác (`pending`) và mở hộp đăng nhập. Đăng nhập xong thì tự làm tiếp.
2. Code trang (`storeDesign`) kiểm tra tên son, nội dung khắc, tối đa **20 thiết kế/tài khoản**, rồi **tính lại công thức** bằng `buildRecipe()`. Không tin dữ liệu iframe gửi lên.
3. Ghi vào `LipDesigns`. Quyền *Site member author* bảo đảm mỗi khách chỉ thấy và sửa thiết kế của mình.

### 3.4 Thêm vào giỏ hàng chung

```mermaid
sequenceDiagram
  participant K as Khách (iframe)
  participant P as Code trang
  participant S as shop.web.js
  participant T as lipThumbnail.js
  participant C as Wix Cart
  K->>P: addToCart {design} hoặc {designId}
  P->>P: chưa có designId → storeDesign()
  P->>S: addLipToCart(designId, 1)
  S->>S: kiểm tra thiết kế thuộc khách (_owner)
  S->>S: buildRecipe() + kiểm tra khắc tên
  S->>T: createLipThumbnail(hex)
  T-->>S: URL ảnh PNG
  S->>C: addToCurrentCart (variantId + customTextFields + ảnh)
  S-->>P: ok + thông báo
  P->>P: refreshCart() (số trên icon giỏ)
  P-->>K: result → nút "Xem giỏ hàng"
```

Dòng son trong giỏ mang ô chữ **"Thông tin son tự phối"** theo dạng:

```
<tên son> | <#HEX> | Khắc tên: <chữ> (hoặc "Không khắc tên") | <công thức> | LD:<mã thiết kế>
```

Sau đó khách thanh toán bằng **checkout gốc của Wix**, chung một đơn với các sản phẩm khác (COD).

### 3.5 Xem đơn đặt son
`getMyLipOrders()` (elevate `orders.searchOrders`) lấy các đơn Wix của **đúng thành viên đang đăng nhập**, chỉ giữ dòng hàng có `catalogItemId` là sản phẩm son tự phối. Sau đó tách ô chữ để lấy tên, HEX, công thức, nội dung khắc. Trạng thái hiển thị:

| Đơn Wix | Hiển thị |
|---|---|
| `PENDING` | Chờ xác nhận |
| `APPROVED` | Đã xác nhận |
| `fulfillmentStatus = FULFILLED` | Đã hoàn tất xử lý |
| `CANCELED` | Hủy |

## 4. Luồng quản trị

### 4.1 Trang Lip Lab Admin (`/lip-lab-admin`)

```mermaid
flowchart LR
  AUI["lip-lab-admin-ui.html<br/>(#lipAdminFrame)"] -- "ready / refresh / update" --> APC["pages/lip-lab-admin.js"]
  APC --> AW["lipLabAdmin.web.js<br/>SiteMember + assertAdmin()"]
  AW --> R1["LipOrderRequests"] & R2["LipDesigns + LipPalette"]
  APC -- "data / denied / result" --> AUI
```

- Mọi hàm backend gọi `assertAdmin()` ở dòng đầu. Chỉ `adminveloura4@gmail.com` (trạng thái APPROVED) chạy được, người khác nhận thông báo "Trang này chỉ dành cho quản trị viên".
- **Tab Yêu cầu đặt son**: KPI (mới / đang xử lý / đã giao / huỷ / doanh thu đơn đã giao), lọc theo trạng thái, tìm theo mã đơn, tên, SĐT; đổi trạng thái và ghi chú gửi khách.
- **Tab Thiết kế khách lưu**: mọi thiết kế, top 3 màu nền được chọn nhiều nhất.

> Lưu ý: hai tab này đọc collection `LipOrderRequests` (luồng đặt son cũ). Đơn son đặt qua giỏ hàng **không** nằm ở đây. Xem mục 4.2 và `TIEN-DO.md`.

### 4.2 Đơn son trong trang quản trị tổng (`/admin`, repo admin_veloura)
- `orderMetaService.js` đánh dấu từng dòng hàng `isLipLab` (theo product ID son tự phối) và lưu vào **OrderMeta**: `hasLipLab`, `lipLabTotal` (doanh thu son tự phối của đơn).
- Tab Đơn hàng gắn nhãn **"Có son tự phối"**. Tab Tổng quan gộp doanh thu son vào danh mục **"My Lip Lab"**.
- Duyệt, giao, huỷ đơn có son tự phối đều làm tại `/admin` như mọi đơn khác.

## 5. Bảo mật

| Chỗ | Cách làm |
|---|---|
| Thiết kế | Collection quyền *Site member author*; backend kiểm tra `design._owner === member._id` trước khi bỏ vào giỏ |
| Công thức & giá | Luôn tính lại ở backend bằng `buildRecipe()`; iframe chỉ để hiển thị |
| Đơn của khách | Lọc theo `buyerInfo.memberId` và kiểm tra lại từng đơn |
| Trang quản trị | `assertAdmin()` theo email + trạng thái tài khoản |
| Hiển thị | Iframe thoát ký tự HTML (`esc()`) với mọi dữ liệu người dùng nhập |
