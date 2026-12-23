import { jwtCheck } from "../../../middlewares/jwt-check";

export default {
  routes: [
    {
      method: "POST",
      path: "/auth/register",
      handler: "auth.register",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/auth/bootstrap-admin",
      handler: "auth.bootstrapAdmin",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/auth/login",
      handler: "auth.login",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/auth/password-reset/request",
      handler: "auth.requestPasswordReset",
      config: {
        auth: false,
        middlewares: ["plugin::users-permissions.rateLimit"],
      },
    },
    {
      method: "POST",
      path: "/auth/password-reset/confirm",
      handler: "auth.confirmPasswordReset",
      config: {
        auth: false,
        middlewares: ["plugin::users-permissions.rateLimit"],
      },
    },
    {
      method: "POST",
      path: "/auth/change-initial-password",
      handler: "auth.changeInitialPassword",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/auth/converter/verify",
      handler: "auth.verifyConverterAccess",
      config: { auth: false },
    },
    {
      method: "POST",
      path: "/auth/logout",
      handler: "auth.logout",
      config: { auth: false },
    },
    {
      method: "GET",
      path: "/protected",
      handler: "auth.protected",
      config: {
        middlewares: [jwtCheck],
      },
    },
    {
      method: "PUT",
      path: "/auth/update-profile",
      handler: "auth.updateProfile",
      config: {
        auth: false,
        middlewares: [jwtCheck],
      },
    },
    {
      method: "GET",
      path: "/auth/info",
      handler: "auth.getUserInfo",
      config: {
        auth: false,
        middlewares: [jwtCheck],
        policies: [],
      },
    },
  ],
};
