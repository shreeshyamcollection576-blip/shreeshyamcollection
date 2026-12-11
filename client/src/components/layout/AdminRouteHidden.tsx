"use client";

import { usePathname } from "next/navigation";

export function AdminRouteHidden({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin") {
    return null;
  }
  return <>{children}</>;
}
