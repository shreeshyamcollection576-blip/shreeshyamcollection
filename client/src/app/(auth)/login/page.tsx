import { Suspense } from "react";
import { LoginFlow } from "@/components/auth/LoginFlow";

export default function LoginPage() {
  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="max-w-md mx-auto h-96 rounded-2xl bg-white border border-hairline animate-pulse" />
        }
      >
        <LoginFlow />
      </Suspense>
    </section>
  );
}
