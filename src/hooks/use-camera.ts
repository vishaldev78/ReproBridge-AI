"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Camera stream manager
// Shared singleton MediaStream so both the scene viewport and any
// future surfaces reuse one getUserMedia session. Live camera is
// optional: when permission is denied or unsupported, the app
// falls back to the demo scene (honest degradation).
// ═══════════════════════════════════════════════════════════════

let activeStream: MediaStream | null = null;
let pendingRequest: Promise<MediaStream> | null = null;

export function cameraSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function"
  );
}

export function getCameraStream(): Promise<MediaStream> {
  if (activeStream && activeStream.getVideoTracks().some((track) => track.readyState === "live")) {
    return Promise.resolve(activeStream);
  }
  if (!pendingRequest) {
    pendingRequest = navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      })
      .then((stream) => {
        activeStream = stream;
        pendingRequest = null;
        return stream;
      })
      .catch((error) => {
        pendingRequest = null;
        throw error;
      });
  }
  return pendingRequest;
}

export function releaseCamera(): void {
  if (activeStream) {
    activeStream.getTracks().forEach((track) => track.stop());
    activeStream = null;
  }
}
