"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { CheckCircle2, CloudUpload, Loader2 } from "lucide-react";
import { adminApi } from "@/services/admin.service";
import { BOUTIQUE_IMAGE_OPTIONS } from "./imageOptions";

interface S3ImageUploadFieldProps {
  label?: string;
  value: string;
  folder?: "products" | "categories" | "banners";
  onChange: (nextUrl: string) => void;
  onNotify?: (msg: string, isError?: boolean) => void;
}

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

export function S3ImageUploadField({
  label = "Image",
  value,
  folder = "products",
  onChange,
  onNotify,
}: S3ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME.has(file.type)) {
      const msg = "Please choose a JPG, PNG, WebP, or AVIF image.";
      setStatusNote(msg);
      onNotify?.(msg, true);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      const msg = "Image must be under 10 MB.";
      setStatusNote(msg);
      onNotify?.(msg, true);
      return;
    }

    setUploading(true);
    setStatusNote(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const uploaded = await adminApi.uploadMediaToS3({
        fileName: file.name,
        contentType: file.type,
        dataBase64,
        folder,
      });
      onChange(uploaded.url);
      setStatusNote(`Uploaded to S3: ${uploaded.key}`);
      onNotify?.(`Uploaded image to S3 bucket (${uploaded.key})`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "S3 upload failed.";
      setStatusNote(msg);
      onNotify?.(msg, true);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-espresso">
          {label}
        </label>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-espresso text-champagne hover:bg-burgundy hover:text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <CloudUpload className="w-3.5 h-3.5" />
          )}
          {uploading ? "Uploading to S3..." : "Upload to S3"}
        </button>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="relative w-12 h-14 rounded-lg overflow-hidden bg-ivory border border-hairline shrink-0">
          {value ? (
            <Image
              src={value}
              alt="Preview"
              fill
              unoptimized
              className="object-cover"
            />
          ) : null}
        </div>
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            value={
              BOUTIQUE_IMAGE_OPTIONS.some((o) => o.url === value) ? value : ""
            }
            onChange={(e) => {
              if (e.target.value) onChange(e.target.value);
            }}
            className="px-2.5 py-2 rounded-xl border border-hairline text-xs bg-white"
          >
            <option value="">-- Local / S3 Custom URL --</option>
            {BOUTIQUE_IMAGE_OPTIONS.map((opt) => (
              <option key={opt.url} value={opt.url}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://bucket.s3.ap-south-1.amazonaws.com/..."
            className="px-3 py-2 rounded-xl border border-hairline text-xs bg-white"
          />
        </div>
      </div>

      {statusNote && (
        <p className="text-[11px] text-emerald-700 flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{statusNote}</span>
        </p>
      )}
    </div>
  );
}
