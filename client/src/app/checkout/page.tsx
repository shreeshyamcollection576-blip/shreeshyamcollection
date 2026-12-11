import { Suspense } from "react";
import {
  getServerCustomerAccountData,
  requireServerUser,
} from "@/lib/server-auth";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

async function AuthenticatedCheckout() {
  const user = await requireServerUser("/login?redirect=/checkout");
  const { addresses } = await getServerCustomerAccountData();
  return <CheckoutClient user={user} savedAddresses={addresses} />;
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="h-96 rounded-2xl bg-white border border-hairline animate-pulse" />
        </div>
      }
    >
      <AuthenticatedCheckout />
    </Suspense>
  );
}
