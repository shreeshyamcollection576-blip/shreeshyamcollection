import { Suspense } from "react";
import { requireServerAdmin } from "@/lib/server-auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

async function AdminContent() {
  const admin = await requireServerAdmin();
  return <AdminDashboardClient admin={admin} />;
}

export default function AdminDashboardPage() {
  return (
    <section className="min-h-screen w-full bg-ivory">
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-ivory animate-pulse" />
        }
      >
        <AdminContent />
      </Suspense>
    </section>
  );
}
