// ============================================================
// backend/lipThumbnail.js — TẠO ẢNH THỎI SON THEO MÀU ĐÃ PHỐI
// Vẽ ảnh PNG 400x400 (nền kem, đầu son đúng mã HEX, ống vàng, vỏ nâu),
// tải lên Media Manager (thư mục /MyLipLabThumbnails) và trả về URL
// để làm ảnh của dòng son trong giỏ hàng. Cần gói npm: pngjs
// ============================================================
import { PNG } from 'pngjs';
import { mediaManager } from 'wix-media-backend';

// Chuyen ma HEX thanh RGB
function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

// Tao anh PNG theo mau son
export async function createLipThumbnail(hex) {

  const color = /^#[0-9A-Fa-f]{6}$/.test(hex)
    ? hex.toUpperCase()
    : '#C98B7A';

  const size = 400;

  const png = new PNG({
    width: size,
    height: size
  });

  function pixel(x, y, rgb) {
    const i = (y * size + x) * 4;

    png.data[i] = rgb[0];
    png.data[i + 1] = rgb[1];
    png.data[i + 2] = rgb[2];
    png.data[i + 3] = 255;
  }

  function rect(x, y, w, h, rgb) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        pixel(xx, yy, rgb);
      }
    }
  }

  // 1. Nen mau kem
  rect(0, 0, 400, 400, [244, 244, 240]);

  // 2. Bong ben duoi thoi son
  for (let y = 355; y < 379; y++) {
    for (let x = 105; x < 295; x++) {
      const dx = (x - 200) / 95;
      const dy = (y - 367) / 12;

      if (dx * dx + dy * dy <= 1) {
        pixel(x, y, [220, 220, 215]);
      }
    }
  }

  // 3. Dau son thay doi theo ma HEX
  const lipstick = hexToRgb(color);

  for (let x = 151; x < 249; x++) {
    const top = Math.round(
      95 - (x - 151) * 0.65
    );

    for (let y = top; y < 205; y++) {
      pixel(x, y, lipstick);
    }
  }

  // 4. Ong kim loai vang anh kim
  const leftGold = [169, 130, 76];
  const midGold = [230, 204, 150];

  for (let x = 140; x < 260; x++) {

    const t = 1 - Math.abs(x - 200) / 60;

    const gold = leftGold.map(
      (v, i) => Math.round(
        v + (midGold[i] - v) * t
      )
    );

    for (let y = 200; y < 272; y++) {
      pixel(x, y, gold);
    }
  }

  // 5. Vo son mau nau den
  for (let x = 129; x < 271; x++) {

    const shine = Math.round(
      9 * (1 - Math.abs(x - 200) / 71)
    );

    for (let y = 266; y < 360; y++) {
      pixel(x, y, [
        43 + shine,
        29 + shine,
        32 + shine
      ]);
    }
  }

  // 6. Xuat thanh file PNG
  const buffer = PNG.sync.write(png);

  const fileName =
    `lip-${color.slice(1)}-${Date.now()}.png`;

  // 7. Upload vao Wix Media Manager
  const uploaded = await mediaManager.upload(
    '/MyLipLabThumbnails',
    buffer,
    fileName,
    {
      mediaOptions: {
        mimeType: 'image/png',
        mediaType: 'image'
      },
      metadataOptions: {
        isPrivate: false,
        isVisitorUpload: false
      }
    }
  );

  return uploaded.fileUrl;
}
