"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { logoutRequest } from "@/services/auth.service";
import { useStorefront } from "@/context/StorefrontContext";

export function LogoutButton({ redirectTo = "/login" }: { redirectTo?: string }) {
  const router = useRouter();
  const { refreshUser } = useStorefront();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logoutRequest().catch(() => undefined);
      await refreshUser();
      router.push(redirectTo);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="px-4 py-2 rounded-lg border border-hairline bg-white hover:border-burgundy hover:text-burgundy text-xs font-semibold text-espresso inline-flex items-center gap-2 transition-colors cursor-pointer"
    >
      <LogOut className="w-3.5 h-3.5" />
      {loading ? "Signing out..." : "Sign Out"}
    </button>
  );
}
