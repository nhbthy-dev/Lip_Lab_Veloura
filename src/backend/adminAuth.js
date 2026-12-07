// ============================================================
// backend/adminAuth.js — KIỂM TRA QUYỀN ADMIN (lớp bảo vệ ở backend)
// Chỉ đúng 1 tài khoản admin được gọi các hàm quản trị.
// ============================================================
import { currentMember } from 'wix-members-backend';

export const ADMIN_EMAIL = 'adminveloura4@gmail.com';

export async function assertAdmin() {
  const member = await currentMember.getMember({ fieldsets: ['FULL'] });
  const email = member && member.loginEmail ? member.loginEmail.toLowerCase() : '';
  if (!member || email !== ADMIN_EMAIL || member.status !== 'APPROVED') {
    throw new Error('FORBIDDEN');
  }
  return member;
}
