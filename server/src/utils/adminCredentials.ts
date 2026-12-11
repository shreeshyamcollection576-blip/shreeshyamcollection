import crypto from "node:crypto";
import { env } from "../config/env.js";

export const ADMIN_ACCOUNT_EMAIL = "admin@shreeshyamcollection.in";

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function verifyHardcodedAdminCredentials(
  submittedId: string,
  submittedPassword: string
): boolean {
  const idMatch = crypto.timingSafeEqual(
    sha256Buffer(submittedId.trim()),
    sha256Buffer(env.adminLoginId)
  );
  const passMatch = crypto.timingSafeEqual(
    sha256Buffer(submittedPassword),
    sha256Buffer(env.adminLoginPassword)
  );
  return idMatch && passMatch;
}
