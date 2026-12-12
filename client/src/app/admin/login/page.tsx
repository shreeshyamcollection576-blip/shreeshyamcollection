import { Suspense } from "react";
import { AdminLoginForm } from "@/components/auth/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <section className="min-h-screen flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <Suspense
          fallback={
            <div className="w-full h-96 rounded-2xl bg-white border border-hairline animate-pulse" />
          }
        >
          <AdminLoginForm />
        </Suspense>
      </div>
    </section>
  );
}
