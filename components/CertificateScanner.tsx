"use client";

import { useEffect, useRef, useState } from "react";
import {
  cameraErrorMessage,
  startCertificateCamera,
} from "@/lib/certificates/camera-scanner";
import {
  parseScanReference,
  type ScanReference,
} from "@/lib/certificates/scan-reference";

export default function CertificateScanner({
  onScan,
}: {
  onScan: (reference: ScanReference) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const callback = useRef(onScan);
  const [session, setSession] = useState(0);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  callback.current = onScan;

  useEffect(() => {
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
          setMessage("This is not a supported KSA certificate QR code. Keep scanning or enter the certificate number below.");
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
    <section className="verification-scanner" aria-label="Certificate QR scanner">
      <button type="button" className="verification-button" onClick={start} disabled={active}>
        {error ? "Retry scanning" : "▣ Scan Certificate QR Code"}
      </button>
      <p>Camera access starts only when you choose to scan. Point the rear camera at the certificate QR code.</p>
      {active ? (
        <div className="verification-camera">
          <div className="verification-camera-view">
            <video ref={video} muted playsInline autoPlay aria-label="Live certificate QR camera preview" />
            <div className="verification-camera-frame" aria-hidden="true" />
            {!ready ? <span className="verification-camera-loading">Starting camera…</span> : null}
          </div>
          <button
            type="button"
            className="verification-button is-outline"
            onClick={() => {
              setActive(false);
              setMessage("Scanning cancelled. You can verify by number or name.");
            }}
          >
            Cancel scanning
          </button>
        </div>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
      {error ? <p className="verification-alert" role="alert">{error}</p> : null}
    </section>
  );
}
