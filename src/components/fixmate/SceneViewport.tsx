"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Scene viewport
// Simulates the glasses camera feed inside a tracked HUD frame.
// v1.1: optional LIVE CAMERA mode (getUserMedia rear camera) with
// honest degradation — if permission is denied or the camera is
// unavailable (e.g. iframe preview), the demo scene is used and a
// toast explains it. The stream is a shared singleton so screens
// can remount without re-prompting.
// v1.2: BRING YOUR OWN OBJECT — upload any photo from the gallery
// as the scene background and place the 7 component anchors by
// tapping the image (manual placement, no object recognition).
// Uploaded images stay on the device (sessionStorage only).
// ═══════════════════════════════════════════════════════════════

import Image from "next/image";
import { memo, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Boxes,
  Crosshair,
  ImagePlus,
  RotateCcw,
  Video,
  VideoOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getComponentIn } from "@/lib/fixmate/data";
import { t } from "@/lib/fixmate/i18n";
import { fileToSceneImage, resolveAnchor } from "@/lib/fixmate/scene";
import { useActiveComponents, useFixMate } from "@/lib/fixmate/store";
import { useTranslator } from "@/lib/fixmate/localize";
import {
  cameraSupported,
  getCameraStream,
  releaseCamera,
} from "@/hooks/use-camera";

function CameraLayer() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraMode = useFixMate((s) => s.cameraMode);
  const cameraStatus = useFixMate((s) => s.cameraStatus);
  const setCameraMode = useFixMate((s) => s.setCameraMode);
  const setCameraStatus = useFixMate((s) => s.setCameraStatus);
  const sceneSource = useFixMate((s) => s.sceneSource);
  const uploadedImageUrl = useFixMate((s) => s.uploadedImageUrl);
  const { tr } = useTranslator();

  useEffect(() => {
    // Uploaded photo takes over the scene — never prompt for camera.
    if (sceneSource === "upload") {
      releaseCamera();
      return;
    }

    if (cameraMode !== "live") {
      if (videoRef.current) videoRef.current.srcObject = null;
      releaseCamera();
      if (useFixMate.getState().cameraStatus !== "idle") {
        setCameraStatus("idle");
      }
      return;
    }

    let cancelled = false;

    if (!cameraSupported()) {
      setCameraStatus("unavailable");
      setCameraMode("demo");
      toast.error(t(useFixMate.getState().lang, "camera.denied"));
      return;
    }

    getCameraStream()
      .then((stream) => {
        if (cancelled) return;
        const element = videoRef.current;
        if (element) {
          element.srcObject = stream;
          element.play().catch(() => {
            // autoplay restrictions — the muted+playsInline attrs cover most cases
          });
        }
        setCameraStatus("ready");
      })
      .catch((error: DOMException) => {
        if (cancelled) return;
        const denied =
          error?.name === "NotAllowedError" || error?.name === "SecurityError";
        setCameraStatus(denied ? "denied" : "unavailable");
        setCameraMode("demo");
        toast.error(t(useFixMate.getState().lang, "camera.denied"));
      });

    return () => {
      cancelled = true;
    };
  }, [cameraMode, sceneSource, setCameraMode, setCameraStatus]);

  const live = cameraMode === "live" && cameraStatus === "ready";
  const connecting = cameraMode === "live" && cameraStatus === "idle";
  const uploadActive = sceneSource === "upload" && !!uploadedImageUrl;

  return (
    <>
      {/* demo scene image (always mounted — instant fallback base) */}
      <Image
        src="/ar-view.jpg"
        alt="Simulated smart-glasses camera view of a bicycle"
        fill
        priority
        sizes="(max-width: 1280px) 100vw, 1152px"
        className={cn(
          "object-cover transition-opacity duration-300",
          (live || uploadActive) && "opacity-0",
        )}
      />
      {/* user-uploaded photo (bring your own object) */}
      {uploadActive && (
        <div
          role="img"
          aria-label="User-uploaded scene photo"
          className="absolute inset-0 bg-cover bg-center transition-opacity duration-300"
          style={{ backgroundImage: `url(${uploadedImageUrl})` }}
        />
      )}
      {/* live camera feed */}
      {cameraMode === "live" && !uploadActive && (
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          aria-label="Live camera feed"
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-300",
            live ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      {/* connecting pulse */}
      {connecting && !uploadActive && (
        <span
          aria-hidden
          className="absolute inset-0 animate-pulse border-2 border-cyan-400/40"
        />
      )}
      {/* scene source chip */}
      <div className="absolute bottom-3 left-3 z-10">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] backdrop-blur-md",
            uploadActive
              ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200"
              : live
                ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
                : cameraStatus === "denied" || cameraStatus === "unavailable"
                  ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
                  : "border-white/20 bg-neutral-950/70 text-white/70",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "inline-block h-1.5 w-1.5 rounded-full",
              uploadActive
                ? "bg-cyan-300"
                : live
                  ? "bg-emerald-400"
                  : cameraStatus === "denied" || cameraStatus === "unavailable"
                    ? "bg-amber-400"
                    : "bg-white/50",
            )}
          />
          {uploadActive
            ? tr("scene.yourPhoto")
            : live
              ? tr("camera.live")
              : cameraStatus === "denied" || cameraStatus === "unavailable"
                ? tr("camera.demo")
                : tr("camera.demo")}
        </span>
      </div>
    </>
  );
}

// ── Scene controls: upload / camera / reset / re-anchor ─────────

function SceneControls() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [reading, setReading] = useState(false);
  const sceneSource = useFixMate((s) => s.sceneSource);
  const cameraMode = useFixMate((s) => s.cameraMode);
  const setCameraMode = useFixMate((s) => s.setCameraMode);
  const setUploadedImage = useFixMate((s) => s.setUploadedImage);
  const resetSceneToDemo = useFixMate((s) => s.resetSceneToDemo);
  const openAnchorSetup = useFixMate((s) => s.openAnchorSetup);
  const openObjectSetup = useFixMate((s) => s.openObjectSetup);
  const { tr, lang } = useTranslator();

  const uploadActive = sceneSource === "upload";

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    setReading(true);
    try {
      const dataUrl = await fileToSceneImage(file);
      setUploadedImage(dataUrl);
      toast.success(t(lang, "scene.uploadedToast"));
    } catch {
      toast.error(t(lang, "scene.uploadError"));
    } finally {
      setReading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const iconButtonClass = (active: boolean) =>
    cn(
      "flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md transition-all",
      active
        ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200"
        : "border-white/20 bg-neutral-950/70 text-white/70 hover:border-cyan-400/50 hover:text-cyan-200",
    );

  return (
    <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
      {/* gallery upload (also opens the camera app chooser on mobile) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-hidden
        tabIndex={-1}
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        aria-label={uploadActive ? tr("scene.replace") : tr("scene.upload")}
        title={uploadActive ? tr("scene.replace") : tr("scene.upload")}
        disabled={reading}
        className={iconButtonClass(uploadActive)}
      >
        {reading ? (
          <span
            aria-hidden
            className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-300/40 border-t-cyan-300"
          />
        ) : (
          <ImagePlus className="h-4 w-4" aria-hidden />
        )}
      </button>

      {uploadActive ? (
        <>
          {/* change the object template / rebuild custom parts */}
          <button
            type="button"
            onClick={openObjectSetup}
            aria-label={tr("object.changeType")}
            title={tr("object.changeType")}
            className={iconButtonClass(false)}
          >
            <Boxes className="h-4 w-4" aria-hidden />
          </button>
          {/* re-place component anchors on the uploaded photo */}
          <button
            type="button"
            onClick={openAnchorSetup}
            aria-label={tr("scene.anchorSetup")}
            title={tr("scene.anchorSetup")}
            className={iconButtonClass(false)}
          >
            <Crosshair className="h-4 w-4" aria-hidden />
          </button>
          {/* back to demo scene */}
          <button
            type="button"
            onClick={resetSceneToDemo}
            aria-label={tr("scene.resetDemo")}
            title={tr("scene.resetDemo")}
            className={iconButtonClass(false)}
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setCameraMode(cameraMode === "live" ? "demo" : "live")}
          aria-pressed={cameraMode === "live"}
          aria-label={cameraMode === "live" ? tr("camera.disable") : tr("camera.enable")}
          title={cameraMode === "live" ? tr("camera.disable") : tr("camera.enable")}
          className={cn(
            iconButtonClass(false),
            cameraMode === "live" &&
              "border-emerald-400/60 bg-emerald-400/15 text-emerald-300",
          )}
        >
          {cameraMode === "live" ? (
            <Video className="h-4 w-4" aria-hidden />
          ) : (
            <VideoOff className="h-4 w-4" aria-hidden />
          )}
        </button>
      )}
    </div>
  );
}

interface SceneViewportProps {
  children?: ReactNode;
  highlightId?: string | null;
  scanning?: boolean;
  className?: string;
  showCameraControls?: boolean;
}

function SceneViewportInner({
  children,
  highlightId,
  scanning = false,
  className,
  showCameraControls = true,
}: SceneViewportProps) {
  const customAnchors = useFixMate((s) => s.customAnchors);
  const components = useActiveComponents();
  const highlight = getComponentIn(components, highlightId ?? null);
  const highlightAnchor = highlight
    ? resolveAnchor(highlight, customAnchors)
    : null;

  return (
    <section
      aria-label="AR scene view"
      className={cn(
        "relative mx-auto w-full max-w-5xl overflow-hidden rounded-xl border border-cyan-400/25 bg-neutral-950/40 shadow-[0_0_40px_rgba(0,0,0,0.5)]",
        className,
      )}
    >
      <div className="relative aspect-[16/9] w-full">
        <CameraLayer />
        {/* readability veil */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-neutral-950/55 via-transparent to-neutral-950/35"
        />
        {/* corner brackets */}
        <span aria-hidden className="absolute left-3 top-3 h-5 w-5 border-l-2 border-t-2 border-cyan-300/70" />
        <span aria-hidden className="absolute right-16 top-3 h-5 w-5 border-r-2 border-t-2 border-cyan-300/70" />
        <span aria-hidden className="absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-cyan-300/70" />
        <span aria-hidden className="absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-cyan-300/70" />

        {showCameraControls && <SceneControls />}

        {/* scan sweep (inspection placement mode) */}
        {scanning && (
          <motion.div
            aria-hidden
            className="absolute left-0 h-16 w-full bg-gradient-to-b from-transparent via-cyan-300/20 to-transparent"
            initial={{ top: "-12%" }}
            animate={{ top: "112%" }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
          />
        )}

        {/* highlight ring on the anchored component */}
        {highlight && highlightAnchor && (
          <div
            aria-hidden
            className="absolute"
            style={{
              left: `${highlightAnchor.pointX}%`,
              top: `${highlightAnchor.pointY}%`,
            }}
          >
            <span className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border border-cyan-300/70" />
            <span className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300" />
            <span className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300" />
          </div>
        )}

        {children}
      </div>
    </section>
  );
}

export const SceneViewport = memo(SceneViewportInner);
