// ============================================================
// backend/lipLabAdmin.web.js — BACKEND TRANG QUẢN TRỊ MY LIP LAB
// Mọi hàm mở cho thành viên đã đăng nhập (Permissions.SiteMember),
// nhưng dòng đầu mỗi hàm gọi assertAdmin(): chỉ đúng tài khoản admin
// (adminveloura4@gmail.com) mới chạy tiếp, còn lại bị từ chối.
// ============================================================
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { loadCatalog, buildRecipe } from 'public/lipMix.js';
import { assertAdmin } from 'backend/adminAuth';            // MỚI

const ORDERS = 'LipOrderRequests';
const DESIGNS = 'LipDesigns';
const AUTH = { suppressAuth: true };
const STATUSES = ['Mới', 'Đã xác nhận', 'Đang pha', 'Đã giao', 'Hủy'];

// ---------- 1. Lấy toàn bộ đơn + thiết kế ----------
export const adminGetLipData = webMethod(Permissions.SiteMember, async () => {   // ĐỔI
  await assertAdmin();                                                            // MỚI

  const [ordersRes, designsRes, catalog] = await Promise.all([
    wixData.query(ORDERS).descending('_createdDate').limit(1000).find(AUTH),
    wixData.query(DESIGNS).descending('_createdDate').limit(1000).find(AUTH),
    loadCatalog()
  ]);

  const orders = ordersRes.items.map((o) => ({
    id: o._id,
    orderCode: o.orderCode || '',
    title: o.title || '',
    resultHex: o.resultHex || '#CCCCCC',
    recipeText: o.recipeText || '',
    quantity: o.quantity || 1,
    unitPrice: o.unitPrice || 0,
    customerName: o.customerName || '',
    phone: o.phone || '',
    address: o.address || '',
    note: o.note || '',
    status: o.status || 'Mới',
    adminNote: o.adminNote || '',
    createdAt: o._createdDate
  }));

  const designs = designsRes.items.map((d) => {
    let mixes = [];
    try { mixes = JSON.parse(d.mixRecipe || '[]'); } catch (e) { mixes = []; }
    const recipe = buildRecipe(catalog.palette, catalog.finishes, {
      baseId: d.baseColor, mixes, intensity: d.intensity, finish: d.finish
    });
    const base = catalog.palette.find((p) => p._id === d.baseColor);
    return {
      id: d._id,
      title: d.title || '',
      resultHex: d.resultHex || '#CCCCCC',
      recipeText: recipe.text || 'Công thức có màu đã bị ẩn',
      baseTitle: base ? base.title : '(màu đã ẩn)',
      finishTitle: recipe.finishTitle || '',
      createdAt: d._createdDate
    };
  });

  return { orders, designs };
});

// ---------- 2. Cập nhật trạng thái + ghi chú gửi khách ----------
export const adminUpdateLipOrder = webMethod(Permissions.SiteMember, async (orderId, status, adminNote) => {   // ĐỔI
  await assertAdmin();                                                                                          // MỚI

  if (!STATUSES.includes(status)) return { ok: false, message: 'Trạng thái không hợp lệ.' };
  const order = await wixData.get(ORDERS, String(orderId), AUTH);
  if (!order) return { ok: false, message: 'Không tìm thấy đơn.' };
  order.status = status;
  order.adminNote = String(adminNote || '').trim().slice(0, 200);
  await wixData.update(ORDERS, order, AUTH);
  return { ok: true, orderCode: order.orderCode };
});
