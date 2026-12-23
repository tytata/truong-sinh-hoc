import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { readFile, readdir } from "fs/promises";
import { join, resolve } from "path";
import { Context } from "koa";
import { sendPasswordResetCode } from "../../../utils/password-reset";

const USER_UID = "plugin::users-permissions.user";
const AUTHENTICATED_ROLE_UID = "plugin::users-permissions.role";
const CLASS_UID = "api::tsh-lophoc.tsh-lophoc";
const ENROLLMENT_UID = "api::tsh-enrollment.tsh-enrollment";
const ANNOUNCEMENT_UID = "api::tsh-announcement.tsh-announcement";
const NOTIFICATION_UID = "api::tsh-notification.tsh-notification";
const ATTENDANCE_UID = "api::tsh-attendance.tsh-attendance";
const PROMOTION_UID = "api::tsh-promotion.tsh-promotion";
const NOTIFICATION_SETTING_UID =
  "api::tsh-notification-setting.tsh-notification-setting";
const managerRoles = ["bql", "admin"];
const notificationSettingFields: Record<string, string[]> = {
  "so-cap": ["startDate", "formLink", "zoomLink"],
  "trung-cap": ["startDate", "studyTime", "zoomLink", "registrationLink"],
};
const validRoles = ["user", "student", "instructor", "bql", "admin"];
const validClassFields = [
  "title",
  "meeting_link",
  "meeting_id",
  "meeting_passcode",
  "meeting_desc",
  "meditationtype",
  "academicLevel",
  "active",
  "time_start",
  "time_end",
  "date_start",
  "date_end",
];

const getActor = (ctx: Context) => ctx.state.user as {
  id: number;
  phoneNumber: string;
  roleName: string;
  studentLevel?: number;
};

const asId = (value: string) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const safeUser = (user: any) => ({
  id: user.id,
  fullName: user.fullName,
  phoneNumber: user.phoneNumber,
  email: user.email,
  roleName: user.roleName,
  studentLevel: user.studentLevel ?? null,
  blocked: Boolean(user.blocked),
  avatar: user.avatar
    ? { id: user.avatar.id, url: user.avatar.url, name: user.avatar.name }
    : null,
});

const classSummary = (item: any, enrollmentStatus?: string) => ({
  id: item.id,
  documentId: item.documentId,
  title: item.title,
  meditationtype: item.meditationtype,
  academicLevel: item.academicLevel ?? null,
  active: item.active,
  time_start: item.time_start,
  time_end: item.time_end,
  date_start: item.date_start,
  date_end: item.date_end,
  enrollmentStatus: enrollmentStatus ?? null,
  instructorIds: Array.isArray(item.instructors)
    ? item.instructors.map((instructor: any) => instructor.id)
    : undefined,
});

const isAssignedInstructor = (item: any, userId: number) =>
  Array.isArray(item.instructors) &&
  item.instructors.some((instructor: any) => instructor.id === userId);

const canManageClass = (actor: any, item: any) =>
  managerRoles.includes(actor.roleName) ||
  (actor.roleName === "instructor" && isAssignedInstructor(item, actor.id));

const getInstructorIds = async (value: unknown) => {
  if (!Array.isArray(value)) return null;
  const ids = value.map(Number);
  if (ids.some((id) => !Number.isInteger(id) || id < 1)) return null;
  const uniqueIds = [...new Set(ids)];
  const instructors = await strapi.db.query(USER_UID).findMany({
    where: { id: { $in: uniqueIds }, roleName: "instructor" },
    select: ["id"],
  });
  return instructors.length === uniqueIds.length ? uniqueIds : null;
};

const getNotificationSettingFields = (key: string) =>
  Object.prototype.hasOwnProperty.call(notificationSettingFields, key)
    ? notificationSettingFields[key]
    : null;

const normalizeNotificationSetting = (key: string, value: any) => {
  const fields = getNotificationSettingFields(key);
  if (
    !fields ||
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).some((field) => !fields.includes(field)) ||
    fields.some(
      (field) =>
        typeof value[field] !== "string" || value[field].length > 2048,
    )
  ) {
    return null;
  }

  return Object.fromEntries(
    fields.map((field) => [field, value[field].trim()]),
  );
};

export default {
  async listPublicClasses() {
    const classes = await strapi.db.query(CLASS_UID).findMany({
      where: { publishedAt: { $notNull: true }, active: true },
      orderBy: { date_start: "asc" },
    });
    return classes.map((item: any) => classSummary(item));
  },

  async listNotificationPages(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được xem thông báo HTML.");
    }

    const directory =
      process.env.NOTIFICATION_HTML_DIR || resolve(process.cwd(), "../../noti-web");
    try {
      const files = (await readdir(directory, { withFileTypes: true }))
        .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".html"))
        .map((entry) => entry.name)
        .sort();
      const pages = await Promise.all(files.map(async (fileName) => {
        const html = await readFile(join(directory, fileName), "utf8");
        const title =
          html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].trim() || fileName;
        return { fileName, title, html };
      }));
      ctx.set("Cache-Control", "private, no-store");
      return ctx.send({ pages });
    } catch (error) {
      strapi.log.error("Không thể đọc các trang thông báo HTML.", error);
      return ctx.internalServerError("Không tải được các trang thông báo HTML.");
    }
  },

  async getNotificationSetting(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được xem thông tin thông báo.");
    }

    const key = ctx.params.key;
    if (!getNotificationSettingFields(key)) {
      return ctx.notFound("Không tìm thấy cấu hình thông báo.");
    }

    const setting = await strapi.db.query(NOTIFICATION_SETTING_UID).findOne({
      where: { key },
    });
    ctx.set("Cache-Control", "private, no-store");
    return ctx.send({
      value: setting?.value ?? null,
      updatedAt: setting?.updatedAt ?? null,
    });
  },

  async saveNotificationSetting(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được lưu thông tin thông báo.");
    }

    const key = ctx.params.key;
    const value = normalizeNotificationSetting(key, ctx.request.body?.value);
    if (!value) {
      return ctx.badRequest("Thông tin dùng chung không hợp lệ.");
    }

    const existing = await strapi.db.query(NOTIFICATION_SETTING_UID).findOne({
      where: { key },
    });
    const setting = existing
      ? await strapi.db.query(NOTIFICATION_SETTING_UID).update({
          where: { id: existing.id },
          data: { value },
        })
      : await strapi.db.query(NOTIFICATION_SETTING_UID).create({
          data: { key, value },
        });

    ctx.set("Cache-Control", "private, no-store");
    return ctx.send({
      value: setting.value,
      updatedAt: setting.updatedAt,
    });
  },

  async listClasses(ctx: Context) {
    const actor = getActor(ctx);
    const canViewUnpublished =
      managerRoles.includes(actor.roleName) || actor.roleName === "instructor";
    const classes = await strapi.db.query(CLASS_UID).findMany({
      where: canViewUnpublished ? {} : { publishedAt: { $notNull: true } },
      populate: { instructors: { select: ["id"] } },
      orderBy: { date_start: "asc" },
    });
    const enrollments = await strapi.db.query(ENROLLMENT_UID).findMany({
      where: { student: actor.id },
      select: ["status"],
      populate: { class: { select: ["id"] } },
    });
    const statusByClass = new Map(
      enrollments.map((entry: any) => [entry.class?.id, entry.status]),
    );

    return classes
      .filter((item: any) => {
        if (actor.roleName !== "student") return true;
        const enrolled = statusByClass.has(item.id);
        return enrolled || (item.academicLevel && item.academicLevel <= (actor.studentLevel ?? 0));
      })
      .filter((item: any) =>
        actor.roleName !== "instructor" || isAssignedInstructor(item, actor.id),
      )
      .map((item: any) => {
        const summary = classSummary(
          item,
          statusByClass.get(item.id) as string | undefined,
        );
        if (!managerRoles.includes(actor.roleName)) {
          delete summary.instructorIds;
          return summary;
        }
        return {
          ...summary,
          meeting_link: item.meeting_link,
          meeting_id: item.meeting_id,
          meeting_passcode: item.meeting_passcode,
          meeting_desc: item.meeting_desc,
        };
      });
  },

  async createClass(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được tạo lớp.");
    }

    const body = ctx.request.body ?? {};
    if (
      typeof body.title !== "string" ||
      !body.title.trim() ||
      !Number.isInteger(body.academicLevel) ||
      body.academicLevel < 1 ||
      body.academicLevel > 4 ||
      typeof body.time_start !== "string" ||
      typeof body.time_end !== "string" ||
      typeof body.date_start !== "string" ||
      typeof body.date_end !== "string" ||
      typeof body.active !== "boolean"
    ) {
      return ctx.badRequest("Tên lớp và cấp học từ 1 đến 4 là bắt buộc.");
    }
    if (typeof body.meeting_link !== "string" || !body.meeting_link.trim()) {
      return ctx.badRequest("Link Zoom là bắt buộc.");
    }
    const data = Object.fromEntries(
      validClassFields
        .filter((field) => body[field] !== undefined)
        .map((field) => [field, body[field]]),
    );
    data.title = body.title.trim();
    data.active = Boolean(body.active);
    data.publishedAt = new Date();
    if (body.instructorIds !== undefined) {
      const instructorIds = await getInstructorIds(body.instructorIds);
      if (!instructorIds) {
        return ctx.badRequest("Danh sách giảng huấn không hợp lệ.");
      }
      data.instructors = instructorIds;
    }
    const item = await strapi.db.query(CLASS_UID).create({ data });
    return ctx.created(classSummary(item));
  },

  async updateClass(ctx: Context) {
    const actor = getActor(ctx);
    const classId = asId(ctx.params.classId);
    if (!classId) return ctx.badRequest("Mã lớp không hợp lệ.");
    const item = await strapi.db.query(CLASS_UID).findOne({
      where: { id: classId },
      populate: { instructors: { select: ["id"] } },
    });
    if (!item) return ctx.notFound("Không tìm thấy lớp.");
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được cập nhật lớp.");
    }

    const body = ctx.request.body ?? {};
    const data = Object.fromEntries(
      validClassFields
        .filter((field) => body[field] !== undefined)
        .map((field) => [field, body[field]]),
    );
    if (
      body.academicLevel !== undefined &&
      (!Number.isInteger(body.academicLevel) ||
        body.academicLevel < 1 ||
        body.academicLevel > 4)
    ) {
      return ctx.badRequest("Cấp lớp phải nằm trong khoảng 1 đến 4.");
    }
    if (body.active !== undefined && typeof body.active !== "boolean") {
      return ctx.badRequest("Trạng thái lớp không hợp lệ.");
    }
    if (
      body.meeting_link !== undefined &&
      (typeof body.meeting_link !== "string" || !body.meeting_link.trim())
    ) {
      return ctx.badRequest("Link Zoom không hợp lệ.");
    }
    if (body.instructorIds !== undefined) {
      const instructorIds = await getInstructorIds(body.instructorIds);
      if (!instructorIds) {
        return ctx.badRequest("Danh sách giảng huấn không hợp lệ.");
      }
      data.instructors = instructorIds;
    }
    if (body.active === true && !item.publishedAt) {
      data.publishedAt = new Date();
    }
    const updated = await strapi.db
      .query(CLASS_UID)
      .update({ where: { id: classId }, data });
    return ctx.send(classSummary(updated));
  },

  async deleteClass(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được xóa lớp.");
    }
    const classId = asId(ctx.params.classId);
    if (!classId) return ctx.badRequest("Mã lớp không hợp lệ.");
    const item = await strapi.db.query(CLASS_UID).findOne({ where: { id: classId } });
    if (!item) return ctx.notFound("Không tìm thấy lớp.");
    await strapi.db.query(CLASS_UID).update({
      where: { id: classId },
      data: { active: false, publishedAt: null },
    });
    ctx.status = 204;
  },

  async enroll(ctx: Context) {
    const actor = getActor(ctx);
    const classId = asId(ctx.params.classId);
    if (!classId) return ctx.badRequest("Mã lớp không hợp lệ.");
    const item = await strapi.db.query(CLASS_UID).findOne({
      where: { id: classId, publishedAt: { $notNull: true } },
    });
    if (!item) return ctx.notFound("Không tìm thấy lớp.");
    if (!item.active) return ctx.badRequest("Lớp hiện không nhận đăng ký.");
    const existing = await strapi.db.query(ENROLLMENT_UID).findOne({
      where: { student: actor.id, class: classId },
    });
    if (existing?.status === "pending" || existing?.status === "approved") {
      ctx.status = 409;
      ctx.body = { error: { message: "Bạn đã đăng ký lớp này." } };
      return;
    }
    const enrollment = existing
      ? await strapi.db.query(ENROLLMENT_UID).update({
          where: { id: existing.id },
          data: { status: "pending", reviewedBy: null, reviewedAt: null, reviewNote: null },
        })
      : await strapi.db.query(ENROLLMENT_UID).create({
          data: { student: actor.id, class: classId, status: "pending" },
        });
    return ctx.created({ id: enrollment.id, status: enrollment.status });
  },

  async getJoinInfo(ctx: Context) {
    const actor = getActor(ctx);
    const classId = asId(ctx.params.classId);
    if (!classId) return ctx.badRequest("Mã lớp không hợp lệ.");
    const item = await strapi.db.query(CLASS_UID).findOne({
      where: { id: classId, publishedAt: { $notNull: true } },
      populate: { instructors: { select: ["id"] } },
    });
    if (!item) return ctx.notFound("Không tìm thấy lớp.");

    const enrollment = await strapi.db.query(ENROLLMENT_UID).findOne({
      where: { student: actor.id, class: classId, status: "approved" },
    });
    const authorized =
      managerRoles.includes(actor.roleName) ||
      (actor.roleName === "instructor" && isAssignedInstructor(item, actor.id)) ||
      Boolean(enrollment);
    if (!authorized) {
      return ctx.forbidden("Cần đăng ký được xác nhận hoặc được phân công lớp.");
    }
    return ctx.send({
      classId: item.id,
      title: item.title,
      meeting_link: item.meeting_link,
      meeting_id: item.meeting_id,
      meeting_passcode: item.meeting_passcode,
      meeting_desc: item.meeting_desc,
      time_start: item.time_start,
      time_end: item.time_end,
      date_start: item.date_start,
      date_end: item.date_end,
    });
  },

  async getHoaTruong(ctx: Context) {
    const actor = getActor(ctx);
    if (!["student", "instructor", "bql", "admin"].includes(actor.roleName)) {
      return ctx.forbidden("Chỉ học viên, giảng huấn, BQL hoặc admin được xem thông tin Hòa Trường.");
    }
    const meetings = await strapi.db.query("api::tsh-meeting.tsh-meeting").findMany({
      where: {
        publishedAt: { $notNull: true },
        active: true,
        meditationtype: { $in: ["HT", "TSH5", "SNT"] },
      },
    });
    return meetings.map((meeting: any) => ({
      id: meeting.id,
      title: meeting.title,
      meditationtype: meeting.meditationtype,
      meeting_link: meeting.meeting_link,
      meeting_id: meeting.meeting_id,
      meeting_passcode: meeting.meeting_passcode,
      meeting_desc: meeting.meeting_desc,
      time_start: meeting.time_start,
      time_end: meeting.time_end,
      day: meeting.day,
    }));
  },

  async listPublicAnnouncements() {
    return strapi.db.query(ANNOUNCEMENT_UID).findMany({
      where: {
        publishedAt: { $notNull: true },
        isPublic: true,
        audienceRole: "all",
        minimumLevel: null,
        maximumLevel: null,
      },
      select: ["id", "title", "body", "publishedAt"],
      orderBy: { publishedAt: "desc" },
    });
  },

  async listAnnouncements(ctx: Context) {
    const actor = getActor(ctx);
    const items = await strapi.db.query(ANNOUNCEMENT_UID).findMany({
      where: { publishedAt: { $notNull: true } },
      populate: { class: { select: ["id", "title"] } },
      orderBy: { publishedAt: "desc" },
    });
    const visible = items.filter((item: any) => {
      if (
        !managerRoles.includes(actor.roleName) &&
        item.audienceRole !== "all" &&
        item.audienceRole !== actor.roleName
      ) return false;
      const level = actor.studentLevel ?? 0;
      if (!managerRoles.includes(actor.roleName) &&
        item.audienceRole === "student" && actor.roleName !== "student") return false;
      if (item.minimumLevel && level < item.minimumLevel) return false;
      if (item.maximumLevel && level > item.maximumLevel) return false;
      return true;
    });
    const result = [];
    for (const item of visible) {
      const receipt = await strapi.db.query(NOTIFICATION_UID).findOne({
        where: { user: actor.id, announcement: item.id },
      });
      result.push({
        id: item.id,
        title: item.title,
        body: item.body,
        publishedAt: item.publishedAt,
        class: item.class,
        isRead: Boolean(receipt?.readAt),
      });
    }
    return result;
  },

  async createAnnouncement(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được phát hành thông báo.");
    }
    const body = ctx.request.body ?? {};
    if (typeof body.title !== "string" || !body.title.trim() ||
        typeof body.body !== "string" || !body.body.trim()) {
      return ctx.badRequest("Tiêu đề và nội dung thông báo là bắt buộc.");
    }
    const audienceRole = body.audienceRole ?? "all";
    if (!["all", "user", "student", "instructor", "bql", "admin"].includes(audienceRole)) {
      return ctx.badRequest("Đối tượng nhận thông báo không hợp lệ.");
    }
    const minimumLevel = body.minimumLevel == null ? null : Number(body.minimumLevel);
    const maximumLevel = body.maximumLevel == null ? null : Number(body.maximumLevel);
    if (
      (minimumLevel !== null && (!Number.isInteger(minimumLevel) || minimumLevel < 1 || minimumLevel > 4)) ||
      (maximumLevel !== null && (!Number.isInteger(maximumLevel) || maximumLevel < 1 || maximumLevel > 4)) ||
      (minimumLevel !== null && maximumLevel !== null && minimumLevel > maximumLevel)
    ) {
      return ctx.badRequest("Khoảng cấp học không hợp lệ.");
    }
    if (body.isPublic !== undefined && typeof body.isPublic !== "boolean") {
      return ctx.badRequest("Cài đặt công khai không hợp lệ.");
    }
    if (
      body.isPublic === true &&
      (audienceRole !== "all" || minimumLevel !== null || maximumLevel !== null)
    ) {
      return ctx.badRequest(
        "Thông báo công khai phải gửi đến tất cả thành viên và không giới hạn cấp học.",
      );
    }
    let classId = null;
    if (body.classId !== undefined && body.classId !== null && body.classId !== "") {
      classId = asId(String(body.classId));
      if (!classId) return ctx.badRequest("Mã lớp không hợp lệ.");
      const classItem = await strapi.db.query(CLASS_UID).findOne({
        where: { id: classId },
      });
      if (!classItem) return ctx.badRequest("Không tìm thấy lớp được gắn với thông báo.");
    }
    const item = await strapi.db.query(ANNOUNCEMENT_UID).create({
      data: {
        title: body.title.trim(),
        body: body.body.trim(),
        audienceRole,
        minimumLevel,
        maximumLevel,
        isPublic: Boolean(body.isPublic),
        class: classId,
        createdByUser: actor.id,
        publishedAt: body.publish === false ? null : new Date(),
      },
    });
    return ctx.created({ id: item.id, title: item.title, publishedAt: item.publishedAt });
  },

  async markAnnouncementRead(ctx: Context) {
    const actor = getActor(ctx);
    const announcementId = asId(ctx.params.announcementId);
    if (!announcementId) return ctx.badRequest("Mã thông báo không hợp lệ.");
    const item = await strapi.db.query(ANNOUNCEMENT_UID).findOne({
      where: { id: announcementId, publishedAt: { $notNull: true } },
    });
    if (!item) return ctx.notFound("Không tìm thấy thông báo.");
    const level = actor.studentLevel ?? 0;
    if (
      !managerRoles.includes(actor.roleName) &&
      ((item.audienceRole !== "all" && item.audienceRole !== actor.roleName) ||
        (item.minimumLevel && level < item.minimumLevel) ||
        (item.maximumLevel && level > item.maximumLevel))
    ) {
      return ctx.forbidden("Bạn không thuộc đối tượng nhận thông báo.");
    }
    const receipt = await strapi.db.query(NOTIFICATION_UID).findOne({
      where: { user: actor.id, announcement: announcementId },
    });
    if (receipt) {
      await strapi.db.query(NOTIFICATION_UID).update({
        where: { id: receipt.id },
        data: { readAt: new Date() },
      });
    } else {
      await strapi.db.query(NOTIFICATION_UID).create({
        data: { user: actor.id, announcement: announcementId, readAt: new Date() },
      });
    }
    return ctx.send({ message: "Đã đánh dấu đã đọc." });
  },

  async listUsers(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được quản lý người dùng.");
    }
    const users = await strapi.db.query(USER_UID).findMany({
      select: ["id", "fullName", "phoneNumber", "email", "roleName", "studentLevel", "blocked"],
      populate: { avatar: { select: ["id", "url", "name"] } },
      orderBy: { createdAt: "desc" },
      limit: 500,
    });
    return users.map(safeUser);
  },

  async createUser(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được tạo tài khoản.");
    }
    const { fullName, phoneNumber, email } = ctx.request.body ?? {};
    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof phoneNumber !== "string" ||
      !/^\d{10,11}$/.test(phoneNumber) ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return ctx.badRequest("Cần họ tên, số điện thoại và email hợp lệ.");
    }
    const existing = await strapi.db
      .query(USER_UID)
      .findOne({ where: { phoneNumber } });
    if (existing) return ctx.badRequest("Số điện thoại đã được sử dụng.");
    const existingEmail = await strapi.db.query(USER_UID).findOne({
      where: { email: { $eqi: email.trim() } },
    });
    if (existingEmail) return ctx.badRequest("Email đã được sử dụng.");
    const authenticatedRole = await strapi.db
      .query(AUTHENTICATED_ROLE_UID)
      .findOne({ where: { type: "authenticated" }, select: ["id"] });
    if (!authenticatedRole) {
      return ctx.internalServerError("Không tìm thấy role authenticated của Strapi.");
    }
    const temporaryPassword = randomBytes(18).toString("base64url");
    const user = await strapi.plugin("users-permissions").service("user").add({
      username: phoneNumber,
      phoneNumber,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password: await bcrypt.hash(temporaryPassword, 10),
      confirmed: true,
      provider: "local",
      role: authenticatedRole.id,
      roleName: "user",
      mustChangePassword: true,
    });
    try {
      await sendPasswordResetCode(user);
    } catch (error) {
      strapi.log.error("Không thể gửi email khởi tạo tài khoản.");
      return ctx.serviceUnavailable(
        "Tài khoản đã được tạo nhưng email không gửi được; hãy thử gửi lại mã đặt lại mật khẩu.",
      );
    }
    return ctx.created({
      user: safeUser(user),
      message: "Đã gửi email hướng dẫn đặt mật khẩu cho người dùng.",
    });
  },

  async updateUserRole(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được thay đổi vai trò.");
    }
    const userId = asId(ctx.params.userId);
    if (!userId) return ctx.badRequest("Mã người dùng không hợp lệ.");
    const target = await strapi.db.query(USER_UID).findOne({ where: { id: userId } });
    if (!target) return ctx.notFound("Không tìm thấy người dùng.");
    if (target.id === actor.id) return ctx.forbidden("Không thể tự thay đổi vai trò của mình.");
    if (actor.roleName === "bql" && ["bql", "admin"].includes(target.roleName)) {
      return ctx.forbidden("BQL không thể thay đổi tài khoản BQL hoặc admin.");
    }
    const { roleName, studentLevel } = ctx.request.body ?? {};
    if (!validRoles.includes(roleName)) return ctx.badRequest("Vai trò không hợp lệ.");
    if (actor.roleName === "bql" && ["bql", "admin"].includes(roleName)) {
      return ctx.forbidden("Chỉ admin được gán vai trò BQL hoặc admin.");
    }
    const level = studentLevel == null ? null : Number(studentLevel);
    if (
      (roleName === "student" && (!Number.isInteger(level) || level < 1 || level > 4)) ||
      (roleName !== "student" && level !== null)
    ) {
      return ctx.badRequest("Học viên cần cấp từ 1 đến 4; vai trò khác không nhận cấp học.");
    }
    const updated = await strapi.db.query(USER_UID).update({
      where: { id: userId },
      data: { roleName, studentLevel: level, tokenVersion: (target.tokenVersion ?? 0) + 1 },
    });
    return ctx.send(safeUser(updated));
  },

  async updateUserStatus(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được thay đổi trạng thái người dùng.");
    }
    const userId = asId(ctx.params.userId);
    if (!userId) return ctx.badRequest("Mã người dùng không hợp lệ.");
    const target = await strapi.db.query(USER_UID).findOne({ where: { id: userId } });
    if (!target) return ctx.notFound("Không tìm thấy người dùng.");
    if (target.id === actor.id) return ctx.forbidden("Không thể tự khóa tài khoản.");
    if (actor.roleName === "bql" && ["bql", "admin"].includes(target.roleName)) {
      return ctx.forbidden("BQL không thể thay đổi tài khoản BQL hoặc admin.");
    }
    const { blocked } = ctx.request.body ?? {};
    if (typeof blocked !== "boolean") {
      return ctx.badRequest("Trạng thái tài khoản không hợp lệ.");
    }
    const updated = await strapi.db.query(USER_UID).update({
      where: { id: userId },
      data: { blocked, tokenVersion: (target.tokenVersion ?? 0) + 1 },
    });
    return ctx.send(safeUser(updated));
  },

  async resetUserPassword(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được khởi tạo đặt lại mật khẩu.");
    }
    const userId = asId(ctx.params.userId);
    if (!userId) return ctx.badRequest("Mã người dùng không hợp lệ.");
    const target = await strapi.db.query(USER_UID).findOne({ where: { id: userId } });
    if (!target) return ctx.notFound("Không tìm thấy người dùng.");
    if (actor.roleName === "bql" && ["bql", "admin"].includes(target.roleName)) {
      return ctx.forbidden("BQL không thể đặt lại mật khẩu BQL hoặc admin.");
    }
    if (!target.email) {
      return ctx.badRequest("Người dùng cần cập nhật email trước khi đặt lại mật khẩu.");
    }
    try {
      await sendPasswordResetCode(target);
    } catch (error) {
      strapi.log.error("Không thể gửi email đặt lại mật khẩu do quản trị viên yêu cầu.");
      return ctx.serviceUnavailable("Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại sau.");
    }
    return ctx.send({
      message: "Đã gửi email đặt lại mật khẩu cho người dùng.",
    });
  },

  async listEnrollments(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được xem danh sách đăng ký.");
    }
    const status = ctx.query.status;
    const where = status ? { status } : {};
    return strapi.db.query(ENROLLMENT_UID).findMany({
      where,
      populate: {
        student: { select: ["id", "fullName", "phoneNumber", "roleName", "studentLevel"] },
        class: { select: ["id", "title", "academicLevel"] },
        reviewedBy: { select: ["id", "fullName"] },
      },
      orderBy: { createdAt: "desc" },
      limit: 500,
    });
  },

  async reviewEnrollment(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được duyệt đăng ký.");
    }
    const enrollmentId = asId(ctx.params.enrollmentId);
    if (!enrollmentId) return ctx.badRequest("Mã đăng ký không hợp lệ.");
    const { status, reviewNote } = ctx.request.body ?? {};
    if (!["approved", "rejected"].includes(status)) {
      return ctx.badRequest("Trạng thái duyệt không hợp lệ.");
    }
    const enrollment = await strapi.db.query(ENROLLMENT_UID).findOne({
      where: { id: enrollmentId },
    });
    if (!enrollment) return ctx.notFound("Không tìm thấy đăng ký.");
    const updated = await strapi.db.query(ENROLLMENT_UID).update({
      where: { id: enrollmentId },
      data: { status, reviewedBy: actor.id, reviewedAt: new Date(), reviewNote: reviewNote ?? null },
    });
    return ctx.send({ id: updated.id, status: updated.status });
  },

  async recordAttendance(ctx: Context) {
    const actor = getActor(ctx);
    const classId = asId(ctx.params.classId);
    if (!classId) return ctx.badRequest("Mã lớp không hợp lệ.");
    const item = await strapi.db.query(CLASS_UID).findOne({
      where: { id: classId },
      populate: { instructors: { select: ["id"] } },
    });
    if (!item) return ctx.notFound("Không tìm thấy lớp.");
    if (!canManageClass(actor, item)) {
      return ctx.forbidden("Chỉ người được phân công, BQL hoặc admin được điểm danh lớp.");
    }
    const { attendanceDate, entries } = ctx.request.body ?? {};
    if (
      typeof attendanceDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate) ||
      !Array.isArray(entries) ||
      entries.length === 0 ||
      entries.length > 200
    ) {
      return ctx.badRequest("Ngày điểm danh hoặc danh sách học viên không hợp lệ.");
    }
    const saved = [];
    for (const entry of entries) {
      const studentId = Number(entry.studentId);
      if (!Number.isInteger(studentId) || !["present", "absent", "excused"].includes(entry.status)) {
        return ctx.badRequest("Thông tin điểm danh không hợp lệ.");
      }
      const enrollment = await strapi.db.query(ENROLLMENT_UID).findOne({
        where: { student: studentId, class: classId, status: "approved" },
      });
      if (!enrollment) return ctx.badRequest("Chỉ được điểm danh học viên đã đăng ký lớp.");
      const current = await strapi.db.query(ATTENDANCE_UID).findOne({
        where: { student: studentId, class: classId, attendanceDate },
      });
      const data = {
        student: studentId,
        class: classId,
        attendanceDate,
        status: entry.status,
        recordedBy: actor.id,
        note: typeof entry.note === "string" ? entry.note.slice(0, 1000) : null,
      };
      saved.push(
        current
          ? await strapi.db.query(ATTENDANCE_UID).update({ where: { id: current.id }, data })
          : await strapi.db.query(ATTENDANCE_UID).create({ data }),
      );
    }
    return ctx.send({ saved: saved.length });
  },

  async listRoster(ctx: Context) {
    const actor = getActor(ctx);
    const classId = asId(ctx.params.classId);
    if (!classId) return ctx.badRequest("Mã lớp không hợp lệ.");
    const item = await strapi.db.query(CLASS_UID).findOne({
      where: { id: classId },
      populate: { instructors: { select: ["id"] } },
    });
    if (!item) return ctx.notFound("Không tìm thấy lớp.");
    if (!canManageClass(actor, item)) {
      return ctx.forbidden("Chỉ người được phân công, BQL hoặc admin được xem danh sách lớp.");
    }
    const date = typeof ctx.query.attendanceDate === "string"
      ? ctx.query.attendanceDate
      : new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return ctx.badRequest("Ngày điểm danh không hợp lệ.");
    }
    const enrollments = await strapi.db.query(ENROLLMENT_UID).findMany({
      where: { class: classId, status: "approved" },
      populate: { student: { select: ["id", "fullName", "phoneNumber", "studentLevel"] } },
      orderBy: { createdAt: "asc" },
    });
    const roster = [];
    for (const enrollment of enrollments as any[]) {
      const attendance = await strapi.db.query(ATTENDANCE_UID).findOne({
        where: {
          class: classId,
          student: enrollment.student.id,
          attendanceDate: date,
        },
      });
      roster.push({
        student: enrollment.student,
        status: attendance?.status ?? "absent",
        note: attendance?.note ?? "",
      });
    }
    return { class: classSummary(item), attendanceDate: date, students: roster };
  },

  async listPromotions(ctx: Context) {
    const actor = getActor(ctx);
    const isManager = managerRoles.includes(actor.roleName);
    const where = isManager
      ? {}
      : actor.roleName === "instructor"
        ? { requestedBy: actor.id }
        : { student: actor.id };
    return strapi.db.query(PROMOTION_UID).findMany({
      where,
      populate: {
        student: { select: ["id", "fullName", "phoneNumber", "roleName", "studentLevel"] },
        requestedBy: { select: ["id", "fullName"] },
        reviewedBy: { select: ["id", "fullName"] },
      },
      orderBy: { createdAt: "desc" },
      limit: 500,
    });
  },

  async requestPromotion(ctx: Context) {
    const actor = getActor(ctx);
    const studentId = asId(ctx.params.studentId);
    if (!studentId) return ctx.badRequest("Mã học viên không hợp lệ.");
    if (
      !managerRoles.includes(actor.roleName) &&
      !(actor.roleName === "instructor")
    ) {
      return ctx.forbidden("Chỉ giảng huấn, BQL hoặc admin được đề nghị lên cấp.");
    }
    const student = await strapi.db.query(USER_UID).findOne({ where: { id: studentId } });
    if (!student) return ctx.notFound("Không tìm thấy người dùng.");
    if (!["user", "student"].includes(student.roleName)) {
      return ctx.badRequest("Chỉ thành viên hoặc học viên được xét lên cấp học viên.");
    }
    if (actor.roleName === "instructor") {
      const { classId } = ctx.request.body ?? {};
      const classItem = await strapi.db.query(CLASS_UID).findOne({
        where: { id: asId(String(classId)) },
        populate: { instructors: { select: ["id"] } },
      });
      if (!classItem || !isAssignedInstructor(classItem, actor.id)) {
        return ctx.forbidden("Chỉ được đề nghị lên cấp cho lớp được phân công.");
      }
      const enrolled = await strapi.db.query(ENROLLMENT_UID).findOne({
        where: { student: studentId, class: classItem.id, status: "approved" },
      });
      if (!enrolled) return ctx.forbidden("Học viên không thuộc lớp được phân công.");
    }
    const currentLevel = student.roleName === "student" ? student.studentLevel : 0;
    if (currentLevel >= 4) return ctx.badRequest("Học viên đã ở cấp cao nhất.");
    const requestedLevel = currentLevel === 0 ? 1 : currentLevel + 1;
    const pending = await strapi.db.query(PROMOTION_UID).findOne({
      where: { student: studentId, status: "pending" },
    });
    if (pending) {
      ctx.status = 409;
      ctx.body = { error: { message: "Đã có đề nghị lên cấp đang chờ duyệt." } };
      return;
    }
    const attendanceCount = await strapi.db.query(ATTENDANCE_UID).count({
      where: { student: studentId, status: "present" },
    });
    const request = await strapi.db.query(PROMOTION_UID).create({
      data: {
        student: studentId,
        requestedBy: actor.id,
        fromLevel: currentLevel,
        requestedLevel,
        attendanceCount,
        status: "pending",
        evidence: typeof ctx.request.body?.evidence === "string"
          ? ctx.request.body.evidence.slice(0, 2000)
          : "",
      },
    });
    return ctx.created({ id: request.id, fromLevel: currentLevel, requestedLevel, attendanceCount });
  },

  async reviewPromotion(ctx: Context) {
    const actor = getActor(ctx);
    if (!managerRoles.includes(actor.roleName)) {
      return ctx.forbidden("Chỉ BQL hoặc admin được duyệt lên cấp.");
    }
    const promotionId = asId(ctx.params.promotionId);
    if (!promotionId) return ctx.badRequest("Mã đề nghị không hợp lệ.");
    const { status, reviewNote } = ctx.request.body ?? {};
    if (!["approved", "rejected"].includes(status)) {
      return ctx.badRequest("Trạng thái duyệt không hợp lệ.");
    }
    const promotion = await strapi.db.query(PROMOTION_UID).findOne({
      where: { id: promotionId, status: "pending" },
      populate: { student: true },
    });
    if (!promotion) return ctx.notFound("Không tìm thấy đề nghị đang chờ duyệt.");
    if (
      actor.roleName === "bql" &&
      ["bql", "admin"].includes(promotion.student.roleName)
    ) {
      return ctx.forbidden("BQL không thể thay đổi tài khoản BQL hoặc admin.");
    }
    if (status === "approved") {
      const student = promotion.student;
      const currentLevel = student.roleName === "student" ? student.studentLevel : 0;
      if (
        currentLevel !== promotion.fromLevel ||
        promotion.requestedLevel !== currentLevel + 1
      ) {
        ctx.status = 409;
        ctx.body = { error: { message: "Cấp học viên đã thay đổi; cần tạo đề nghị mới." } };
        return;
      }
      const currentAttendanceCount = await strapi.db.query(ATTENDANCE_UID).count({
        where: { student: student.id, status: "present" },
      });
      if (currentAttendanceCount < promotion.attendanceCount) {
        ctx.status = 409;
        ctx.body = { error: { message: "Dữ liệu điểm danh không khớp; không thể duyệt." } };
        return;
      }
      await strapi.db.query(USER_UID).update({
        where: { id: student.id },
        data: {
          roleName: "student",
          studentLevel: promotion.requestedLevel,
          tokenVersion: (student.tokenVersion ?? 0) + 1,
        },
      });
    }
    await strapi.db.query(PROMOTION_UID).update({
      where: { id: promotionId },
      data: { status, reviewedBy: actor.id, reviewedAt: new Date(), reviewNote: reviewNote ?? null },
    });
    return ctx.send({ id: promotionId, status });
  },
};
