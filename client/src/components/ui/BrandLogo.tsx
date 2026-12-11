import Link from "next/link";

interface BrandLogoProps {
  variant?: "dark" | "light";
  compact?: boolean;
  brandName?: string;
  brandSubname?: string;
}

export function BrandLogo({
  variant = "dark",
  compact = false,
  brandName = "SHREE SHYAM",
  brandSubname = "COLLECTION",
}: BrandLogoProps) {
  const titleColor = variant === "light" ? "text-ivory" : "text-espresso";
  const subColor =
    variant === "light" ? "text-champagne" : "text-burgundy";
  const crestStroke = variant === "light" ? "#D5AD72" : "#641E32";
  const crestAccent = "#D5AD72";

  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 group focus:outline-none"
      aria-label="Shree Shyam Collection Home"
    >
      <svg
        width="38"
        height="38"
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-300 group-hover:scale-105"
        aria-hidden="true"
      >
        <path
          d="M8 38V17C8 9.8 14.3 5 22 5C29.7 5 36 9.8 36 17V38"
          stroke={crestStroke}
          strokeWidth="1.75"
        />
        <rect
          x="12"
          y="10"
          width="20"
          height="24"
          rx="10"
          stroke={crestAccent}
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <text
          x="22"
          y="25.5"
          textAnchor="middle"
          fill={crestStroke}
          fontSize="11"
          fontWeight="700"
          fontFamily="Georgia, serif"
          letterSpacing="0.8"
        >
          SSC
        </text>
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-serif font-semibold tracking-[0.06em] ${
            compact ? "text-base sm:text-lg" : "text-lg sm:text-xl"
          } ${titleColor}`}
        >
          {brandName}
        </span>
        <span
          className={`font-sans text-[9px] sm:text-[10px] font-semibold tracking-[0.28em] mt-1 ${subColor}`}
        >
          {brandSubname}
        </span>
      </div>
    </Link>
  );
}
