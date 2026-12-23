const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_SECRET must be configured.");
}

export default {
  "users-permissions": {
    config: {
      jwtSecret,
    },
  },
  email: {
    config: {
      provider: "nodemailer",
      providerOptions: {
        host: process.env.SMTP_HOST || "localhost",
        port: Number(process.env.SMTP_PORT || 1025),
        secure: process.env.SMTP_SECURE === "true",
        ...(process.env.SMTP_USERNAME && process.env.SMTP_PASSWORD
          ? {
              auth: {
                user: process.env.SMTP_USERNAME,
                pass: process.env.SMTP_PASSWORD,
              },
            }
          : {}),
      },
      settings: {
        defaultFrom: process.env.EMAIL_DEFAULT_FROM || "no-reply@truongsinhhoc.vn",
        defaultReplyTo:
          process.env.EMAIL_DEFAULT_REPLY_TO || "no-reply@truongsinhhoc.vn",
      },
    },
  },
};