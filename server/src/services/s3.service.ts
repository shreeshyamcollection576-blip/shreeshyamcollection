import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

const ALLOWED_IMAGE_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

export function isS3Configured(): boolean {
  return Boolean(
    env.awsS3Bucket.trim() &&
      env.awsAccessKeyId.trim() &&
      env.awsSecretAccessKey.trim()
  );
}

export function buildS3PublicUrl(key: string): string {
  const cleanKey = key.replace(/^\/+/, "");
  if (env.awsS3PublicBaseUrl) {
    return `${env.awsS3PublicBaseUrl}/${cleanKey}`;
  }
  if (env.awsS3Endpoint) {
    return `${env.awsS3Endpoint.replace(/\/+$/, "")}/${env.awsS3Bucket}/${cleanKey}`;
  }
  return `https://${env.awsS3Bucket}.s3.${env.awsRegion}.amazonaws.com/${cleanKey}`;
}

function getS3Client(): S3Client {
  if (!isS3Configured()) {
    throw new Error(
      "AWS S3 is not configured. Set AWS_S3_BUCKET, AWS_REGION, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY in server/.env."
    );
  }

  return new S3Client({
    region: env.awsRegion,
    ...(env.awsS3Endpoint ? { endpoint: env.awsS3Endpoint } : {}),
    forcePathStyle: env.awsS3ForcePathStyle,
    credentials: {
      accessKeyId: env.awsAccessKeyId,
      secretAccessKey: env.awsSecretAccessKey,
    },
  });
}

function sanitizeFolder(folder?: string): string {
  const cleaned = (folder ?? "products").toLowerCase().replace(/[^a-z0-9-_]/g, "");
  return cleaned || "products";
}

function sanitizeBaseName(fileName: string): string {
  const parsed = path.parse(fileName);
  const slug = parsed.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "image";
}

export function getS3Status() {
  return {
    configured: isS3Configured(),
    bucket: env.awsS3Bucket || null,
    region: env.awsRegion,
    publicBaseUrl: isS3Configured() ? buildS3PublicUrl("") : null,
  };
}

export async function uploadImageToS3(input: {
  fileName: string;
  contentType: string;
  dataBase64: string;
  folder?: string;
  adminEmail: string;
}) {
  const ext = ALLOWED_IMAGE_MIME.get(input.contentType.toLowerCase());
  if (!ext) {
    throw new Error(
      "Unsupported image type. Allowed formats: JPG, PNG, WebP, AVIF."
    );
  }

  const cleanBase64 = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(cleanBase64, "base64");
  if (buffer.length === 0) {
    throw new Error("Empty image payload.");
  }
  if (buffer.length > 10 * 1024 * 1024) {
    throw new Error("Image exceeds 10 MB upload limit.");
  }

  const client = getS3Client();
  const folder = sanitizeFolder(input.folder);
  const baseName = sanitizeBaseName(input.fileName);
  const uniqueSuffix = crypto.randomBytes(4).toString("hex");
  const key = `${folder}/${baseName}-${uniqueSuffix}.${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: env.awsS3Bucket,
      Key: key,
      Body: buffer,
      ContentType: input.contentType,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  const url = buildS3PublicUrl(key);
  await prisma.adminAuditLog.create({
    data: {
      adminEmail: input.adminEmail,
      action: "UPLOAD",
      entity: "S3Media",
      entityId: key,
      summary: `Uploaded image "${key}" to S3 bucket ${env.awsS3Bucket}`,
    },
  });

  return {
    key,
    url,
    bucket: env.awsS3Bucket,
    region: env.awsRegion,
    bytes: buffer.length,
  };
}

export async function createS3PresignedUpload(input: {
  fileName: string;
  contentType: string;
  folder?: string;
}) {
  const ext = ALLOWED_IMAGE_MIME.get(input.contentType.toLowerCase());
  if (!ext) {
    throw new Error("Unsupported image type.");
  }

  const client = getS3Client();
  const folder = sanitizeFolder(input.folder);
  const baseName = sanitizeBaseName(input.fileName);
  const key = `${folder}/${baseName}-${crypto.randomBytes(4).toString("hex")}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: env.awsS3Bucket,
    Key: key,
    ContentType: input.contentType,
    CacheControl: "public, max-age=31536000, immutable",
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
  return {
    uploadUrl,
    key,
    publicUrl: buildS3PublicUrl(key),
  };
}

export async function listS3Objects(prefix?: string) {
  if (!isS3Configured()) {
    return { configured: false, objects: [] };
  }

  const client = getS3Client();
  const res = await client.send(
    new ListObjectsV2Command({
      Bucket: env.awsS3Bucket,
      Prefix: prefix?.trim() || undefined,
      MaxKeys: 120,
    })
  );

  const objects = (res.Contents ?? [])
    .filter((obj) => Boolean(obj.Key))
    .map((obj) => ({
      key: obj.Key as string,
      url: buildS3PublicUrl(obj.Key as string),
      size: obj.Size ?? 0,
      lastModified: obj.LastModified?.toISOString() ?? null,
    }));

  return { configured: true, objects };
}

export async function deleteS3Object(key: string, adminEmail: string) {
  const cleanKey = key.trim().replace(/^\/+/, "");
  if (!cleanKey) {
    throw new Error("Object key is required.");
  }

  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: env.awsS3Bucket,
      Key: cleanKey,
    })
  );

  await prisma.adminAuditLog.create({
    data: {
      adminEmail,
      action: "DELETE",
      entity: "S3Media",
      entityId: cleanKey,
      summary: `Deleted S3 object "${cleanKey}"`,
    },
  });

  return { deleted: true, key: cleanKey };
}

export async function syncLocalImagesToS3(adminEmail: string) {
  const client = getS3Client();
  const candidates = [
    path.resolve(process.cwd(), "../client/public/images"),
    path.resolve(process.cwd(), "client/public/images"),
  ];

  let imagesDir: string | null = null;
  for (const dir of candidates) {
    try {
      const stat = await fs.stat(dir);
      if (stat.isDirectory()) {
        imagesDir = dir;
        break;
      }
    } catch {
      // try next path
    }
  }

  if (!imagesDir) {
    throw new Error("Could not locate client/public/images directory.");
  }

  const entries = await fs.readdir(imagesDir);
  const imageFiles = entries.filter((f) => /\.(jpg|jpeg|png|webp|avif)$/i.test(f));

  let uploadedCount = 0;
  let updatedDbRefs = 0;

  for (const fileName of imageFiles) {
    const filePath = path.join(imagesDir, fileName);
    const buffer = await fs.readFile(filePath);
    const ext = path.extname(fileName).toLowerCase();
    const contentType =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
        ? "image/webp"
        : ext === ".avif"
        ? "image/avif"
        : "image/jpeg";

    const key = `boutique/${fileName}`;
    await client.send(
      new PutObjectCommand({
        Bucket: env.awsS3Bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    uploadedCount += 1;

    const s3Url = buildS3PublicUrl(key);
    const localPath = `/images/${fileName}`;

    const [pRes, cRes, bRes] = await Promise.all([
      prisma.productImage.updateMany({
        where: { url: localPath },
        data: { url: s3Url, publicId: key },
      }),
      prisma.category.updateMany({
        where: { imageUrl: localPath },
        data: { imageUrl: s3Url },
      }),
      prisma.banner.updateMany({
        where: { imageUrl: localPath },
        data: { imageUrl: s3Url, imagePublicId: key },
      }),
    ]);

    updatedDbRefs += pRes.count + cRes.count + bRes.count;
  }

  await prisma.adminAuditLog.create({
    data: {
      adminEmail,
      action: "SYNC",
      entity: "S3Media",
      entityId: env.awsS3Bucket,
      summary: `Synced ${uploadedCount} local images to S3 (${updatedDbRefs} DB records updated)`,
    },
  });

  return { uploadedCount, updatedDbRefs };
}
