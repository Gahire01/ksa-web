import Link from "next/link";

export function PortalFooter({ note }: { note?: string }) {
  return (
    <footer className="border-t border-line px-4 py-6 text-center text-xs text-ink-3">
      <p>Kigali Safety Academy</p>
      {note ? <p className="mt-0.5">{note}</p> : null}
      <p className="mt-0.5">
        Kacyiru, Gasabo District, Kigali ·{" "}
        <a href="tel:+250794420003" className="underline-offset-2 hover:text-ink-2 hover:underline">
          +250 794 420 003
        </a>{" "}
        ·{" "}
        <a
          href="mailto:kigalisafetyacademy@gmail.com"
          className="underline-offset-2 hover:text-ink-2 hover:underline"
        >
          kigalisafetyacademy@gmail.com
        </a>
      </p>
      <p className="mt-1 flex flex-wrap items-center justify-center gap-x-1 gap-y-1">
        <span>© {new Date().getFullYear()} Kigali Safety Academy</span>
        <span aria-hidden="true">·</span>
        <Link href="/" className="underline-offset-2 hover:text-ink-2 hover:underline">
          Back to the academy website
        </Link>
      </p>
      <nav aria-label="Legal" className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
        <Link href="/privacy" className="text-ink-3 underline-offset-2 hover:text-ink-2 hover:underline">
          Privacy
        </Link>
        <Link href="/terms" className="text-ink-3 underline-offset-2 hover:text-ink-2 hover:underline">
          Terms
        </Link>
        <Link href="/contact" className="text-ink-3 underline-offset-2 hover:text-ink-2 hover:underline">
          Contact
        </Link>
      </nav>
    </footer>
  );
}
