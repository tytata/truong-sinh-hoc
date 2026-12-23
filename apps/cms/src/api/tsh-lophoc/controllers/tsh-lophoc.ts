import { factories } from "@strapi/strapi";
import { jwtCheck } from "../../../middlewares/jwt-check";

export default factories.createCoreController(
  "api::tsh-lophoc.tsh-lophoc",
  ({ strapi }) => ({
    async find(ctx) {
      await jwtCheck(ctx, async () => {});

      const { active, meditationtype } = ctx.query;
      if (active !== undefined) {
        if (!ctx.query.filters || typeof ctx.query.filters !== "object") {
          ctx.query.filters = {};
        }
        (ctx.query.filters as { active?: boolean }).active = active === "true";
      }

      if (ctx.query.filters && typeof meditationtype === "string") {
        (ctx.query.filters as { meditationtype?: string }).meditationtype =
          meditationtype;
      }

      const { data } = await super.find(ctx);
      return data.map((item) => {
        const {
          meeting_link,
          meeting_id,
          meeting_passcode,
          meeting_desc,
          ...publicClass
        } = item;
        return publicClass;
      });
    },
    async findOne(ctx) {
      await jwtCheck(ctx, async () => {});
      const { id } = ctx.params;
      const item = await strapi.db
        .query("api::tsh-lophoc.tsh-lophoc")
        .findOne({ where: { id } });
      if (!item) return ctx.notFound("Không tìm thấy lớp.");
      const {
        meeting_link,
        meeting_id,
        meeting_passcode,
        meeting_desc,
        ...publicClass
      } = item;
      return ctx.send({ data: publicClass });
    },
  }),
);
