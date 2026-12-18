"use client";

// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Localization helpers (EN/HI)
// Client-side hooks that merge the active object template with the
// language dictionaries. IDs and structure never change — only
// display strings are localized.
// v1.3: component lookup runs against the ACTIVE component list
// (template or user-defined custom parts). Generic custom parts
// get their description/purpose/safety/steps from
// GENERIC_COMPONENT_TEXT so custom objects stay fully bilingual.
// ═══════════════════════════════════════════════════════════════

import { useCallback } from "react";
import { templateComponents, type InspectionComponent } from "./data";
import { COMPONENT_I18N, GENERIC_COMPONENT_TEXT, type ComponentI18n } from "./data.i18n";
import { t, tmpl, type Lang } from "./i18n";
import { useFixMate } from "./store";

// Stable template references (avoids re-creating arrays in selectors).
const TEMPLATE_BICYCLE = templateComponents("bicycle");
const TEMPLATE_MOTORCYCLE = templateComponents("motorcycle");
const TEMPLATE_SCOOTER = templateComponents("scooter");

export type Translator = (
  key: string,
  vars?: Record<string, string | number>,
) => string;

/** Subscribe to the active language and get a translate function. */
export function useTranslator(): { lang: Lang; tr: Translator } {
  const lang = useFixMate((s) => s.lang);
  const tr = useCallback<Translator>(
    (key, vars) => (vars ? tmpl(t(lang, key), vars) : t(lang, key)),
    [lang],
  );
  return { lang, tr };
}

export function getComponentI18n(
  lang: Lang,
  componentId: string,
): ComponentI18n | null {
  return COMPONENT_I18N[lang][componentId] ?? COMPONENT_I18N.en[componentId] ?? null;
}

/**
 * Merges a component with its display strings for the active
 * language. Generic (user-defined custom) parts resolve their fixed
 * texts from GENERIC_COMPONENT_TEXT; preset parts resolve from the
 * dictionary, falling back to the data.ts source.
 */
export function localizeComponent(
  component: InspectionComponent,
  lang: Lang,
): InspectionComponent {
  if (component.generic) {
    const generic = GENERIC_COMPONENT_TEXT[lang];
    return {
      ...component,
      description: generic.description,
      purpose: generic.purpose,
      safetyInfo: generic.safetyInfo,
      inspectionSteps: component.inspectionSteps.map((step, index) => ({
        ...step,
        title: generic.stepTitles[index] ?? step.title,
      })),
    };
  }
  const i18n = getComponentI18n(lang, component.id);
  if (!i18n) return component;
  return {
    ...component,
    name: i18n.name,
    description: i18n.description,
    purpose: i18n.purpose,
    safetyInfo: i18n.safetyInfo,
    inspectionSteps: component.inspectionSteps.map((step, index) => ({
      ...step,
      title: i18n.stepTitles[index] ?? step.title,
    })),
  };
}

/**
 * Returns the active component with display strings merged from the
 * active language dictionary (falls back to EN, then to the data
 * source). Looks in the ACTIVE component list (template or custom).
 */
export function useLocalizedComponent(
  componentId: string | null | undefined,
): InspectionComponent | null {
  const lang = useFixMate((s) => s.lang);
  const components = useFixMate((s) =>
    s.objectTypeId === "custom"
      ? s.customComponents
      : s.objectTypeId === "motorcycle"
        ? TEMPLATE_MOTORCYCLE
        : s.objectTypeId === "scooter"
          ? TEMPLATE_SCOOTER
          : TEMPLATE_BICYCLE,
  );
  const component = components.find((entry) => entry.id === componentId);
  if (!component) return null;
  return localizeComponent(component, lang);
}

/** Localized display name for quick contexts (chips, labels, toasts). */
export function componentName(
  lang: Lang,
  component: Pick<InspectionComponent, "id" | "name" | "generic">,
): string {
  if (component.generic) return component.name;
  return getComponentI18n(lang, component.id)?.name ?? component.name;
}
