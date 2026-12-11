import type { Request, Response } from "express";
import { prisma } from "../config/prisma.js";

export async function getHealth(_req: Request, res: Response): Promise<void> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const [categories, products] = await Promise.all([
      prisma.category.count(),
      prisma.product.count(),
    ]);

    res.json({
      ok: true,
      service: "shree-shyam-express-api",
      database: "neon-postgres",
      branch: process.env.NEON_BRANCH ?? "production",
      categories,
      products,
    });
  } catch (error) {
    console.error("[Health Check Error]", error);
    res.status(500).json({ ok: false, error: "Database health check failed." });
  }
}
