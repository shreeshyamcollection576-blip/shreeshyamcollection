import { Quote, Star } from "lucide-react";
import { CUSTOMER_REVIEWS } from "@/data/mockCatalog";
import { SectionHeader } from "@/components/ui/SectionHeader";

export function CustomerReviewsSection() {
  return (
    <section
      id="customer-reviews"
      className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20"
    >
      <SectionHeader
        eyebrow="LOVED ACROSS INDIA"
        title="Customer Reviews"
        subtitle="Rated 4.9/5 by 10,000+ women celebrating with Shree Shyam Collection"
        align="center"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {CUSTOMER_REVIEWS.map((review) => (
          <article
            key={review.id}
            className="card-surface p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-3.5 h-3.5 fill-champagne text-champagne"
                    />
                  ))}
                </div>
                <Quote className="w-4 h-4 text-champagne" />
              </div>

              <p className="text-xs sm:text-sm text-ink/90 leading-relaxed">
                &ldquo;{review.quote}&rdquo;
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-hairline">
              <p className="text-sm font-semibold text-espresso">
                {review.name}{" "}
                <span className="text-xs font-normal text-muted">
                  · {review.city}
                </span>
              </p>
              <p className="text-[11px] text-burgundy font-medium mt-0.5 truncate">
                {review.productName}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
