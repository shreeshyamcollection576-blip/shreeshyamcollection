"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  Check,
  CloudUpload,
  Copy,
  Database,
  HardDriveUpload,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  adminApi,
  type AdminS3Object,
  type AdminS3Status,
} from "@/services/admin.service";
import { S3ImageUploadField } from "./S3ImageUploadField";

export function AdminMediaS3Panel({
  onRefresh,
  onNotify,
}: {
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [status, setStatus] = useState<AdminS3Status | null>(null);
  const [objects, setObjects] = useState<AdminS3Object[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [folder, setFolder] = useState<"products" | "categories" | "banners">(
    "products"
  );
  const [uploadedPreview, setUploadedPreview] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchMedia = useCallback(async () => {
    const [st, list] = await Promise.all([
      adminApi.getMediaStatus(),
      adminApi.listS3Media(),
    ]);
    return { st, list };
  }, []);

  const reloadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const { st, list } = await fetchMedia();
      setStatus(st);
      setObjects(list.objects);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Could not inspect S3 bucket",
        true
      );
    } finally {
      setLoading(false);
    }
  }, [fetchMedia, onNotify]);

  useEffect(() => {
    let active = true;
    fetchMedia()
      .then(({ st, list }) => {
        if (!active) return;
        setStatus(st);
        setObjects(list.objects);
      })
      .catch((err) => {
        if (active) {
          onNotify(
            err instanceof Error ? err.message : "Could not inspect S3 bucket",
            true
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchMedia, onNotify]);

  const handleSyncLocal = async () => {
    setSyncing(true);
    try {
      const res = await adminApi.syncLocalImagesToS3();
      onNotify(
        `Synced ${res.uploadedCount} images to S3 and updated ${res.updatedDbRefs} DB records!`
      );
      await Promise.all([reloadMedia(), onRefresh()]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Sync failed", true);
    } finally {
      setSyncing(false);
    }
  };

  const handleCopy = async (key: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
      onNotify("Copied S3 URL to clipboard");
    } catch {
      onNotify("Clipboard copy blocked by browser", true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Bucket Status Banner */}
      <div className="card-surface p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CloudUpload className="w-5 h-5 text-burgundy" />
            <h2 className="font-serif text-lg font-semibold text-espresso">
              AWS S3 Bucket Image Storage
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                status?.configured
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              {status?.configured ? "Connected" : "Awaiting Credentials"}
            </span>
          </div>
          {status?.configured ? (
            <p className="text-xs text-muted">
              Bucket: <strong className="text-espresso">{status.bucket}</strong>{" "}
              · Region: <strong className="text-espresso">{status.region}</strong>
            </p>
          ) : (
            <p className="text-xs text-muted">
              Add <code className="text-burgundy">AWS_S3_BUCKET</code>,{" "}
              <code className="text-burgundy">AWS_REGION</code>,{" "}
              <code className="text-burgundy">AWS_ACCESS_KEY_ID</code>, and{" "}
              <code className="text-burgundy">AWS_SECRET_ACCESS_KEY</code> in{" "}
              <code className="text-espresso">server/.env</code> and restart the backend server.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void reloadMedia()}
            className="px-3.5 py-2 rounded-xl border border-hairline bg-white hover:bg-ivory text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Bucket
          </button>
          <button
            type="button"
            disabled={!status?.configured || syncing}
            onClick={() => void handleSyncLocal()}
            className="px-4 py-2 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <HardDriveUpload className="w-4 h-4" />
            {syncing ? "Syncing to S3..." : "Sync Local Images to S3"}
          </button>
        </div>
      </div>

      {/* Upload Box */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-base font-semibold text-espresso">
              Upload New Image Directly to S3
            </h3>
            <p className="text-xs text-muted">
              Uploaded images immediately get a public S3 URL ready for Products, Banners, and Categories.
            </p>
          </div>
          <select
            value={folder}
            onChange={(e) =>
              setFolder(
                e.target.value as "products" | "categories" | "banners"
              )
            }
            className="px-3 py-2 rounded-xl border border-hairline text-xs bg-white"
          >
            <option value="products">Folder: products/</option>
            <option value="categories">Folder: categories/</option>
            <option value="banners">Folder: banners/</option>
          </select>
        </div>

        <S3ImageUploadField
          label="Choose Image File or Paste S3 URL"
          value={uploadedPreview}
          folder={folder}
          onChange={(url) => {
            setUploadedPreview(url);
            void reloadMedia();
          }}
          onNotify={onNotify}
        />
      </div>

      {/* S3 Objects Grid */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-base font-semibold text-espresso inline-flex items-center gap-2">
            <Database className="w-4 h-4 text-burgundy" />
            S3 Bucket Media Gallery ({objects.length})
          </h3>
        </div>

        {objects.length === 0 ? (
          <p className="text-xs text-muted py-4">
            {status?.configured
              ? 'No objects found in this S3 bucket yet. Click "Sync Local Images to S3" or upload a photo above.'
              : "Configure AWS S3 credentials in server/.env to browse and upload bucket images."}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
            {objects.map((obj) => (
              <div
                key={obj.key}
                className="rounded-xl border border-hairline bg-ivory overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[3/4] bg-white">
                  <Image
                    src={obj.url}
                    alt={obj.key}
                    fill
                    unoptimized
                    className="object-cover object-top"
                  />
                </div>
                <div className="p-2.5 space-y-2 text-[11px]">
                  <p className="font-semibold text-espresso truncate" title={obj.key}>
                    {obj.key}
                  </p>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => void handleCopy(obj.key, obj.url)}
                      className="px-2 py-1 rounded bg-white border border-hairline text-espresso hover:border-burgundy inline-flex items-center gap-1 font-medium cursor-pointer"
                    >
                      {copiedKey === obj.key ? (
                        <Check className="w-3 h-3 text-emerald-700" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      Copy URL
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminApi.deleteS3Media(obj.key);
                        onNotify(`Deleted ${obj.key}`);
                        await reloadMedia();
                      }}
                      className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      title="Delete from S3"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
