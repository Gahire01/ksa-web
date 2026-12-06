import * as React from "react";
import {
  BadgeCheckIcon,
  CalendarIcon,
  GraduationCapIcon,
  PhoneIcon,
  ShieldCheckIcon,
  ShieldXIcon,
} from "lucide-react";

import { AvatarInitials } from "@/components/verify/AvatarInitials";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/certificates/format";
import type { PublicCertificate } from "@/lib/certificates/types";

const STATUS_COPY: Record<
  PublicCertificate["status"],
  {
    heading: string;
    body: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: string;
    border: string;
  }
> = {
  VALID: {
    heading: "Certificate verified",
    body: "This certificate matches an official Kigali Safety Academy record.",
    icon: ShieldCheckIcon,
    tone: "text-green",
    border: "border-green",
  },
  REVOKED: {
    heading: "Revoked certificate",
    body: "This certificate was revoked by the academy. Treat it as invalid and contact us for details.",
    icon: ShieldXIcon,
    tone: "text-red",
    border: "border-red",
  },
};

export function CertificateResult({ cert }: { cert: PublicCertificate }) {
  const copy = STATUS_COPY[cert.status];
  const Icon = copy.icon;

  return (
    <Card className={copy.border}>
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <span
            className={`flex size-12 shrink-0 items-center justify-center rounded-full bg-paper ${copy.tone}`}
            aria-hidden
          >
            <Icon className="size-6" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-ink">{copy.heading}</h2>
            <p className="mt-1 text-sm text-ink-2">{copy.body}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-paper px-4 py-4">
          <AvatarInitials name={cert.traineeName} />
          <div className="min-w-0 flex-1">
            <p className="break-words text-base font-semibold text-ink">{cert.traineeName}</p>
            <p className="mt-0.5 text-xs text-ink-2">Certificate no. {cert.studentNumber}</p>
          </div>
          <Badge variant="outline" className="shrink-0">
            {cert.status === "REVOKED" ? "Revoked" : "Authentic"}
          </Badge>
        </div>

        {cert.status === "VALID" && cert.trainingCompletion === "UNCONFIRMED" && (
          <p className="rounded-lg border border-line bg-paper px-4 py-3 text-sm text-ink-2">
            Training completion is pending confirmation by the academy.
          </p>
        )}

        <dl className="grid gap-4 sm:grid-cols-2">
          <Detail
            icon={<GraduationCapIcon className="size-4" />}
            label="Course"
            value={cert.courseName}
            sub={cert.courseCode}
          />
          <Detail
            icon={<CalendarIcon className="size-4" />}
            label="Issue date"
            value={formatDate(cert.issuedAt)}
          />
          <Detail
            icon={<BadgeCheckIcon className="size-4" />}
            label="Duration"
            value={cert.duration}
          />
          {cert.topics.length > 0 ? (
            <div className="sm:col-span-2">
              <Detail icon={<GraduationCapIcon className="size-4" />} label="Course topics" value="">
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {cert.topics.map((topic) => (
                    <span
                      key={topic}
                      className="inline-block rounded-md border border-line bg-paper px-2 py-0.5 text-xs text-ink-2"
                    >
                      {topic}
                    </span>
                  ))}
                </dd>
              </Detail>
            </div>
          ) : null}
          <Detail
            icon={<GraduationCapIcon className="size-4" />}
            label="Trainer"
            value={cert.trainerName}
            sub={`${cert.trainerTitle}, Kigali Safety Academy`}
          />
          <Detail
            icon={<ShieldCheckIcon className="size-4" />}
            label="Signed by"
            value={cert.signerName}
            sub={`${cert.signerTitle}, Kigali Safety Academy`}
          />
        </dl>

        {cert.status === "REVOKED" && cert.revokedReason ? (
          <div className="space-y-1 rounded-lg bg-red-bg px-3 py-2 text-sm text-red">
            <p className="font-medium">Revocation reason</p>
            <p>{cert.revokedReason}</p>
            {cert.revokedAt ? (
              <p className="text-xs opacity-80">Revoked {formatDate(cert.revokedAt)}</p>
            ) : null}
          </div>
        ) : null}

        <details className="border-t border-line pt-4 text-xs text-ink-2">
          <summary className="cursor-pointer font-medium">Technical verification details</summary>
          <p className="mt-2 break-all font-mono">SHA-256 {cert.contentHash}</p>
        </details>

        <div className="flex items-center gap-2.5 rounded-lg border border-line bg-paper px-4 py-3 text-sm">
          <PhoneIcon className="size-4 shrink-0 text-ink-3" aria-hidden />
          <div className="min-w-0">
            <p className="text-ink-2">Need further verification? Contact Kigali Safety Academy.</p>
            <a
              href="tel:+250794420003"
              className="font-semibold text-orange-d underline underline-offset-2 hover:text-orange-stronger"
            >
              +250 794 420 003
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function CertificateNotFound({ title = "Invalid certificate", message }: { title?: string; message?: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
        <span
          className="flex size-12 items-center justify-center rounded-full bg-red-bg text-red"
          aria-hidden
        >
          <ShieldXIcon className="size-6" />
        </span>
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-sm text-ink-2">
            {message ??
              "The academy has no record for this verification link. Check for typing mistakes or contact the academy if you believe the certificate is genuine."}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function Detail({
  icon,
  label,
  value,
  sub,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-ink-3" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] font-semibold tracking-wider text-ink-2 uppercase">{label}</dt>
        {value ? <dd className="text-sm font-medium text-ink break-words">{value}</dd> : null}
        {sub ? <dd className="text-xs text-ink-3 break-words">{sub}</dd> : null}
        {children}
      </div>
    </div>
  );
}
