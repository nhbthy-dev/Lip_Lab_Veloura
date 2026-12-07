
// ============================================================
// backend/shop.web.js
// MY LIP LAB - TICH HOP TINH NANG KHAC TEN SON
// ============================================================
import { createLipThumbnail } from 'backend/lipThumbnail';
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { currentMember } from 'wix-members-backend';
import { currentCart } from 'wix-ecom-backend';
import { loadCatalog, buildRecipe } from 'public/lipMix.js';
const ENABLE_DYNAMIC_CART_IMAGE = true;
const STORES_APP_ID = '215238eb-22a5-4c36-9e7b-e7c08025e04e';
const LIP_PRODUCT_ID = '884b99b2-90a9-45c9-9fb0-a1c00084e758';
const LIP_VARIANT_ID = 'de7f2df4-73ff-45e2-b596-23fb66c0fbe1';

const LIP_TEXT_KEY = 'Thông tin son tự phối';

const MAX_ENGRAVING_LENGTH = 20;
const AUTH = { suppressAuth: true };

// ---------- KIEM TRA DANG NHAP ----------

async function requireMember() {
  const member = await currentMember.getMember();

  if (!member) {
    throw new Error('NOT_LOGGED_IN');
  }

  return member;
}

// ---------- 1. THEM SON TU PHOI VAO GIO HANG ----------

export const addLipToCart = webMethod(
  Permissions.SiteMember,
  async (designId, quantity) => {

    const member = await requireMember();

    const design = await wixData.get(
      'LipDesigns',
      String(designId),
      AUTH
    );

    if (!design || design._owner !== member._id) {
      return {
        ok: false,
        message: 'Không tìm thấy thiết kế.'
      };
    }

    // Lay bang mau va chat son
    const { palette, finishes } = await loadCatalog();

    let mixes = [];

    try {
      mixes = JSON.parse(design.mixRecipe || '[]');
    } catch (e) {
      mixes = [];
    }

    const recipe = buildRecipe(
      palette,
      finishes,
      {
        baseId: design.baseColor,
        mixes,
        intensity: design.intensity,
        finish: design.finish
      }
    );

    if (recipe.error) {
      return {
        ok: false,
        message: recipe.error
      };
    }

    // ==========================================
    // TINH NANG MOI: XU LY NOI DUNG KHAC TEN
    // ==========================================

    const engravingEnabled =
      design.engravingEnabled === true;

    const engravingText = engravingEnabled
      ? String(design.engravingText || '').trim()
      : '';

    if (engravingEnabled && !engravingText) {
      return {
        ok: false,
        message: 'Vui lòng nhập nội dung muốn khắc.'
      };
    }

    if (engravingText.length > MAX_ENGRAVING_LENGTH) {
      return {
        ok: false,
        message: 'Nội dung khắc tối đa 20 ký tự.'
      };
    }

    if (/[\r\n\t]/.test(engravingText)) {
      return {
        ok: false,
        message: 'Nội dung khắc phải nằm trên một dòng.'
      };
    }

    // Tao thong tin khac hien thi trong gio hang

    const engravingInfo = engravingEnabled
      ? `Khắc tên: ${engravingText}`
      : 'Không khắc tên';

    // ==========================================
    // THONG TIN SAN PHAM
    // ==========================================

    const qty = Math.min(
      Math.max(parseInt(quantity, 10) || 1, 1),
      5
    );

    const prefix =
      `${design.title} | ${recipe.hex} | ${engravingInfo}`;

    const suffix = ` | LD:${design._id}`;

    // Uu tien giu noi dung khac va ma thiet ke
    // khi thong tin san pham qua dai

    const maxRecipeLength = Math.max(
      0,
      500 - prefix.length - suffix.length - 3
    );

    const recipeInfo = String(recipe.text || '')
      .slice(0, maxRecipeLength);

    const info =
      `${prefix} | ${recipeInfo}${suffix}`;

    const customTextFields = {};

    customTextFields[LIP_TEXT_KEY] = info;

    // Them san pham vao gio hang Wix

  
// Tao du lieu san pham nhu cu
const lineItem = {
  catalogReference: {
    appId: STORES_APP_ID,
    catalogItemId: LIP_PRODUCT_ID,
    options: {
      variantId: LIP_VARIANT_ID,
      customTextFields
    }
  },
  quantity: qty
};

// Tao thumbnail theo mau son da tinh
if (ENABLE_DYNAMIC_CART_IMAGE) {

  try {
    const thumbnail = await createLipThumbnail(
      recipe.hex
    );

    if (thumbnail) {

      lineItem.catalogOverrideFields = {
        image: thumbnail
      };

      console.log(
        'My Lip Lab thumbnail:',
        thumbnail
      );
    }

  } catch (error) {

    // Neu tao anh that bai, dung anh mac dinh
    console.error(
      'Loi tao thumbnail:',
      error
    );
  }
}

// Them son vao gio hang Wix
const updatedCart =
  await currentCart.addToCurrentCart({
    lineItems: [lineItem]
  });

// Kiem tra hinh anh Wix tra ve
const items =
  updatedCart?.lineItems ||
  updatedCart?.cart?.lineItems ||
  [];

console.log(
  'My Lip Lab cart images:',
  items
    .filter(i =>
      i.catalogReference?.catalogItemId
      === LIP_PRODUCT_ID
    )
    .map(i => i.image)
);


    // Thong bao them thanh cong

    const message = engravingEnabled
      ? `Đã thêm “${design.title}” với nội dung khắc “${engravingText}” vào giỏ hàng.`
      : `Đã thêm “${design.title}” vào giỏ hàng.`;

    return {
      ok: true,
      message
    };
  }
);

// ---------- 2. THONG BAO CUA TOI ----------

export const getMyNotifications = webMethod(
  Permissions.SiteMember,
  async () => {

    const member = await requireMember();

    const res = await wixData.query('Notifications')
      .eq('memberId', member._id)
      .descending('_createdDate')
      .limit(50)
      .find(AUTH);

    return res.items.map((n) => ({
      id: n._id,
      text: n.title,
      orderCode: n.orderCode || '',
      read: !!n.read,
      createdAt: n._createdDate
    }));
  }
);

// ---------- 3. DANH DAU THONG BAO DA DOC ----------

export const markMyNotificationsRead = webMethod(
  Permissions.SiteMember,
  async () => {

    const member = await requireMember();

    const res = await wixData.query('Notifications')
      .eq('memberId', member._id)
      .eq('read', false)
      .limit(100)
      .find(AUTH);

    if (res.items.length) {
      await wixData.bulkUpdate(
        'Notifications',
        res.items.map((n) =>
          Object.assign(n, { read: true })
        ),
        AUTH
      );
    }

    return {
      ok: true,
      count: res.items.length
    };
  }
);
