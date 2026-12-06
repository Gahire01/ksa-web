type NativeDetector = { detect(video: HTMLVideoElement): Promise<Array<{ rawValue: string }>> };
type NativeConstructor = {
  new (options: { formats: string[] }): NativeDetector;
  getSupportedFormats(): Promise<string[]>;
};

/** Own every track, including streams returned after cancellation or unmount. */
export async function startCertificateCamera(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onValue: (value: string) => void,
  onReady: () => void,
  onError: (error: unknown) => void,
) {
  let stream: MediaStream | undefined;
  let controls: { stop(): void } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    if (timer) clearTimeout(timer);
    controls?.stop();
    stream?.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
  };
  signal.addEventListener("abort", stop, { once: true });
  try {
    if (signal.aborted) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera scanning requires HTTPS and a supported browser. You can still verify by number or name.",
      );
    }
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
    if (signal.aborted) {
      stop();
      return;
    }
    video.srcObject = stream;
    await video.play();
    if (signal.aborted) {
      stop();
      return;
    }
    onReady();
    const fallback = async () => {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (signal.aborted) return;
      const reader = new BrowserQRCodeReader(undefined, {
        delayBetweenScanAttempts: 200,
        delayBetweenScanSuccess: 500,
      });
      const result = await reader.decodeFromStream(stream!, video, (decoded, _error, activeControls) => {
        if (signal.aborted) {
          activeControls.stop();
          return;
        }
        if (decoded) onValue(decoded.getText());
      });
      controls = result;
      if (signal.aborted) stop();
    };
    const Native = (window as Window & { BarcodeDetector?: NativeConstructor }).BarcodeDetector;
    let detector: NativeDetector | undefined;
    try {
      if (Native && (await Native.getSupportedFormats()).includes("qr_code")) {
        detector = new Native({ formats: ["qr_code"] });
      }
    } catch {
      /* Use ZXing. */
    }
    if (signal.aborted) return;
    if (!detector) {
      await fallback();
      return;
    }
    const tick = async () => {
      if (signal.aborted) return;
      try {
        if (video.readyState >= 2) {
          for (const result of await detector!.detect(video)) {
            if (signal.aborted) break;
            onValue(result.rawValue);
          }
        }
      } catch {
        try {
          await fallback();
        } catch (error) {
          stop();
          if (!signal.aborted) onError(error);
        }
        return;
      }
      if (!signal.aborted) timer = setTimeout(tick, 200);
    };
    void tick();
  } catch (error) {
    stop();
    if (!signal.aborted) onError(error);
  }
}

export function cameraErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera permission was denied. Allow camera access in your browser settings, then retry, or use number/name verification.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No usable camera was found. Connect a camera and retry, or use number/name verification.";
  }
  if (name === "NotReadableError") {
    return "The camera is busy or unavailable. Close other apps using it, then retry.";
  }
  return error instanceof Error
    ? error.message
    : "The camera could not start. Please retry or use number/name verification.";
}
