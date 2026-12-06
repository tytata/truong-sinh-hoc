import { jwtCheck } from "../../../middlewares/jwt-check";

const authenticated = {
  auth: false,
  middlewares: [jwtCheck],
};

export default {
  routes: [
    { method: "GET", path: "/portal/classes", handler: "portal.listClasses", config: authenticated },
    { method: "POST", path: "/portal/classes", handler: "portal.createClass", config: authenticated },
    { method: "PUT", path: "/portal/classes/:classId", handler: "portal.updateClass", config: authenticated },
    { method: "DELETE", path: "/portal/classes/:classId", handler: "portal.deleteClass", config: authenticated },
    { method: "POST", path: "/portal/classes/:classId/enroll", handler: "portal.enroll", config: authenticated },
    { method: "GET", path: "/portal/classes/:classId/join-info", handler: "portal.getJoinInfo", config: authenticated },
    { method: "GET", path: "/portal/hoa-truong", handler: "portal.getHoaTruong", config: authenticated },
    { method: "GET", path: "/portal/announcements/public", handler: "portal.listPublicAnnouncements", config: { auth: false } },
    { method: "GET", path: "/portal/announcements", handler: "portal.listAnnouncements", config: authenticated },
    { method: "POST", path: "/portal/announcements", handler: "portal.createAnnouncement", config: authenticated },
    { method: "POST", path: "/portal/announcements/:announcementId/read", handler: "portal.markAnnouncementRead", config: authenticated },
    { method: "GET", path: "/portal/users", handler: "portal.listUsers", config: authenticated },
    { method: "PUT", path: "/portal/users/:userId/role", handler: "portal.updateUserRole", config: authenticated },
    { method: "PUT", path: "/portal/users/:userId/reset-password", handler: "portal.resetUserPassword", config: authenticated },
    { method: "GET", path: "/portal/enrollments", handler: "portal.listEnrollments", config: authenticated },
    { method: "PUT", path: "/portal/enrollments/:enrollmentId/review", handler: "portal.reviewEnrollment", config: authenticated },
    { method: "POST", path: "/portal/classes/:classId/attendance", handler: "portal.recordAttendance", config: authenticated },
    { method: "GET", path: "/portal/promotions", handler: "portal.listPromotions", config: authenticated },
    { method: "POST", path: "/portal/students/:studentId/promotions", handler: "portal.requestPromotion", config: authenticated },
    { method: "PUT", path: "/portal/promotions/:promotionId/review", handler: "portal.reviewPromotion", config: authenticated },
  ],
};
