import { Context } from "koa";
import bcrypt from "bcryptjs";
import jwt, { JwtPayload } from "jsonwebtoken";
import { timingSafeEqual } from "crypto";
import {
  sendPasswordResetCode,
} from "../../../utils/password-reset";

const USER_UID = "plugin::users-permissions.user";
const AUTHENTICATED_ROLE_UID = "plugin::users-permissions.role";

export default {
  async register(ctx) {
    try {
      const {
        fullName,
        phoneNumber,
        password,
        address,
        provinceCity,
        country,
        email,
        dob,
      } = ctx.request.body;

      if (
        typeof phoneNumber !== "string" ||
        typeof password !== "string" ||
        !phoneNumber ||
        !password
      ) {
        return ctx.badRequest("Số điện thoại và mật khẩu là bắt buộc");
      }
      if (
        email !== undefined &&
        email !== "" &&
        (typeof email !== "string" ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      ) {
        return ctx.badRequest("Email không hợp lệ.");
      }
      const normalizedEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";

      const existingUser = await strapi.db
        .query(USER_UID)
        .findOne({
          where: { phoneNumber },
        });

      if (existingUser) {
        return ctx.badRequest("Số điện thoại đã được sử dụng");
      }
      if (normalizedEmail) {
        const existingEmail = await strapi.db.query(USER_UID).findOne({
          where: { email: { $eqi: normalizedEmail } },
        });
        if (existingEmail) return ctx.badRequest("Email đã được sử dụng.");
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const hashedPhoneNumber = await bcrypt.hash(phoneNumber, 10);
      const authenticatedRole = await strapi.db
        .query(AUTHENTICATED_ROLE_UID)
        .findOne({ where: { type: "authenticated" }, select: ["id"] });
      if (!authenticatedRole) {
        return ctx.internalServerError("Không tìm thấy role authenticated của Strapi.");
      }
      const newUser = await strapi
        .plugin("users-permissions")
        .service("user")
        .add({
          fullName,
          phoneNumber,
          password: hashedPassword,
          password_restore: hashedPhoneNumber,
          address,
          provinceCity,
          country,
          email: normalizedEmail,
          dob,
          username: phoneNumber,
          confirmed: true,
          provider: "local",
          roleName: "user",
          role: authenticatedRole.id,
          mustChangePassword: false,
        });

      return ctx.created({
        message: "Đăng ký thành công",
        user: {
          id: newUser.id,
          fullName: newUser.fullName,
          phoneNumber: newUser.phoneNumber,
          email: newUser.email,
          roleName: newUser.roleName,
          studentLevel: newUser.studentLevel ?? null,
        },
      });
    } catch (error) {
      strapi.log.error("Đăng ký người dùng thất bại.");
      return ctx.internalServerError("Không thể đăng ký người dùng.");
    }
  },

  async bootstrapAdmin(ctx: Context) {
    const expectedServiceToken = process.env.CONVERTER_SERVICE_TOKEN;
    const providedServiceToken = ctx.get("x-converter-service-token");
    if (!expectedServiceToken) {
      ctx.throw(503, "Xác minh dịch vụ chưa được cấu hình.");
    }

    const expected = Buffer.from(expectedServiceToken);
    const provided = Buffer.from(providedServiceToken);
    if (
      expected.length !== provided.length ||
      !timingSafeEqual(expected, provided)
    ) {
      return ctx.unauthorized("Dịch vụ không được phép.");
    }

    const { fullName, phoneNumber, password } = ctx.request.body ?? {};
    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof phoneNumber !== "string" ||
      !/^\d{10,11}$/.test(phoneNumber) ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return ctx.badRequest(
        "Cần họ tên, số điện thoại 10-11 chữ số và mật khẩu tạm ít nhất 8 ký tự.",
      );
    }

    const existingAdmin = await strapi.db
      .query("plugin::users-permissions.user")
      .findOne({ where: { roleName: "admin" } });
    if (existingAdmin) {
      ctx.status = 409;
      ctx.body = { error: { message: "Tài khoản admin đã được khởi tạo." } };
      return;
    }

    const existingUser = await strapi.db
      .query(USER_UID)
      .findOne({ where: { phoneNumber } });
    if (existingUser) {
      ctx.status = 409;
      ctx.body = { error: { message: "Số điện thoại đã được sử dụng." } };
      return;
    }

    try {
      const authenticatedRole = await strapi.db
        .query(AUTHENTICATED_ROLE_UID)
        .findOne({ where: { type: "authenticated" }, select: ["id"] });
      if (!authenticatedRole) {
        return ctx.internalServerError("Không tìm thấy role authenticated của Strapi.");
      }
      const newUser = await strapi
        .plugin("users-permissions")
        .service("user")
        .add({
          fullName: fullName.trim(),
          phoneNumber,
          password: await bcrypt.hash(password, 10),
          password_restore: await bcrypt.hash(phoneNumber, 10),
          email: "",
          username: phoneNumber,
          confirmed: true,
          provider: "local",
          roleName: "admin",
          role: authenticatedRole.id,
          mustChangePassword: true,
        });

      return ctx.created({
        message: "Đã tạo tài khoản admin; cần đổi mật khẩu khi đăng nhập.",
        user: {
          id: newUser.id,
          fullName: newUser.fullName,
          phoneNumber: newUser.phoneNumber,
          roleName: newUser.roleName,
          mustChangePassword: newUser.mustChangePassword,
        },
      });
    } catch (error) {
      strapi.log.error("Khởi tạo tài khoản admin thất bại.");
      return ctx.internalServerError("Không thể khởi tạo tài khoản admin.");
    }
  },

  async login(ctx) {
    try {
      const { phoneNumber, password } = ctx.request.body;

      if (
        typeof phoneNumber !== "string" ||
        typeof password !== "string" ||
        !phoneNumber ||
        !password
      ) {
        return ctx.badRequest("Số điện thoại và mật khẩu là bắt buộc");
      }

      const user = await strapi.db
        .query("plugin::users-permissions.user")
        .findOne({
          where: { phoneNumber },
          populate: { role: { select: ["id", "type"] } },
        });

      if (!user || user.blocked) {
        return ctx.unauthorized("Số điện thoại hoặc mật khẩu không đúng");
      }

      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        return ctx.unauthorized("Số điện thoại hoặc mật khẩu không đúng");
      }
      if (user.role?.type !== "authenticated") {
        const authenticatedRole = await strapi.db
          .query(AUTHENTICATED_ROLE_UID)
          .findOne({ where: { type: "authenticated" }, select: ["id"] });
        if (!authenticatedRole) {
          return ctx.internalServerError("Không tìm thấy role authenticated của Strapi.");
        }
        await strapi.db.query(USER_UID).update({
          where: { id: user.id },
          data: { role: authenticatedRole.id },
        });
      }

      const jwtSecret =
        process.env.JWT_SECRET ||
        strapi.config.get("plugin.users-permissions.jwtSecret");
      if (!jwtSecret) {
        return ctx.internalServerError("Thiếu JWT_SECRET");
      }

      const token = jwt.sign(
        {
          id: user.id,
          phoneNumber: user.phoneNumber,
          tokenVersion: user.tokenVersion ?? 0,
        },
        jwtSecret,
        {
          expiresIn: "7d",
        },
      );

      return ctx.send({
        message: "Đăng nhập thành công",
        jwt: token,
        user: {
          id: user.id,
          fullName: user.fullName,
          phoneNumber: user.phoneNumber,
          email: user.email,
          roleName: user.roleName,
          studentLevel: user.studentLevel ?? null,
          mustChangePassword: Boolean(user.mustChangePassword),
        },
      });
    } catch (error) {
      strapi.log.error("Đăng nhập thất bại.");
      return ctx.internalServerError("Không thể đăng nhập.");
    }
  },

  async requestPasswordReset(ctx: Context) {
    const email = ctx.request.body?.email;
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return ctx.badRequest("Vui lòng nhập email hợp lệ.");
    }

    const users = await strapi.db.query(USER_UID).findMany({
      where: { email: { $eqi: email.trim() } },
      select: ["id", "email", "blocked"],
      limit: 2,
    });
    const user = users.length === 1 ? users[0] : null;
    if (!user || user.blocked || !user.email) {
      return ctx.send({
        ok: true,
        message: "Nếu email thuộc tài khoản, mã xác minh sẽ được gửi.",
      });
    }

    try {
      await sendPasswordResetCode(user);
    } catch {
      strapi.log.error("Không thể gửi email đặt lại mật khẩu.");
      return ctx.serviceUnavailable(
        "Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại sau.",
      );
    }
    return ctx.send({
      ok: true,
      message: "Nếu email thuộc tài khoản, mã xác minh sẽ được gửi.",
    });
  },

  async confirmPasswordReset(ctx: Context) {
    const { email, code, newPassword, confirmPassword } = ctx.request.body ?? {};
    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof code !== "string" ||
      !/^\d{6}$/.test(code) ||
      typeof newPassword !== "string" ||
      newPassword.length < 8 ||
      newPassword !== confirmPassword
    ) {
      return ctx.badRequest(
        "Mã xác minh hợp lệ và mật khẩu mới từ 8 ký tự là bắt buộc; hai mật khẩu phải khớp.",
      );
    }

    const users = await strapi.db.query(USER_UID).findMany({
      where: { email: { $eqi: email.trim() } },
      select: [
        "id",
        "email",
        "password",
        "blocked",
        "resetPasswordToken",
        "passwordResetExpiresAt",
        "tokenVersion",
      ],
      limit: 2,
    });
    const user = users.length === 1 ? users[0] : null;
    if (
      !user ||
      user.blocked ||
      !user.resetPasswordToken ||
      !user.passwordResetExpiresAt ||
      new Date(user.passwordResetExpiresAt).getTime() <= Date.now() ||
      !(await bcrypt.compare(code, user.resetPasswordToken ?? ""))
    ) {
      return ctx.badRequest("Mã xác minh không hợp lệ hoặc đã hết hạn.");
    }
    if (await bcrypt.compare(newPassword, user.password)) {
      return ctx.badRequest("Mật khẩu mới phải khác mật khẩu hiện tại.");
    }

    await strapi.db.query(USER_UID).update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(newPassword, 10),
        resetPasswordToken: null,
        passwordResetExpiresAt: null,
        mustChangePassword: false,
        tokenVersion: (user.tokenVersion ?? 0) + 1,
      },
    });
    return ctx.send({
      message: "Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.",
    });
  },

  async changeInitialPassword(ctx: Context) {
    const authorization = ctx.get("authorization");
    if (!authorization.startsWith("Bearer ")) {
      return ctx.unauthorized("Thiếu token.");
    }

    const jwtSecret =
      process.env.JWT_SECRET ||
      strapi.config.get("plugin.users-permissions.jwtSecret");
    if (!jwtSecret) {
      return ctx.internalServerError("Thiếu JWT_SECRET.");
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(
        authorization.slice("Bearer ".length),
        jwtSecret,
      ) as JwtPayload;
    } catch {
      return ctx.unauthorized("Token không hợp lệ.");
    }

    if (
      typeof decoded.phoneNumber !== "string" ||
      typeof decoded.tokenVersion !== "number"
    ) {
      return ctx.unauthorized("Token không hợp lệ.");
    }

    const { newPassword, confirmPassword } = ctx.request.body ?? {};
    if (
      typeof newPassword !== "string" ||
      newPassword.length < 8 ||
      newPassword !== confirmPassword
    ) {
      return ctx.badRequest(
        "Mật khẩu mới phải có ít nhất 8 ký tự và hai lần nhập phải khớp.",
      );
    }

    const user = await strapi.db
      .query("plugin::users-permissions.user")
      .findOne({ where: { phoneNumber: decoded.phoneNumber } });
    if (!user || user.blocked) {
      return ctx.unauthorized("Tài khoản không hợp lệ.");
    }
    if ((user.tokenVersion ?? 0) !== decoded.tokenVersion) {
      return ctx.unauthorized("Token người dùng đã bị thu hồi.");
    }
    if (!user.mustChangePassword) {
      ctx.status = 409;
      ctx.body = { error: { message: "Tài khoản không cần đổi mật khẩu khởi tạo." } };
      return;
    }
    if (await bcrypt.compare(newPassword, user.password)) {
      return ctx.badRequest("Mật khẩu mới phải khác mật khẩu tạm.");
    }

    await strapi.db.query("plugin::users-permissions.user").update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(newPassword, 10),
        mustChangePassword: false,
        tokenVersion: decoded.tokenVersion + 1,
      },
    });

    return ctx.send({
      message: "Đổi mật khẩu thành công. Hãy đăng nhập lại.",
    });
  },

  async verifyConverterAccess(ctx: Context) {
    const expectedServiceToken = process.env.CONVERTER_SERVICE_TOKEN;
    const providedServiceToken = ctx.get("x-converter-service-token");
    if (!expectedServiceToken) {
      ctx.throw(503, "Xác minh dịch vụ chưa được cấu hình.");
    }

    const expected = Buffer.from(expectedServiceToken);
    const provided = Buffer.from(providedServiceToken);
    if (
      expected.length !== provided.length ||
      !timingSafeEqual(expected, provided)
    ) {
      return ctx.unauthorized("Dịch vụ không được phép.");
    }

    const authorization = ctx.get("authorization");
    if (!authorization.startsWith("Bearer ")) {
      return ctx.unauthorized("Thiếu token người dùng.");
    }

    const jwtSecret =
      process.env.JWT_SECRET ||
      strapi.config.get("plugin.users-permissions.jwtSecret");
    if (!jwtSecret) {
      return ctx.internalServerError("Thiếu JWT_SECRET.");
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(
        authorization.slice("Bearer ".length),
        jwtSecret,
      ) as JwtPayload;
    } catch {
      return ctx.unauthorized("Token người dùng không hợp lệ.");
    }

    if (typeof decoded.phoneNumber !== "string") {
      return ctx.unauthorized("Token người dùng không hợp lệ.");
    }

    const user = await strapi.db
      .query("plugin::users-permissions.user")
      .findOne({ where: { phoneNumber: decoded.phoneNumber } });
    if (!user || user.blocked) {
      return ctx.unauthorized("Tài khoản không hợp lệ.");
    }
    if ((user.tokenVersion ?? 0) !== decoded.tokenVersion) {
      return ctx.unauthorized("Token người dùng đã bị thu hồi.");
    }
    if (user.mustChangePassword) {
      return ctx.forbidden("Cần đổi mật khẩu khởi tạo trước khi sử dụng converter.");
    }
    if (!["admin", "bql"].includes(user.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc quản trị viên mới được sử dụng converter.");
    }

    return ctx.send({
      authorized: true,
      user: {
        id: user.id,
        roleName: user.roleName,
        studentLevel: user.studentLevel ?? null,
      },
    });
  },

  async logout(ctx: Context) {
    const authorization = ctx.get("authorization");
    if (!authorization.startsWith("Bearer ")) {
      return ctx.unauthorized("Thiếu token.");
    }

    const jwtSecret =
      process.env.JWT_SECRET ||
      strapi.config.get("plugin.users-permissions.jwtSecret");
    if (!jwtSecret) {
      return ctx.internalServerError("Thiếu JWT_SECRET.");
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(
        authorization.slice("Bearer ".length),
        jwtSecret,
      ) as JwtPayload;
    } catch {
      return ctx.unauthorized("Token không hợp lệ.");
    }

    if (typeof decoded.phoneNumber !== "string") {
      return ctx.unauthorized("Token không hợp lệ.");
    }

    const user = await strapi.db
      .query("plugin::users-permissions.user")
      .findOne({ where: { phoneNumber: decoded.phoneNumber } });
    if (!user || user.blocked) {
      return ctx.unauthorized("Tài khoản không hợp lệ.");
    }
    if ((user.tokenVersion ?? 0) !== decoded.tokenVersion) {
      return ctx.unauthorized("Token người dùng đã bị thu hồi.");
    }

    await strapi.db.query("plugin::users-permissions.user").update({
      where: { id: user.id },
      data: { tokenVersion: (user.tokenVersion ?? 0) + 1 },
    });
    return ctx.send({ message: "Đăng xuất thành công" });
  },
  async protected(ctx: Context) {
    return ctx.send({
      message: "Dữ liệu bảo vệ đã được truy cập!",
      user: ctx.state.user,
    });
  },

async updateProfile(ctx: Context) {
  try {
    const authHeader = ctx.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return ctx.unauthorized("Thiếu token");
    }

    const token = authHeader.split(" ")[1];
    const jwtSecret =
      process.env.JWT_SECRET ||
      strapi.config.get("plugin.users-permissions.jwtSecret");
    if (!jwtSecret) {
      return ctx.internalServerError("Thiếu JWT_SECRET");
    }

    const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
    const phoneNumber = decoded?.phoneNumber;

    if (!phoneNumber) {
      return ctx.unauthorized("Token không hợp lệ");
    }

    const {
      fullName,
      email,
      address,
      provinceCity,
      country,
      password,
      newPassword,
      newDob,
      avatarId,
    } = ctx.request.body ?? {};

    const user = await strapi.db
      .query("plugin::users-permissions.user")
      .findOne({
        where: { phoneNumber },
      });

    if (!user) {
      return ctx.notFound("User không tồn tại");
    }
    if (user.blocked) {
      return ctx.unauthorized("Tài khoản không hợp lệ.");
    }
    if ((user.tokenVersion ?? 0) !== decoded.tokenVersion) {
      return ctx.unauthorized("Token người dùng đã bị thu hồi.");
    }
    if (user.mustChangePassword) {
      return ctx.forbidden("Cần đổi mật khẩu khởi tạo trước khi tiếp tục.");
    }

    if (newPassword) {
      if (!password) {
        return ctx.badRequest("Cần nhập mật khẩu hiện tại để thay đổi mật khẩu");
      }
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (!passwordMatch) {
        return ctx.unauthorized("Mật khẩu hiện tại không đúng");
      }
    }

    if (newPassword && (typeof newPassword !== "string" || newPassword.length < 8)) {
      return ctx.badRequest("Mật khẩu mới phải có ít nhất 8 ký tự.");
    }

    if (
      avatarId !== undefined &&
      avatarId !== null &&
      (!Number.isInteger(Number(avatarId)) || Number(avatarId) < 1)
    ) {
      return ctx.badRequest("Ảnh đại diện không hợp lệ.");
    }

    const data: Record<string, unknown> = {};
    if (
      email !== undefined &&
      email !== null &&
      (typeof email !== "string" ||
        (email.trim() !== "" &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())))
    ) {
      return ctx.badRequest("Email không hợp lệ.");
    }
    if (typeof email === "string" && email.trim()) {
      const existingEmail = await strapi.db.query(USER_UID).findOne({
        where: {
          email: { $eqi: email.trim() },
          id: { $ne: user.id },
        },
      });
      if (existingEmail) return ctx.badRequest("Email đã được sử dụng.");
    }
    for (const [field, value] of Object.entries({
      fullName,
      email: typeof email === "string" ? email.trim().toLowerCase() : email,
      address,
      provinceCity,
      country,
      dob: newDob,
    })) {
      if (value !== undefined) data[field] = value;
    }
    if (avatarId !== undefined) data.avatar = avatarId === null ? null : Number(avatarId);
    if (newPassword) {
      data.password = await bcrypt.hash(newPassword, 10);
      data.tokenVersion = (user.tokenVersion ?? 0) + 1;
    }

    const updatedUser = await strapi.db
      .query("plugin::users-permissions.user")
      .update({
        where: { phoneNumber },
        data,
      });

    return ctx.send({
      message: "Cập nhật thông tin thành công",
      passwordChanged: Boolean(newPassword),
      user: {
        fullName: updatedUser.fullName,
        email: updatedUser.email,
        address: updatedUser.address,
        provinceCity: updatedUser.provinceCity,
        country: updatedUser.country,
        phoneNumber: updatedUser.phoneNumber,
        dob: updatedUser.dob,
        roleName: updatedUser.roleName,
        studentLevel: updatedUser.studentLevel ?? null,
        avatar: updatedUser.avatar ?? null,
      },
    });
  } catch (error) {
    console.error("Lỗi cập nhật thông tin:", error);
    return ctx.internalServerError(
      `Lỗi cập nhật thông tin: ${error.message}`,
    );
  }
},


  // Lấy thông tin người dùng với role
  async getUserInfo(ctx) {
    try {
      const authHeader = ctx.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return ctx.unauthorized("Thiếu token");
      }

      const token = authHeader.split(" ")[1];
      const jwtSecret =
        process.env.JWT_SECRET ||
        strapi.config.get("plugin.users-permissions.jwtSecret");
      if (!jwtSecret) {
        return ctx.internalServerError("Thiếu JWT_SECRET");
      }

      // Giải mã JWT để lấy số điện thoại của user
      const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
      const phoneNumber = decoded?.phoneNumber;

      if (!phoneNumber) {
        return ctx.unauthorized("Token không hợp lệ");
      }

      // Lấy thông tin người dùng từ database
      const user = await strapi.db
        .query("plugin::users-permissions.user")
        .findOne({
          where: { phoneNumber },
          populate: {
            role: true,
            avatar: { select: ["id", "url", "name", "alternativeText"] },
          },
        });

      if (!user) {
        return ctx.notFound("User không tồn tại");
      }
      if (user.blocked) {
        return ctx.unauthorized("Tài khoản không hợp lệ.");
      }
      if ((user.tokenVersion ?? 0) !== decoded.tokenVersion) {
        return ctx.unauthorized("Token người dùng đã bị thu hồi.");
      }
      if (user.mustChangePassword) {
        return ctx.forbidden("Cần đổi mật khẩu khởi tạo trước khi tiếp tục.");
      }

      // Trả về thông tin người dùng cùng với role
      return ctx.send({
        id: user.id,
        fullName: user.fullName,
        phoneNumber: user.phoneNumber,
        email: user.email,
        roleName: user.roleName, // Lấy tên role
        studentLevel: user.studentLevel ?? null,
        dob: user.dob ?? null,
        avatar: user.avatar
          ? {
              id: user.avatar.id,
              url: user.avatar.url,
              name: user.avatar.name,
              alternativeText: user.avatar.alternativeText,
            }
          : null,
      });
    } catch (error) {
      return ctx.internalServerError("Lỗi lấy thông tin người dùng: " + error);
    }
  },
};
