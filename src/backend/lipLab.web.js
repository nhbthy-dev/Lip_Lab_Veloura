
// ============================================================
// backend/lipLab.web.js
// MY LIP LAB - TICH HOP TINH NANG KHAC TEN SON
// ============================================================
import { orders } from 'wix-ecom-backend';
import { elevate } from 'wix-auth';
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { loadCatalog, buildRecipe } from 'public/lipMix.js';

const ORDERS = 'LipOrderRequests';
const AUTH = { suppressAuth: true };

const MAX_OPEN_ORDERS = 5;
const MAX_ENGRAVING_LENGTH = 20;

// ---------- KIEM TRA THANH VIEN ----------

async function requireMember() {
  const member = await currentMember.getMember();

  if (!member) {
    throw new Error('NOT_LOGGED_IN');
  }

  return member;
}

// ---------- XU LY CHUOI ----------

function clean(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

// ---------- TAO MA DON HANG ----------

function makeOrderCode() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');

  return 'LL'
    + pad(d.getDate())
    + pad(d.getHours())
    + pad(d.getMinutes())
    + pad(Math.floor(Math.random() * 100));
}

// ---------- KIEM TRA NOI DUNG KHAC TEN ----------

function validateEngraving(design) {
  const enabled = design.engravingEnabled === true;

  const text = enabled
    ? String(design.engravingText || '').trim()
    : '';

  if (enabled && !text) {
    return {
      ok: false,
      message: 'Vui lòng nhập nội dung muốn khắc.'
    };
  }

  if (text.length > MAX_ENGRAVING_LENGTH) {
    return {
      ok: false,
      message: 'Nội dung khắc tối đa 20 ký tự.'
    };
  }

  if (/[\r\n\t]/.test(text)) {
    return {
      ok: false,
      message: 'Nội dung khắc phải nằm trên một dòng.'
    };
  }

  return {
    ok: true,
    enabled,
    text
  };
}

// ============================================================
// 1. GUI YEU CAU DAT SON
// ============================================================

export const submitLipOrder = webMethod(
  Permissions.SiteMember,
  async (input) => {

    const member = await requireMember();

    input = input || {};

    const design = input.design || {};

    // Tinh lai cong thuc mau o backend
    const { palette, finishes } = await loadCatalog();

    const recipe = buildRecipe(
      palette,
      finishes,
      design
    );

    if (recipe.error) {
      return {
        ok: false,
        message: recipe.error
      };
    }

    // ==========================================
    // TINH NANG MOI: KIEM TRA NOI DUNG KHAC TEN
    // ==========================================

    const engraving = validateEngraving(design);

    if (!engraving.ok) {
      return {
        ok: false,
        message: engraving.message
      };
    }

    // Lay thong tin khach hang

    const title =
      clean(design.title, 40) || 'Son chưa đặt tên';

    const customerName =
      clean(input.customerName, 60);

    const phone = clean(input.phone, 15);

    const address = clean(input.address, 200);

    const note = clean(input.note, 200);

    const quantity = Number(input.quantity);

    // Kiem tra thong tin dat hang

    if (!customerName) {
      return {
        ok: false,
        message: 'Vui lòng nhập họ tên.'
      };
    }

    if (!/^0\d{9}$/.test(phone)) {
      return {
        ok: false,
        message:
          'Số điện thoại gồm 10 chữ số và bắt đầu bằng 0.'
      };
    }

    if (address.length < 8) {
      return {
        ok: false,
        message:
          'Vui lòng nhập địa chỉ nhận hàng đầy đủ.'
      };
    }

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 5
    ) {
      return {
        ok: false,
        message: 'Số lượng từ 1 đến 5.'
      };
    }

    // Kiem tra so don dang cho

    const openCount = await wixData.query(ORDERS)
      .eq('memberId', member._id)
      .eq('status', 'Mới')
      .count(AUTH);

    if (openCount >= MAX_OPEN_ORDERS) {
      return {
        ok: false,
        message:
          'Bạn đang có 5 đơn chờ xác nhận. Vui lòng chờ shop xử lý trước.'
      };
    }

    // ==========================================
    // LUU DON HANG VA THONG TIN KHAC TEN
    // ==========================================

    const item = {
      title,
      resultHex: recipe.hex,
      recipeText: recipe.text,
      finish: design.finish,

      // Du lieu khac ten son
      engravingEnabled: engraving.enabled,
      engravingText: engraving.text,

      // Khac ten mien phi
      quantity,
      unitPrice: recipe.unitPrice,

      customerName,
      phone,
      address,
      note,

      status: 'Mới',
      adminNote: '',
      memberId: member._id,
      orderCode: makeOrderCode()
    };

    await wixData.insert(ORDERS, item, AUTH);

    return {
      ok: true,
      orderCode: item.orderCode
    };
  }
);

// ============================================================
// 2. LAY DANH SACH DON HANG CUA TOI
// ============================================================


// ---------- Lay don son tu Wix Stores ----------

export const getMyLipOrders = webMethod(
  Permissions.SiteMember,
  async () => {
    const member = await requireMember();

    const LIP_PRODUCT_ID =
      '884b99b2-90a9-45c9-9fb0-a1c00084e758';

    const searchOrders = elevate(orders.searchOrders);

    const result = await searchOrders({
      search: {
        filter: {
          'buyerInfo.memberId': {
            $eq: member._id
          }
        },
        cursorPaging: {
          limit: 100
        }
      }
    });

    const myOrders = [];

    for (const order of (result.orders || [])) {

      // Bao mat: chi lay don cua thanh vien hien tai
      if (order.buyerInfo?.memberId !== member._id) {
        continue;
      }

      for (const item of (order.lineItems || [])) {

        const productId =
          item.catalogReference?.catalogItemId;

        if (productId !== LIP_PRODUCT_ID) {
          continue;
        }

        // Lay thong tin son tu phoi
        const customFields =
          item.catalogReference?.options?.customTextFields;

        let info = customFields?.[
          'Thông tin son tự phối'
        ] || '';

        if (!info) {
          const lines = item.descriptionLines || [];

          for (const line of lines) {
            const name =
              line.name?.original ||
              line.name?.translated || '';

            if (name === 'Thông tin son tự phối') {
              info =
                line.plainText?.original ||
                line.plainText?.translated ||
                line.colorInfo?.original ||
                '';
              break;
            }
          }
        }

        info = String(info);

        const parts = info.split(' | ');

        const hexMatch =
          info.match(/#[0-9A-Fa-f]{6}\b/);

        const engravingPart = parts.find(
          p => p.startsWith('Khắc tên: ')
        );

        const engravingText = engravingPart
          ? engravingPart.slice('Khắc tên: '.length)
          : '';

        const recipeText = parts
          .slice(2)
          .filter(p =>
            !p.startsWith('Khắc tên: ') &&
            p !== 'Không khắc tên' &&
            !p.startsWith('LD:')
          )
          .join(' | ');

        // Trang thai lay tu Wix
        let status = 'Đã xác nhận';

        if (order.status === 'CANCELED') {
          status = 'Hủy';
        } else if (order.status === 'PENDING') {
          status = 'Chờ xác nhận';
        } else if (
          order.fulfillmentStatus === 'FULFILLED'
        ) {
          status = 'Đã hoàn tất xử lý';
        }

        myOrders.push({
          id: order._id + '-' + myOrders.length,

          orderCode: String(order.number || ''),

          title: parts[0] ||
            'Son My Lip Lab',

          resultHex: hexMatch
            ? hexMatch[0]
            : '#C98B7A',

          recipeText,

          engravingEnabled: !!engravingText,
          engravingText,

          quantity: Number(item.quantity || 1),

          unitPrice: Number(
            item.price?.amount || 0
          ),

          status,

          adminNote: '',

          createdAt: order._createdDate ||
            order.createdDate,

          source: 'wix'
        });
      }
    }

    return myOrders;
  }
);


// ============================================================
// 3. HUY DON HANG
// ============================================================

export const cancelMyLipOrder = webMethod(
  Permissions.SiteMember,
  async (orderId) => {

    const member = await requireMember();

    const order = await wixData.get(
      ORDERS,
      String(orderId),
      AUTH
    );

    if (!order || order.memberId !== member._id) {
      return {
        ok: false,
        message: 'Không tìm thấy đơn.'
      };
    }

    if (order.status !== 'Mới') {
      return {
        ok: false,
        message:
          'Shop đã xác nhận đơn này nên không thể hủy. Vui lòng liên hệ shop.'
      };
    }

    order.status = 'Hủy';

    await wixData.update(
      ORDERS,
      order,
      AUTH
    );

    return {
      ok: true
    };
  }
);
