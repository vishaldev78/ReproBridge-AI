// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Central state store (TRD §6 state machine)
// WELCOME → INSPECTION_SELECTION → COMPONENT_EXPLORER →
// COMPONENT_DETAILS → CHECKLIST → INSPECTION_SUMMARY
// SAFETY_WARNING is an overlay reachable from inspection stages.
//
// v1.1 additions:
//   · EN/HI language state (i18n)
//   · voice-guidance flag (Web Speech API, client-side)
//   · camera mode (demo scene | live getUserMedia feed)
//   · guided-tour flag (Judge Mode orchestration lives in
//     guidedTour.ts to avoid a circular import)
//   · session persistence via POST/GET /api/sessions (Prisma)
//   · aria-live announcement channel for screen readers
//
// v1.2 additions:
//   · scene source (demo scene | uploaded photo) with device-local
//     sessionStorage persistence
//   · manual anchor placement per component (tap-to-place)
//
// v1.3 additions — UNIVERSAL INSPECTION ENGINE:
//   · object templates (bicycle | motorcycle | scooter) + fully
//     custom objects where the user names the parts
//   · every helper works on the ACTIVE component list, never a
//     hardcoded bicycle array
// ═══════════════════════════════════════════════════════════════

import { create } from "zustand";
import { toast } from "sonner";
import {
  buildCustomComponent,
  getComponentIn,
  templateComponents,
  totalStepsOf,
  type InspectionComponent,
  type TemplateId,
} from "./data";
import { COMPONENT_I18N, GENERIC_COMPONENT_TEXT } from "./data.i18n";
import { t, tf, type Lang } from "./i18n";
import {
  autoAnchorPositions,
  loadPersistedScene,
  persistScene,
  type CustomAnchor,
  type SceneSource,
} from "./scene";

export type AppState =
  | "welcome"
  | "selection"
  | "explorer"
  | "details"
  | "checklist"
  | "summary";

export type CameraMode = "demo" | "live";
export type CameraStatus = "idle" | "ready" | "denied" | "unavailable";
export type Recommendation = "incomplete" | "caution" | "complete";

/** "bicycle" | "motorcycle" | "scooter" | "custom" */
export type ObjectTypeId = TemplateId | "custom";

export interface Concern {
  id: string;
  componentId: string;
  componentName: string;
  stepTitle: string;
  note: string;
  reportedAt: string;
}

export interface SafetyAlert {
  level: "caution" | "warning";
  title: string;
  message: string;
}

export type ComponentStatus = "done" | "partial" | "untouched";

export interface ProgressInfo {
  done: number;
  total: number;
}

export interface SavedSession {
  id: string;
  totalSteps: number;
  completedSteps: number;
  concernsCount: number;
  recommendation: string;
  durationSec: number;
  language: string;
  createdAt: string;
}

// ── Active-component helpers (universal engine core) ────────────

/** The component list the session is inspecting right now. */
export function activeComponentsOf(state: {
  objectTypeId: ObjectTypeId;
  customComponents: InspectionComponent[];
}): InspectionComponent[] {
  if (state.objectTypeId === "custom") return state.customComponents;
  return templateComponents(state.objectTypeId);
}

export function totalStepsOfState(state: {
  objectTypeId: ObjectTypeId;
  customComponents: InspectionComponent[];
}): number {
  return totalStepsOf(activeComponentsOf(state));
}

// ── Derived helpers (all take the active component list) ────────

export function overallProgress(
  completed: Record<string, boolean>,
  components: InspectionComponent[],
): ProgressInfo {
  const done = components.reduce(
    (count, component) =>
      count +
      component.inspectionSteps.filter((step) => completed[step.id]).length,
    0,
  );
  return { done, total: totalStepsOf(components) };
}

export function componentProgress(
  completed: Record<string, boolean>,
  component: InspectionComponent,
): ProgressInfo {
  const done = component.inspectionSteps.filter((step) => completed[step.id])
    .length;
  return { done, total: component.inspectionSteps.length };
}

export function componentStatus(
  completed: Record<string, boolean>,
  component: InspectionComponent,
): ComponentStatus {
  const { done, total } = componentProgress(completed, component);
  if (done === 0) return "untouched";
  if (done === total) return "done";
  return "partial";
}

export function remainingSteps(
  completed: Record<string, boolean>,
  components: InspectionComponent[],
): number {
  const { done, total } = overallProgress(completed, components);
  return total - done;
}

export function recommendationOf(
  completed: Record<string, boolean>,
  concernsCount: number,
  components: InspectionComponent[],
): Recommendation {
  if (remainingSteps(completed, components) > 0) return "incomplete";
  if (concernsCount > 0) return "caution";
  return "complete";
}

function newSessionId(): string {
  return `fm-${Date.now().toString(36)}`;
}

// ── Store ───────────────────────────────────────────────────────

interface FixMateStore {
  sessionId: string;
  startedAt: number;
  appState: AppState;
  selectedComponentId: string | null;
  currentStepIndex: number;
  completedSteps: Record<string, boolean>;
  concerns: Concern[];
  alert: SafetyAlert | null;
  pendingExit: boolean;
  concernDraftOpen: boolean;

  // v1.1 state
  lang: Lang;
  voiceEnabled: boolean;
  cameraMode: CameraMode;
  cameraStatus: CameraStatus;
  tourActive: boolean;
  announcement: string;
  sessionSaved: boolean;
  savingSession: boolean;
  savedSessionId: string | null;
  history: SavedSession[];
  historyLoaded: boolean;

  // v1.2 state — bring your own object (gallery upload)
  sceneSource: SceneSource;
  uploadedImageUrl: string | null;
  customAnchors: Record<string, CustomAnchor>;
  anchorSetupOpen: boolean;

  // v1.3 state — universal inspection engine
  objectTypeId: ObjectTypeId;
  customObjectName: string;
  customComponents: InspectionComponent[];
  objectSetupOpen: boolean;

  startInspection: () => void;
  confirmAnchor: () => void;
  selectComponent: (id: string) => void;
  backToExplorer: () => void;
  startChecklist: () => void;
  nextStep: () => void;
  prevStep: () => void;
  markComplete: () => void;
  openConcernDraft: () => void;
  cancelConcernDraft: () => void;
  submitConcern: (note: string) => void;
  dismissAlert: () => void;
  requestExit: () => void;
  confirmExit: () => void;
  cancelExit: () => void;
  restart: () => void;

  // v1.1 actions
  setLang: (lang: Lang) => void;
  toggleVoice: () => void;
  setCameraMode: (mode: CameraMode) => void;
  setCameraStatus: (status: CameraStatus) => void;
  setTourActive: (active: boolean) => void;
  announce: (text: string) => void;
  clearAnnouncement: () => void;
  saveSession: () => Promise<void>;
  fetchHistory: () => Promise<void>;

  // v1.2 actions — scene source + manual anchor placement
  hydrateScene: () => void;
  setUploadedImage: (dataUrl: string) => void;
  resetSceneToDemo: () => void;
  openAnchorSetup: () => void;
  closeAnchorSetup: () => void;
  setCustomAnchor: (id: string, x: number, y: number) => void;
  undoLastCustomAnchor: () => void;
  clearAllCustomAnchors: () => void;
  autoPlaceRemainingAnchors: () => void;

  // v1.3 actions — object templates + custom objects
  applyObjectTemplate: (templateId: TemplateId) => void;
  setCustomObject: (objectName: string, partNames: string[]) => void;
  openObjectSetup: () => void;
  closeObjectSetup: () => void;
}

/** Convenience hook: the component list for the active session. */
export function useActiveComponents(): InspectionComponent[] {
  return useFixMate((s) =>
    s.objectTypeId === "custom" ? s.customComponents : templateComponents(s.objectTypeId),
  );
}

/** Display label for the active object type (used in reports). */
export function objectTypeLabelOf(state: {
  objectTypeId: ObjectTypeId;
  customObjectName: string;
  lang: Lang;
}): string {
  if (state.objectTypeId === "custom") {
    return state.customObjectName || "custom object";
  }
  return state.objectTypeId;
}

export const useFixMate = create<FixMateStore>((set, get) => {
  /** Active components for the current state snapshot. */
  const active = (): InspectionComponent[] =>
    activeComponentsOf(get());

  const persist = () => persistScene(get());

  return {
    sessionId: "demo-session",
    startedAt: 0,
    appState: "welcome",
    selectedComponentId: null,
    currentStepIndex: 0,
    completedSteps: {},
    concerns: [],
    alert: null,
    pendingExit: false,
    concernDraftOpen: false,

    lang: "en",
    voiceEnabled: false,
    cameraMode: "demo",
    cameraStatus: "idle",
    tourActive: false,
    announcement: "",
    sessionSaved: false,
    savingSession: false,
    savedSessionId: null,
    history: [],
    historyLoaded: false,

    sceneSource: "demo",
    uploadedImageUrl: null,
    customAnchors: {},
    anchorSetupOpen: false,

    objectTypeId: "bicycle",
    customObjectName: "",
    customComponents: [],
    objectSetupOpen: false,

    startInspection: () => {
      const { sessionId, startedAt } = get();
      set({
        appState: "selection",
        sessionId: startedAt > 0 ? sessionId : newSessionId(),
        startedAt: startedAt > 0 ? startedAt : Date.now(),
      });
    },

    confirmAnchor: () => set({ appState: "explorer" }),

    selectComponent: (id) => {
      const component = getComponentIn(active(), id);
      if (!component) {
        // Invalid component → return to component explorer (TRD §8)
        set({ appState: "explorer", selectedComponentId: null });
        return;
      }
      set({ selectedComponentId: id, appState: "details" });
    },

    backToExplorer: () =>
      set({ appState: "explorer", selectedComponentId: null, concernDraftOpen: false }),

    startChecklist: () => {
      const { selectedComponentId, completedSteps } = get();
      const component = getComponentIn(active(), selectedComponentId);
      if (!component) {
        set({ appState: "explorer", selectedComponentId: null });
        return;
      }
      const firstIncomplete = component.inspectionSteps.findIndex(
        (step) => !completedSteps[step.id],
      );
      set({
        appState: "checklist",
        currentStepIndex: firstIncomplete >= 0 ? firstIncomplete : 0,
        concernDraftOpen: false,
      });
    },

    nextStep: () => {
      const { selectedComponentId, currentStepIndex } = get();
      const component = getComponentIn(active(), selectedComponentId);
      if (!component) return;
      if (currentStepIndex < component.inspectionSteps.length - 1) {
        set({ currentStepIndex: currentStepIndex + 1 });
      }
    },

    prevStep: () => {
      const { currentStepIndex } = get();
      if (currentStepIndex > 0) set({ currentStepIndex: currentStepIndex - 1 });
    },

    markComplete: () => {
      const { selectedComponentId, currentStepIndex, completedSteps, lang } = get();
      const component = getComponentIn(active(), selectedComponentId);
      if (!component) return;
      const step = component.inspectionSteps[currentStepIndex];
      if (!step) return;

      const next = { ...completedSteps, [step.id]: true };
      const firstIncomplete = component.inspectionSteps.findIndex((s) => !next[s.id]);
      const i18n = COMPONENT_I18N[lang][component.id];
      const stepTitle = component.generic
        ? (GENERIC_COMPONENT_TEXT[lang].stepTitles[currentStepIndex] ?? step.title)
        : (i18n?.stepTitles[currentStepIndex] ?? step.title);

      if (firstIncomplete >= 0) {
        set({ completedSteps: next, currentStepIndex: firstIncomplete });
        const message = t(lang, "toast.stepComplete");
        toast.success(message, { description: stepTitle });
        set({ announcement: `${message}. ${stepTitle}` });
      } else {
        const componentName = component.generic
          ? component.name
          : (i18n?.name ?? component.name);
        const message = tf(lang, "toast.componentComplete", { name: componentName });
        set({
          completedSteps: next,
          appState: "explorer",
          selectedComponentId: null,
          currentStepIndex: 0,
          announcement: `${message}. ${t(lang, "toast.nextComponent")}`,
        });
        toast.success(message, {
          description: t(lang, "toast.nextComponent"),
        });
      }
    },

    openConcernDraft: () => set({ concernDraftOpen: true }),

    cancelConcernDraft: () => set({ concernDraftOpen: false }),

    submitConcern: (note) => {
      const { selectedComponentId, currentStepIndex, concerns, lang } = get();
      const component = getComponentIn(active(), selectedComponentId);
      const step = component?.inspectionSteps[currentStepIndex];
      const trimmed = note.trim() || t(lang, "concern.defaultNote");

      const componentName = component
        ? component.generic
          ? component.name
          : (COMPONENT_I18N[lang][component.id]?.name ?? component.name)
        : t(lang, "badge.standard");
      const stepTitle = component?.generic
        ? (GENERIC_COMPONENT_TEXT[lang].stepTitles[currentStepIndex] ?? step?.title ?? "")
        : step
          ? (COMPONENT_I18N[lang][component.id]?.stepTitles[currentStepIndex] ??
            step.title)
          : t(lang, "concern.defaultNote");

      const concern: Concern = {
        id: `concern_${Date.now()}`,
        componentId: component?.id ?? "unknown",
        componentName,
        stepTitle,
        note: trimmed,
        reportedAt: new Date().toISOString(),
      };

      const message = tf(lang, "safety.cautionBody", {
        name: concern.componentName,
        step: concern.stepTitle,
      });

      set({
        concerns: [...concerns, concern],
        concernDraftOpen: false,
        alert: {
          level: "caution",
          title: t(lang, "safety.cautionTitle"),
          message,
        },
        announcement: message,
      });
    },

    dismissAlert: () => set({ alert: null }),

    requestExit: () => {
      const { completedSteps } = get();
      set({ concernDraftOpen: false });
      if (remainingSteps(completedSteps, active()) > 0) {
        set({ pendingExit: true });
      } else {
        set({ appState: "summary" });
      }
    },

    confirmExit: () => set({ pendingExit: false, appState: "summary" }),

    cancelExit: () => set({ pendingExit: false }),

    restart: () => {
      set({
        appState: "selection",
        selectedComponentId: null,
        currentStepIndex: 0,
        completedSteps: {},
        concerns: [],
        alert: null,
        pendingExit: false,
        concernDraftOpen: false,
        // fresh session identity so the next summary is a distinct report
        sessionId: newSessionId(),
        startedAt: Date.now(),
        sessionSaved: false,
        savingSession: false,
        savedSessionId: null,
        announcement: "",
        // the active object template + uploaded scene survive a restart
      });
    },

    // ── v1.1 actions ──────────────────────────────────────────────

    setLang: (lang) => set({ lang }),

    toggleVoice: () => set({ voiceEnabled: !get().voiceEnabled }),

    setCameraMode: (mode) =>
      set({ cameraMode: mode, cameraStatus: mode === "live" ? "idle" : get().cameraStatus }),

    setCameraStatus: (status) => set({ cameraStatus: status }),

    setTourActive: (active) => set({ tourActive: active }),

    announce: (text) => set({ announcement: text }),

    clearAnnouncement: () => set({ announcement: "" }),

    saveSession: async () => {
      const state = get();
      if (state.sessionSaved || state.savingSession) return;

      const components = activeComponentsOf(state);
      const concernsCount = state.concerns.length;
      const recommendation = recommendationOf(
        state.completedSteps,
        concernsCount,
        components,
      );
      const durationSec = Math.max(
        0,
        Math.round((Date.now() - (state.startedAt || Date.now())) / 1000),
      );

      set({ savingSession: true });
      try {
        const response = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            objectType: objectTypeLabelOf(state),
            totalSteps: totalStepsOf(components),
            completedSteps: Object.values(state.completedSteps).filter(Boolean).length,
            concernsCount,
            concerns: state.concerns.map((concern) => ({
              componentId: concern.componentId,
              componentName: concern.componentName,
              stepTitle: concern.stepTitle,
              note: concern.note,
              reportedAt: concern.reportedAt,
            })),
            recommendation,
            durationSec,
            language: state.lang,
          }),
        });
        const payload = (await response.json()) as {
          ok: boolean;
          session?: { id: string };
          error?: string;
        };
        if (!response.ok || !payload.ok || !payload.session) {
          throw new Error(payload.error ?? "save failed");
        }
        set({
          sessionSaved: true,
          savedSessionId: payload.session.id,
          savingSession: false,
        });
      } catch (error) {
        console.error("[FixMate] session save failed:", error);
        set({ savingSession: false, sessionSaved: false });
        toast.error(t(get().lang, "summary.saveFailed"));
      }
    },

    fetchHistory: async () => {
      try {
        const response = await fetch("/api/sessions", { cache: "no-store" });
        const payload = (await response.json()) as {
          ok: boolean;
          sessions?: SavedSession[];
        };
        if (response.ok && payload.ok && payload.sessions) {
          set({ history: payload.sessions, historyLoaded: true });
        }
      } catch (error) {
        console.error("[FixMate] history fetch failed:", error);
      }
    },

    // ── v1.2 actions — scene source + manual anchors ─────────────

    hydrateScene: () => {
      const persisted = loadPersistedScene();
      if (!persisted || !persisted.uploadedImageUrl) return;
      set({
        sceneSource: "upload",
        uploadedImageUrl: persisted.uploadedImageUrl,
        customAnchors: persisted.customAnchors,
        objectTypeId: persisted.objectTypeId ?? "bicycle",
        customObjectName: persisted.customObjectName ?? "",
        customComponents: persisted.customComponents ?? [],
        // restore silently — the user already placed (or skipped) anchors
        anchorSetupOpen: false,
        objectSetupOpen: false,
      });
    },

    setUploadedImage: (dataUrl) => {
      set({
        sceneSource: "upload",
        uploadedImageUrl: dataUrl,
        customAnchors: {},
        // ask what object this is before anchoring (universal engine)
        objectSetupOpen: true,
        anchorSetupOpen: false,
      });
      persist();
    },

    resetSceneToDemo: () => {
      set({
        sceneSource: "demo",
        uploadedImageUrl: null,
        customAnchors: {},
        objectSetupOpen: false,
        anchorSetupOpen: false,
        // the built-in demo scene is always the bicycle template
        objectTypeId: "bicycle",
        customObjectName: "",
        customComponents: [],
      });
      persist();
    },

    openAnchorSetup: () => set({ anchorSetupOpen: true }),

    closeAnchorSetup: () => set({ anchorSetupOpen: false }),

    setCustomAnchor: (id, x, y) => {
      const next = { ...get().customAnchors, [id]: { x, y } };
      set({ customAnchors: next });
      persist();
    },

    undoLastCustomAnchor: () => {
      const { customAnchors } = get();
      const placed = active().filter((component) => customAnchors[component.id]);
      if (placed.length === 0) return;
      const last = placed[placed.length - 1];
      const next = { ...customAnchors };
      delete next[last.id];
      set({ customAnchors: next });
      persist();
    },

    clearAllCustomAnchors: () => {
      set({ customAnchors: {} });
      persist();
    },

    autoPlaceRemainingAnchors: () => {
      const { customAnchors } = get();
      const auto = autoAnchorPositions();
      const components = active();
      const next = { ...customAnchors };
      components.forEach((component, index) => {
        if (!next[component.id]) {
          const slot = auto[component.id] ?? {
            x: 18 + (index % 3) * 32,
            y: 26 + Math.floor(index / 3) * 26,
          };
          next[component.id] = slot;
        }
      });
      set({ customAnchors: next });
      persist();
    },

    // ── v1.3 actions — object templates + custom objects ─────────

    applyObjectTemplate: (templateId) => {
      set({
        objectTypeId: templateId,
        customObjectName: "",
        customComponents: [],
        customAnchors: {},
        objectSetupOpen: false,
        anchorSetupOpen: true,
        // a new object invalidates the current inspection
        selectedComponentId: null,
        appState: "selection",
        completedSteps: {},
        concerns: [],
        alert: null,
      });
      const components = activeComponentsOf(get());
      const message = tf(get().lang, "object.templateApplied", {
        name: t(get().lang, `object.${templateId}`),
        n: components.length,
        m: totalStepsOf(components),
      });
      toast.success(message);
      persist();
    },

    setCustomObject: (objectName, partNames) => {
      const cleanName = objectName.trim().slice(0, 60);
      const parts = partNames
        .map((name) => name.trim().slice(0, 40))
        .filter(Boolean);
      if (!parts.length) return;

      const components = parts.map((name, index) =>
        buildCustomComponent(index, name),
      );

      set({
        objectTypeId: "custom",
        customObjectName: cleanName || t(get().lang, "object.customFallbackName"),
        customComponents: components,
        customAnchors: {},
        objectSetupOpen: false,
        anchorSetupOpen: true,
        selectedComponentId: null,
        appState: "selection",
        completedSteps: {},
        concerns: [],
        alert: null,
      });
      const message = tf(get().lang, "object.templateApplied", {
        name: cleanName || t(get().lang, "object.customFallbackName"),
        n: components.length,
        m: totalStepsOf(components),
      });
      toast.success(message);
      persist();
    },

    openObjectSetup: () => set({ objectSetupOpen: true }),

    closeObjectSetup: () => set({ objectSetupOpen: false }),
  };
});

// Convenience export for the guided tour orchestrator.
export function countComponentsDone(
  completed: Record<string, boolean>,
  components: InspectionComponent[],
): number {
  return components.filter(
    (component) => componentStatus(completed, component) === "done",
  ).length;
}
