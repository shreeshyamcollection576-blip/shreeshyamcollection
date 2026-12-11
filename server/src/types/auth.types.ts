import type { Request } from "express";
import type { UserRole } from "../generated/prisma/client.js";

export interface AuthUserSummary {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  image: string | null;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUserSummary;
}
