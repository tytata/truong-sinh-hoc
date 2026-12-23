import { randomInt } from "crypto";
import bcrypt from "bcryptjs";

const USER_UID = "plugin::users-permissions.user";
const RESET_TOKEN_LIFETIME_MS = 15 * 60 * 1000;

export const sendPasswordResetCode = async (user: any) => {
  const code = randomInt(100000, 1000000).toString();
  await strapi.db.query(USER_UID).update({
    where: { id: user.id },
    data: {
      resetPasswordToken: await bcrypt.hash(code, 10),
      passwordResetExpiresAt: new Date(Date.now() + RESET_TOKEN_LIFETIME_MS),
    },
  });

  await strapi.plugin("email").service("email").send({
    to: user.email,
    subject: "Mã đặt lại mật khẩu Trường Sinh Học",
    text: `Mã xác minh đặt lại mật khẩu của bạn là: ${code}\n\nMã chỉ sử dụng một lần và hết hạn sau 15 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.`,
    html: `<p>Mã xác minh đặt lại mật khẩu của bạn là:</p><p><strong>${code}</strong></p><p>Mã chỉ sử dụng một lần và hết hạn sau 15 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>`,
  });
};
