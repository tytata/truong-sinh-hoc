// import type { Core } from '@strapi/strapi';
import { getDerivedClassStatus } from "./utils/class-status";

const CLASS_UID = "api::tsh-lophoc.tsh-lophoc";
const STATUS_HISTORY_UID = "api::tsh-class-status.tsh-class-status";

const syncClassStatuses = async (strapi: any) => {
  const classes = await strapi.db.query(CLASS_UID).findMany({
    select: [
      "id",
      "status",
      "active",
      "publishedAt",
      "registration_end",
      "date_end",
      "time_end",
    ],
  });
  for (const item of classes) {
    if (item.status === "closed") continue;
    const nextStatus = getDerivedClassStatus(item);
    if (nextStatus === item.status) continue;
    await strapi.db.query(CLASS_UID).update({
      where: { id: item.id },
      data: {
        status: nextStatus,
        active:
          nextStatus === "published"
            ? true
            : nextStatus === "in_progress" ||
                nextStatus === "completed" ||
                nextStatus === "closed"
              ? false
              : item.active,
      },
    });
    await strapi.db.query(STATUS_HISTORY_UID).create({
      data: {
        class: item.id,
        fromStatus: item.status,
        toStatus: nextStatus,
        reason: "Tự động đồng bộ theo thời hạn đăng ký và thời gian kết thúc.",
        manual: false,
      },
    });
  }
};

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }: { strapi: any }) {
    await syncClassStatuses(strapi);
    const interval = setInterval(() => {
      syncClassStatuses(strapi).catch((error) => {
        strapi.log.error("Không thể đồng bộ trạng thái lớp.", error);
      });
    }, 60 * 1000);
    (strapi as any).__classStatusInterval = interval;
  },
};
