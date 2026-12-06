"use client";

import * as React from "react";
import { CameraIcon, LoaderIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cameraErrorMessage, startCertificateCamera } from "@/lib/certificates/camera-scanner";
import { parseScanReference } from "@/lib/certificates/scan-reference";
import type { ScanReference } from "@/lib/certificates/types";

export function CertificateScanner({ onScan }: { onScan: (reference: ScanReference) => void }) {
  const video = React.useRef<HTMLVideoElement>(null);
  const [session, setSession] = React.useState(0);
  const [active, setActive] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");
  const callback = React.useRef(onScan);
  callback.current = onScan;

  React.useEffect(() => {
    if (!active || !video.current) return;
    const controller = new AbortController();
    let accepted = false;
    const cancel = () => {
      controller.abort();
      setActive(false);
    };
    const visibility = () => {
      if (document.hidden) cancel();
    };
    window.addEventListener("pagehide", cancel);
    document.addEventListener("visibilitychange", visibility);
    void startCertificateCamera(
      video.current,
      controller.signal,
      (value) => {
        if (accepted || controller.signal.aborted) return;
        const reference = parseScanReference(value, window.location.origin);
        if (!reference) {
          setMessage(
            "This is not a supported KSA certificate QR code. Keep scanning or enter the certificate number below.",
          );
          return;
        }
        accepted = true;
        controller.abort();
        setActive(false);
        setMessage("Certificate QR code read. Checking the official academy record…");
        callback.current(reference);
      },
      () => setReady(true),
      (cameraError) => {
        setError(cameraErrorMessage(cameraError));
        setActive(false);
      },
    );
    return () => {
      controller.abort();
      window.removeEventListener("pagehide", cancel);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [active, session]);

  function start() {
    setError("");
    setMessage("");
    setReady(false);
    setSession((value) => value + 1);
    setActive(true);
  }

  return (
    <section className="space-y-3 rounded-xl border border-line bg-card p-4" aria-label="Certificate QR scanner">
      <Button
        type="button"
        onClick={start}
        disabled={active}
        className="h-auto min-h-10 w-full gap-2 whitespace-normal sm:w-auto"
      >
        <CameraIcon className="size-4 shrink-0" />
        {error ? "Retry scanning" : "Scan Certificate QR Code"}
      </Button>
      <p className="text-xs text-ink-2">
        Camera access starts only when you choose to scan. Point the rear camera at the certificate QR code.
      </p>
      {active ? (
        <div className="space-y-3">
          <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl bg-black">
            <video
              ref={video}
              muted
              playsInline
              autoPlay
              className="h-full w-full object-cover"
              aria-label="Live certificate QR camera preview"
            />
            <div className="pointer-events-none absolute inset-[15%] rounded-xl border-2 border-white" aria-hidden />
            {!ready ? (
              <p className="absolute inset-0 flex items-center justify-center gap-2 bg-black/60 text-sm text-white">
                <LoaderIcon className="size-4 animate-spin" />
                Starting camera…
              </p>
            ) : null}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setActive(false);
              setMessage("Scanning cancelled. You can verify by number or name.");
            }}
          >
            Cancel scanning
          </Button>
        </div>
      ) : null}
      {message ? (
        <p role="status" className="text-sm text-ink-2">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      ) : null}
    </section>
  );
}
