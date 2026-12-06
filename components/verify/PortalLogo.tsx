import Image from "next/image";
import Link from "next/link";

export function PortalLogo({ href }: { href?: string }) {
  const badge = (
    <Image
      src="/assets/ksa-portal-logo.png"
      alt="Kigali Safety Academy"
      width={36}
      height={36}
      className="size-9 shrink-0 rounded-[10px]"
    />
  );
  const wordmark = (
    <span className="font-display text-[13px] leading-tight font-semibold tracking-tight text-ink">
      Kigali Safety
      <br />
      Academy
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label="Kigali Safety Academy — certificate verification"
        className="inline-flex items-center gap-2.5 rounded-lg focus-visible:ring-2 focus-visible:ring-orange focus-visible:outline-none"
      >
        {badge}
        {wordmark}
      </Link>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5">
      {badge}
      {wordmark}
    </span>
  );
}
