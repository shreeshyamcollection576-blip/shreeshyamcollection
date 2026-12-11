import { Suspense } from "react";
import { AdminLoginForm } from "@/components/auth/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="max-w-md mx-auto h-96 rounded-2xl bg-white border border-hairline animate-pulse" />
        }
      >
        <AdminLoginForm />
      </Suspense>
    </section>
  );
}
