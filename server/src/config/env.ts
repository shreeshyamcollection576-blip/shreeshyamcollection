import "dotenv/config";
import { parseEnv } from "@neon/env";
import neonConfig from "./neon.js";

function getDatabaseUrl(): string {
  const { postgres } = parseEnv(neonConfig, ["DATABASE_URL"]);
  return postgres.databaseUrl;
}

export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV ?? "development";
  },
  get isProduction() {
    return (process.env.NODE_ENV ?? "development") === "production";
  },
  get port() {
    return Number(process.env.PORT ?? 5000);
  },
  get clientUrl() {
    return process.env.CLIENT_URL ?? "http://localhost:3000";
  },
  get serverUrl() {
    return process.env.SERVER_URL ?? `http://localhost:${process.env.PORT ?? 5000}`;
  },
  get allowedOrigins(): Set<string> {
    const origins = new Set<string>();
    const candidates = [
      this.clientUrl,
      this.serverUrl,
      process.env.ADMIN_URL ?? "",
      ...(process.env.ALLOWED_ORIGINS ?? "").split(","),
    ];

    for (const raw of candidates) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      try {
        const parsed = new URL(trimmed);
        origins.add(parsed.origin);

        const host = parsed.hostname.toLowerCase();
        const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
        if (host !== "localhost" && !isIp && host.includes(".")) {
          const apex = host.replace(/^(www|admin)\./, "");
          const portSuffix = parsed.port ? `:${parsed.port}` : "";
          origins.add(`${parsed.protocol}//${apex}${portSuffix}`);
          origins.add(`${parsed.protocol}//www.${apex}${portSuffix}`);
          origins.add(`${parsed.protocol}//admin.${apex}${portSuffix}`);
        }
      } catch {
        // Ignore invalid origin entry
      }
    }

    return origins;
  },
  get cookieDomain(): string | undefined {
    const explicit = process.env.COOKIE_DOMAIN?.trim();
    if (explicit) return explicit;
    if (!this.isProduction) return undefined;
    try {
      const host = new URL(this.clientUrl).hostname.toLowerCase();
      const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
      if (host !== "localhost" && !isIp && host.includes(".")) {
        const apex = host.replace(/^(www|admin)\./, "");
        return `.${apex}`;
      }
    } catch {
      return undefined;
    }
    return undefined;
  },
  get databaseUrl() {
    return getDatabaseUrl();
  },
  get authSecret() {
    const secret = process.env.JWT_SECRET || process.env.AUTH_SECRET;
    if (secret && secret.length >= 32) return secret;
    if ((process.env.NODE_ENV ?? "development") === "production") {
      throw new Error(
        "JWT_SECRET / AUTH_SECRET must be set (min 32 chars with mixed characters) in production."
      );
    }
    return "Shr33$hyam!@#9988_D3v#JWt!S3cr3t*2026^Collection";
  },
  get jwtSecret() {
    return this.authSecret;
  },
  get googleClientId() {
    return process.env.GOOGLE_CLIENT_ID ?? "";
  },
  get googleClientSecret() {
    return process.env.GOOGLE_CLIENT_SECRET ?? "";
  },
  get smsProvider() {
    return (process.env.SMS_PROVIDER ?? "console").toLowerCase();
  },
  get blacksmsApiKey() {
    return (process.env.BLACKSMS_API_KEY || process.env.SMS_API_KEY || "").trim();
  },
  get blacksmsSenderId() {
    return process.env.BLACKSMS_SENDER_ID ?? "978";
  },
  get blacksmsRoute() {
    return process.env.BLACKSMS_ROUTE ?? "1";
  },
  get adminLoginId() {
    return process.env.ADMIN_LOGIN_ID ?? "ShreeShyam@121";
  },
  get adminLoginPassword() {
    return process.env.ADMIN_LOGIN_PASSWORD ?? "Shree@233112";
  },
  get awsRegion() {
    return process.env.AWS_REGION ?? "ap-south-1";
  },
  get awsS3Bucket() {
    return process.env.AWS_S3_BUCKET ?? "";
  },
  get awsAccessKeyId() {
    return process.env.AWS_ACCESS_KEY_ID ?? "";
  },
  get awsSecretAccessKey() {
    return process.env.AWS_SECRET_ACCESS_KEY ?? "";
  },
  get awsS3PublicBaseUrl() {
    return (process.env.AWS_S3_PUBLIC_BASE_URL ?? "").replace(/\/+$/, "");
  },
  get awsS3Endpoint() {
    return (process.env.AWS_S3_ENDPOINT ?? "").trim();
  },
  get awsS3ForcePathStyle() {
    return process.env.AWS_S3_FORCE_PATH_STYLE === "true";
  },
  get razorpayKeyId() {
    return process.env.RAZORPAY_KEY_ID ?? "";
  },
  get razorpayKeySecret() {
    return process.env.RAZORPAY_KEY_SECRET ?? "";
  },
  get razorpayWebhookSecret() {
    return process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
  },
};
