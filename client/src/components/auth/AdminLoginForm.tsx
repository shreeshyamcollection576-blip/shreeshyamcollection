"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { ApiError } from "@/services/apiClient";
import { adminLoginRequest } from "@/services/auth.service";

const ADMIN_URL_ERRORS: Record<string, string> = {
  forbidden: "Admin privileges are required to access the Admin Dashboard.",
  use_password:
    "Admin accounts must sign in with Admin ID and Password on this page.",
};

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");

  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError ? ADMIN_URL_ERRORS[urlError] ?? "Unauthorized access." : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await adminLoginRequest({ adminId, password });
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Network error while signing in."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-2xl border border-hairline shadow-xl overflow-hidden">
      <div className="px-7 py-6 bg-espresso text-ivory border-b border-champagne/30">
        <div className="flex items-center gap-2 text-champagne text-[11px] font-bold uppercase tracking-[0.22em] mb-1.5">
          <Lock className="w-3.5 h-3.5" />
          ADMIN CONTROL CENTRE
        </div>
        <h1 className="font-serif text-2xl font-semibold text-white">
          Administrator Sign In
        </h1>
        <p className="text-xs text-ivory/80 mt-1">
          Single-operator access with exclusive active session lock.
        </p>
      </div>

      <div className="p-7 space-y-5">
        {error && (
          <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs font-medium leading-relaxed">
            {error}
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-ivory border border-champagne/50 text-espresso text-xs flex items-start gap-2.5">
          <UserCheck className="w-4 h-4 text-burgundy shrink-0 mt-0.5" />
          <span>
            <strong>Single Active Session:</strong> Signing in here
            automatically logs out any other browser or device using the admin
            account.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-id"
              className="block text-xs font-semibold uppercase tracking-wider text-espresso mb-1.5"
            >
              Admin ID
            </label>
            <input
              id="admin-id"
              type="text"
              required
              autoComplete="username"
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder="Enter Admin ID"
              className="w-full px-4 py-3 rounded-xl border border-hairline bg-ivory/40 text-sm text-espresso placeholder:text-muted/60 focus:outline-none focus:border-burgundy focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-espresso mb-1.5"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Password"
                className="w-full px-4 py-3 pr-11 rounded-xl border border-hairline bg-ivory/40 text-sm text-espresso placeholder:text-muted/60 focus:outline-none focus:border-burgundy focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 text-muted hover:text-espresso p-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl btn-burgundy disabled:opacity-60 text-xs font-semibold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            {loading ? "Signing In..." : "Sign In to Admin Panel"}
          </button>
        </form>

        <div className="pt-3 border-t border-hairline flex items-center justify-between text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-success" />
            1-Person Session Lock
          </span>
          <Link href="/login" className="hover:text-burgundy underline">
            Customer Login
          </Link>
        </div>
      </div>
    </div>
  );
}
