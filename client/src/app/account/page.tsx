import { Suspense } from "react";
import {
  getServerCustomerAccountData,
  requireServerUser,
} from "@/lib/server-auth";
import { fetchProductsFromApi } from "@/services/catalog.service";
import { AccountDashboardClient } from "@/components/account/AccountDashboardClient";

async function AccountContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ linked?: string; error?: string }>;
}) {
  const user = await requireServerUser("/login?redirect=/account");
  const [accountData, allProducts, sp] = await Promise.all([
    getServerCustomerAccountData(),
    fetchProductsFromApi(),
    searchParamsPromise,
  ]);

  return (
    <AccountDashboardClient
      user={user}
      orders={accountData.orders}
      addresses={accountData.addresses}
      recentlyViewed={accountData.recentlyViewed}
      recommendations={accountData.recommendations}
      allProducts={allProducts}
      linkedBanner={sp.linked === "google" ? "Google account & verified email linked!" : null}
      urlError={sp.error ?? null}
    />
  );
}

export default function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ linked?: string; error?: string }>;
}) {
  return (
    <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="max-w-5xl mx-auto h-64 rounded-2xl bg-white border border-hairline animate-pulse" />
        }
      >
        <AccountContent searchParamsPromise={searchParams} />
      </Suspense>
    </section>
  );
}
