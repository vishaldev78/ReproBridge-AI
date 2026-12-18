// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Scene source utilities (v1.2 "Bring Your Own Object")
//  · fileToSceneImage  — client-side decode + downscale → JPEG data URL
//  · resolveAnchor     — demo anchor or user-placed custom anchor
//  · autoAnchorPositions — even grid fallback for anchor placement
//  · persistScene / loadPersistedScene — sessionStorage (local only)
//
// Honest scope: uploaded images are stored in the browser session
// only (never sent to a server) and component anchors are placed
// manually by the user — no automatic object recognition.
// ═══════════════════════════════════════════════════════════════

import {
  COMPONENTS,
  type AnchorPoint,
  type InspectionComponent,
  type TemplateId,
} from "./data";

/** Normalized anchor position in % of the displayed image (0–100). */
export interface CustomAnchor {
  x: number;
  y: number;
}

export type SceneSource = "demo" | "upload";

export interface PersistedScene {
  sceneSource: SceneSource;
  uploadedImageUrl: string | null;
  customAnchors: Record<string, CustomAnchor>;
  objectTypeId?: TemplateId | "custom";
  customObjectName?: string;
  customComponents?: InspectionComponent[];
}

const STORAGE_KEY = "ar-fixmate-scene-v1";
const MAX_EDGE = 1600; // px — long edge after downscale
const JPEG_QUALITY = 0.82;
const MAX_INPUT_BYTES = 12 * 1024 * 1024; // 12 MB hard guard before decode

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Returns the anchor for a component: the user-placed custom anchor
 * when available, otherwise the demo-scene anchor from data.ts.
 * Custom anchors get an auto-offset label position so the spatial
 * chip stays readable next to the tapped point.
 */
export function resolveAnchor(
  component: InspectionComponent,
  customAnchors: Record<string, CustomAnchor> | null | undefined,
): AnchorPoint {
  const custom = customAnchors?.[component.id];
  if (!custom) return component.anchor;

  const pointX = clamp(custom.x, 2, 98);
  const pointY = clamp(custom.y, 2, 98);
  // Push the label toward the image center so edge taps stay visible.
  const labelX = clamp(pointX > 55 ? pointX - 16 : pointX + 16, 4, 96);
  const labelY = clamp(pointY > 50 ? pointY - 9 : pointY + 9, 6, 94);
  return { labelX, labelY, pointX, pointY };
}

/**
 * Even grid of anchor slots across the scene, used by the
 * "auto-place rest" action and as a sane default layout.
 */
export function autoAnchorPositions(): Record<string, CustomAnchor> {
  const slots: Array<[number, number]> = [
    [22, 26],
    [50, 20],
    [78, 26],
    [14, 58],
    [86, 58],
    [34, 80],
    [66, 80],
  ];
  const result: Record<string, CustomAnchor> = {};
  COMPONENTS.forEach((component, index) => {
    const slot = slots[index % slots.length];
    result[component.id] = { x: slot[0], y: slot[1] };
  });
  return result;
}

// ── Image decoding / downscaling ────────────────────────────────

function drawToDataUrl(
  source: CanvasImageSource,
  naturalWidth: number,
  naturalHeight: number,
): string {
  const scale = Math.min(1, MAX_EDGE / Math.max(naturalWidth, naturalHeight));
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas-unavailable");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

/**
 * Decodes a user-selected image file and downscales it to a JPEG
 * data URL (long edge ≤ 1600px) so it can live safely in memory
 * and sessionStorage. Runs entirely on the client — nothing is
 * uploaded anywhere.
 */
export async function fileToSceneImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("not-an-image");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("file-too-large");
  }

  if (typeof createImageBitmap === "function") {
    // imageOrientation keeps phone photos upright (EXIF).
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    }).catch(() => createImageBitmap(file));
    try {
      return drawToDataUrl(bitmap, bitmap.width, bitmap.height);
    } finally {
      bitmap.close();
    }
  }

  // Legacy fallback: decode via <img> + object URL.
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("decode-failed"));
      image.src = objectUrl;
    });
    return drawToDataUrl(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// ── sessionStorage persistence (local only) ─────────────────────

export function persistScene(state: {
  sceneSource: SceneSource;
  uploadedImageUrl: string | null;
  customAnchors: Record<string, CustomAnchor>;
  objectTypeId?: TemplateId | "custom";
  customObjectName?: string;
  customComponents?: InspectionComponent[];
}): void {
  // Persist ONLY the scene-relevant fields — never the whole store.
  const scene: PersistedScene = {
    sceneSource: state.sceneSource,
    uploadedImageUrl: state.uploadedImageUrl,
    customAnchors: state.customAnchors,
    objectTypeId: state.objectTypeId,
    customObjectName: state.customObjectName,
    customComponents: state.customComponents,
  };
  try {
    if (scene.sceneSource === "upload" && scene.uploadedImageUrl) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(scene));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Quota exceeded or storage unavailable — restore-on-refresh is
    // a convenience, never a requirement. Non-fatal by design.
  }
}

export function loadPersistedScene(): PersistedScene | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedScene;
    if (parsed.sceneSource !== "upload" || !parsed.uploadedImageUrl) return null;
    return {
      sceneSource: "upload",
      uploadedImageUrl: parsed.uploadedImageUrl,
      customAnchors: parsed.customAnchors ?? {},
      objectTypeId: parsed.objectTypeId ?? "bicycle",
      customObjectName: parsed.customObjectName ?? "",
      customComponents: parsed.customComponents ?? [],
    };
  } catch {
    return null;
  }
}
