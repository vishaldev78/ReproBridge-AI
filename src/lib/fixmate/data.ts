// ═══════════════════════════════════════════════════════════════
// AR FIXMATE — Universal inspection content model (v1.3)
// The app is a TEMPLATE-DRIVEN inspection framework, not a
// bicycle-only toy:
//   · bicycle    — 7 parts, 20 steps (the built-in demo object)
//   · motorcycle — 7 parts, 20 steps
//   · scooter    — 7 parts, 20 steps
//   · custom     — the user names any object's parts; every part
//                  gets a universal 4-step checklist (EN/HI)
// Anchor coordinates are percentages of the scene viewport image.
// ═══════════════════════════════════════════════════════════════

export type SafetyLevel = "standard" | "caution" | "critical";

export interface InspectionStepData {
  id: string;
  title: string;
}

export interface AnchorPoint {
  /** x (%) of the spatial label chip */
  labelX: number;
  /** y (%) of the spatial label chip */
  labelY: number;
  /** x (%) of the target dot on the physical object */
  pointX: number;
  /** y (%) of the target dot on the physical object */
  pointY: number;
}

export interface InspectionComponent {
  id: string;
  name: string;
  description: string;
  purpose: string;
  inspectionSteps: InspectionStepData[];
  safetyLevel: SafetyLevel;
  safetyInfo: string;
  anchor: AnchorPoint;
  /** true when this part uses the universal checklist (custom mode) */
  generic?: boolean;
}

export type TemplateId = "bicycle" | "motorcycle" | "scooter";

export interface ObjectTemplate {
  id: TemplateId;
  /** display key for i18n ("object.bicycle" …) */
  components: InspectionComponent[];
  /** default anchor grid for this template's parts */
  anchors?: AnchorPoint[];
}

// ── Anchor presets (percentage coordinates) ─────────────────────

const gridAnchor = (index: number, total: number): AnchorPoint => {
  // 3-column layout with even vertical distribution.
  const columns = 3;
  const column = index % columns;
  const row = Math.floor(index / columns);
  const rows = Math.ceil(total / columns);
  const x = 18 + column * 32;
  const y = rows === 1 ? 50 : 22 + (row * 56) / (rows - 1);
  return { labelX: Math.min(88, Math.max(6, x)), labelY: Math.min(90, Math.max(8, y)), pointX: x, pointY: y };
};

// ── BICYCLE template (the built-in demo object) ─────────────────

const BICYCLE_COMPONENTS: InspectionComponent[] = [
  {
    id: "front_wheel",
    name: "Front Wheel",
    description:
      "The front wheel carries part of the rider's weight, rolls over road surfaces and steers the bicycle together with the handlebar.",
    purpose: "Supports steering, balance and front braking response.",
    inspectionSteps: [
      { id: "front_wheel_step_01", title: "Check tire condition and inflation." },
      { id: "front_wheel_step_02", title: "Spin the wheel and watch for wobble." },
      { id: "front_wheel_step_03", title: "Check that the axle nuts or quick-release are secure." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A loose, wobbling or under-inflated front wheel directly affects steering. Stop riding and have the wheel inspected by a professional if you find a problem.",
    anchor: { labelX: 7, labelY: 40, pointX: 20, pointY: 62 },
  },
  {
    id: "rear_wheel",
    name: "Rear Wheel",
    description:
      "The rear wheel transfers pedaling power to the ground through the drivetrain and carries most of the rider's weight.",
    purpose: "Propels the bicycle forward and stabilizes the rear of the frame.",
    inspectionSteps: [
      { id: "rear_wheel_step_01", title: "Check tire condition and inflation." },
      { id: "rear_wheel_step_02", title: "Spin the wheel and watch for wobble." },
      { id: "rear_wheel_step_03", title: "Confirm the wheel is firmly seated in the frame." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A misaligned or loose rear wheel can derail the chain under load. Seek professional inspection if any problem is detected.",
    anchor: { labelX: 88, labelY: 36, pointX: 81, pointY: 60 },
  },
  {
    id: "brake_system",
    name: "Brake System",
    description:
      "The brake system uses levers, cables and pads to press against the wheel rim or disc, creating the friction that slows the bicycle down.",
    purpose: "Helps the bicycle slow down and stop.",
    inspectionSteps: [
      { id: "brake_step_01", title: "Check visible brake pad condition." },
      { id: "brake_step_02", title: "Look for loose or damaged parts." },
      { id: "brake_step_03", title: "Check whether the brake lever feels unusual." },
      { id: "brake_step_04", title: "Request professional inspection if something appears damaged." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "Brakes are the primary safety system of the bicycle. Any suspected fault requires immediate professional inspection before the next ride.",
    anchor: { labelX: 6, labelY: 86, pointX: 23, pointY: 55 },
  },
  {
    id: "handlebar",
    name: "Handlebar",
    description:
      "The handlebar connects to the front fork through the stem and headset, letting the rider steer, balance and operate the brake levers.",
    purpose: "Controls steering direction, balance and front control reach.",
    inspectionSteps: [
      { id: "handlebar_step_01", title: "Check that the handlebar is aligned with the front wheel." },
      { id: "handlebar_step_02", title: "Try to twist the handlebar — it should not move." },
      { id: "handlebar_step_03", title: "Check that grips and levers are secure." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A slipping handlebar causes sudden loss of steering control. Tighten it and inspect professionally if any movement is detected.",
    anchor: { labelX: 11, labelY: 9, pointX: 25, pointY: 24 },
  },
  {
    id: "seat",
    name: "Seat",
    description:
      "The saddle supports the rider's weight and sets the pedaling position. It clamps to the seatpost, which adjusts in height.",
    purpose: "Supports the rider and enables an efficient, comfortable pedaling position.",
    inspectionSteps: [
      { id: "seat_step_01", title: "Check that the saddle is clamped at your riding height." },
      { id: "seat_step_02", title: "Try to twist the saddle — it should not move." },
    ],
    safetyLevel: "standard",
    safetyInfo:
      "An unsecured saddle can tilt or slip during rides. Re-clamp it at the correct height before riding.",
    anchor: { labelX: 84, labelY: 8, pointX: 64, pointY: 24 },
  },
  {
    id: "chain",
    name: "Chain",
    description:
      "The chain links the front chainrings to the rear cassette, transferring every pedal stroke into forward motion.",
    purpose: "Transfers pedaling power from the cranks to the rear wheel.",
    inspectionSteps: [
      { id: "chain_step_01", title: "Look for rust, stiff links or visible damage." },
      { id: "chain_step_02", title: "Check chain tension — not loose, not overly tight." },
      { id: "chain_step_03", title: "Pedal by hand and listen for grinding noises." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A worn or damaged chain can snap or jam under load. Replace worn chains promptly and have the drivetrain checked.",
    anchor: { labelX: 40, labelY: 93, pointX: 60, pointY: 66 },
  },
  {
    id: "pedals",
    name: "Pedals",
    description:
      "The pedals are the contact points where leg power enters the drivetrain. They thread into the crank arms on each side.",
    purpose: "Converts the rider's leg power into rotating motion.",
    inspectionSteps: [
      { id: "pedals_step_01", title: "Check that both pedals spin freely without grinding." },
      { id: "pedals_step_02", title: "Confirm the pedals are tightened into the crank arms." },
    ],
    safetyLevel: "standard",
    safetyInfo:
      "A loose pedal can damage the crank arm thread. Tighten pedals securely and check for unusual play.",
    anchor: { labelX: 74, labelY: 93, pointX: 48, pointY: 76 },
  },
];

// ── MOTORCYCLE template ─────────────────────────────────────────

const MOTORCYCLE_COMPONENTS: InspectionComponent[] = [
  {
    id: "mc_front_wheel",
    name: "Front Wheel & Fork",
    description:
      "The front wheel and telescopic fork carry the front of the motorcycle, absorb road shocks and work with the handlebar to steer.",
    purpose: "Supports steering, front balance and front braking response.",
    inspectionSteps: [
      { id: "mc_front_wheel_step_01", title: "Check tire condition and inflation." },
      { id: "mc_front_wheel_step_02", title: "Spin the wheel and watch for wobble." },
      { id: "mc_front_wheel_step_03", title: "Check the fork and axle for security or oil leaks." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A loose front wheel or leaking fork seal directly affects steering and braking. Stop riding and seek professional inspection if you find a problem.",
    anchor: gridAnchor(0, 7),
  },
  {
    id: "mc_rear_wheel",
    name: "Rear Wheel & Drive",
    description:
      "The rear wheel transfers engine power to the road through the drive and carries most of the rider's weight.",
    purpose: "Propels the motorcycle forward and stabilizes the rear of the frame.",
    inspectionSteps: [
      { id: "mc_rear_wheel_step_01", title: "Check tire condition and inflation." },
      { id: "mc_rear_wheel_step_02", title: "Spin the wheel and watch for wobble or misalignment." },
      { id: "mc_rear_wheel_step_03", title: "Confirm the wheel is firmly seated and the drive is tensioned." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A misaligned rear wheel or slack drive can fail under load. Seek professional inspection if any problem is detected.",
    anchor: gridAnchor(1, 7),
  },
  {
    id: "mc_brakes",
    name: "Brake System",
    description:
      "The brake system uses levers, fluid or cables and pads or discs to slow the motorcycle down on both wheels.",
    purpose: "Helps the motorcycle slow down and stop safely.",
    inspectionSteps: [
      { id: "mc_brakes_step_01", title: "Check visible brake pad and disc condition." },
      { id: "mc_brakes_step_02", title: "Check brake fluid level or cable condition." },
      { id: "mc_brakes_step_03", title: "Pull each lever — it should feel firm, not spongy." },
      { id: "mc_brakes_step_04", title: "Request professional inspection if something appears damaged." },
    ],
    safetyLevel: "critical",
    safetyInfo:
      "Brakes are the primary safety system of the motorcycle. Any suspected fault requires immediate professional inspection before the next ride.",
    anchor: gridAnchor(2, 7),
  },
  {
    id: "mc_handlebar",
    name: "Handlebar & Controls",
    description:
      "The handlebar, levers, mirrors and switchgear let the rider steer, brake, signal and monitor the motorcycle.",
    purpose: "Controls steering direction and rider command inputs.",
    inspectionSteps: [
      { id: "mc_handlebar_step_01", title: "Check that the handlebar is aligned with the front wheel." },
      { id: "mc_handlebar_step_02", title: "Turn the steering — there should be no play or notchiness." },
      { id: "mc_handlebar_step_03", title: "Check that levers, mirrors and switches are secure." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A slipping handlebar or loose controls cause sudden loss of steering. Tighten and inspect professionally if any movement is detected.",
    anchor: gridAnchor(3, 7),
  },
  {
    id: "mc_chain",
    name: "Chain & Sprockets",
    description:
      "The drive chain transfers engine power from the gearbox to the rear wheel through the sprockets.",
    purpose: "Transfers engine power to the rear wheel.",
    inspectionSteps: [
      { id: "mc_chain_step_01", title: "Look for rust, stiff links or damaged teeth." },
      { id: "mc_chain_step_02", title: "Check chain slack against the service manual range." },
      { id: "mc_chain_step_03", title: "Rotate the wheel by hand and listen for grinding noises." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A worn or slack chain can snap or derail under load. Adjust or replace it promptly and have the drive checked.",
    anchor: gridAnchor(4, 7),
  },
  {
    id: "mc_lights",
    name: "Lights & Horn",
    description:
      "The headlight, taillight, indicators and horn make the motorcycle visible and audible to other road users.",
    purpose: "Keeps the rider visible and able to signal intent.",
    inspectionSteps: [
      { id: "mc_lights_step_01", title: "Test headlight, taillight and both indicators." },
      { id: "mc_lights_step_02", title: "Test the horn and brake-light switch." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "Riding without working lights or a horn is dangerous, especially at night. Replace faulty bulbs or fuses before the next ride.",
    anchor: gridAnchor(5, 7),
  },
  {
    id: "mc_tyres",
    name: "Tyres & Pressure",
    description:
      "Both tyres are the only contact points between the motorcycle and the road; pressure and tread decide grip and stability.",
    purpose: "Provides grip, stability and safe handling.",
    inspectionSteps: [
      { id: "mc_tyres_step_01", title: "Check pressure in both tyres when cold." },
      { id: "mc_tyres_step_02", title: "Inspect tread depth, cracks and embedded objects." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "Under-inflated or worn tyres dramatically reduce grip. Inflate to the manual's specification and replace worn tyres promptly.",
    anchor: gridAnchor(6, 7),
  },
];

// ── SCOOTER template (electric kick scooter) ────────────────────

const SCOOTER_COMPONENTS: InspectionComponent[] = [
  {
    id: "sc_deck",
    name: "Deck & Frame",
    description:
      "The deck and frame carry the rider's weight, house the battery and hold every other part of the scooter together.",
    purpose: "Structural base of the scooter — everything mounts to it.",
    inspectionSteps: [
      { id: "sc_deck_step_01", title: "Check the deck and frame for cracks or dents." },
      { id: "sc_deck_step_02", title: "Check that the folding latch (if any) locks firmly." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A cracked deck or unlocked folding latch can collapse under the rider. Stop using the scooter and seek professional inspection.",
    anchor: gridAnchor(0, 7),
  },
  {
    id: "sc_front_wheel",
    name: "Front Wheel",
    description:
      "The front wheel rolls over surfaces and steers the scooter together with the handlebar.",
    purpose: "Supports steering and front balance.",
    inspectionSteps: [
      { id: "sc_front_wheel_step_01", title: "Check tire condition and inflation." },
      { id: "sc_front_wheel_step_02", title: "Spin the wheel and watch for wobble." },
      { id: "sc_front_wheel_step_03", title: "Check that the axle nut is secure." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A loose or wobbling front wheel directly affects steering. Stop riding and have the wheel inspected if you find a problem.",
    anchor: gridAnchor(1, 7),
  },
  {
    id: "sc_rear_wheel",
    name: "Rear Wheel",
    description:
      "The rear wheel transfers motor power to the ground on drive-wheel scooters and stabilizes the rear.",
    purpose: "Propels the scooter and stabilizes the rear of the frame.",
    inspectionSteps: [
      { id: "sc_rear_wheel_step_01", title: "Check tire condition and inflation." },
      { id: "sc_rear_wheel_step_02", title: "Spin the wheel and watch for wobble or misalignment." },
      { id: "sc_rear_wheel_step_03", title: "Confirm the wheel and motor mount are firmly seated." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A misaligned rear wheel can throw the scooter off balance under power. Seek professional inspection if any problem is detected.",
    anchor: gridAnchor(2, 7),
  },
  {
    id: "sc_brakes",
    name: "Brake System",
    description:
      "The brake system — disc, drum or electronic — slows the scooter through the lever on the handlebar.",
    purpose: "Helps the scooter slow down and stop.",
    inspectionSteps: [
      { id: "sc_brakes_step_01", title: "Check visible brake pad or disc condition." },
      { id: "sc_brakes_step_02", title: "Look for loose or damaged parts." },
      { id: "sc_brakes_step_03", title: "Pull the brake lever — it should engage smoothly and firmly." },
      { id: "sc_brakes_step_04", title: "Request professional inspection if something appears damaged." },
    ],
    safetyLevel: "critical",
    safetyInfo:
      "Brakes are the primary safety system of the scooter. Any suspected fault requires immediate professional inspection before the next ride.",
    anchor: gridAnchor(3, 7),
  },
  {
    id: "sc_handlebar",
    name: "Handlebar & Grips",
    description:
      "The handlebar, grips, throttle and display let the rider steer, accelerate and monitor speed and battery.",
    purpose: "Controls steering direction and rider command inputs.",
    inspectionSteps: [
      { id: "sc_handlebar_step_01", title: "Check that the handlebar is aligned with the front wheel." },
      { id: "sc_handlebar_step_02", title: "Try to twist the handlebar — it should not move." },
      { id: "sc_handlebar_step_03", title: "Check that grips, throttle and display are secure." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A slipping handlebar or loose throttle causes sudden loss of control. Tighten and inspect professionally if any movement is detected.",
    anchor: gridAnchor(4, 7),
  },
  {
    id: "sc_battery",
    name: "Battery & Motor",
    description:
      "The battery stores the energy and the motor converts it into motion; both live in sealed casings on the frame.",
    purpose: "Powers and propels the electric scooter.",
    inspectionSteps: [
      { id: "sc_battery_step_01", title: "Check the charge level and connector condition." },
      { id: "sc_battery_step_02", title: "Listen for unusual motor noises during a test spin." },
      { id: "sc_battery_step_03", title: "Check both casings for cracks, dents or water ingress." },
    ],
    safetyLevel: "caution",
    safetyInfo:
      "A damaged battery casing is a fire and failure risk. Stop using the scooter and have the electrical system checked by a professional.",
    anchor: gridAnchor(5, 7),
  },
  {
    id: "sc_lights",
    name: "Lights & Bell",
    description:
      "The headlight, taillight and bell make the scooter visible and audible to people around it.",
    purpose: "Keeps the rider visible and able to warn others.",
    inspectionSteps: [
      { id: "sc_lights_step_01", title: "Test the headlight and taillight." },
      { id: "sc_lights_step_02", title: "Test the bell or horn." },
    ],
    safetyLevel: "standard",
    safetyInfo:
      "Riding without working lights is risky at night. Replace faulty bulbs or recharge before the next ride.",
    anchor: gridAnchor(6, 7),
  },
];

// ── Universal checklist for CUSTOM objects ──────────────────────

/**
 * The four universal inspection steps applied to every user-defined
 * part of a custom object. Step IDs use the custom component's id;
 * titles are resolved at render time via GENERIC_COMPONENT_TEXT.
 */
export const GENERIC_STEPS = [
  "Check overall condition — cracks, dents or visible damage.",
  "Check that all fasteners and fittings feel secure.",
  "Check for unusual wear, leaks or corrosion.",
  "Operate the part and listen for unusual noises or movement.",
];

export interface GenericComponentText {
  description: string;
  purpose: string;
  safetyInfo: string;
  stepTitles: string[];
}

/**
 * Builds a user-defined component for a custom object. The
 * description/purpose/safety text and step titles are language-neutral
 * markers resolved in localize.ts so the UI stays fully bilingual.
 */
export function buildCustomComponent(
  index: number,
  name: string,
): InspectionComponent {
  const id = `custom_${index + 1}`;
  return {
    id,
    name,
    description: "",
    purpose: "",
    inspectionSteps: GENERIC_STEPS.map((_, stepIndex) => ({
      id: `${id}_step_${stepIndex + 1}`,
      title: "",
    })),
    safetyLevel: "standard",
    safetyInfo: "",
    anchor: gridAnchor(index, 8),
    generic: true,
  };
}

// ── Template registry ───────────────────────────────────────────

export const OBJECT_TEMPLATES: Record<TemplateId, InspectionComponent[]> = {
  bicycle: BICYCLE_COMPONENTS,
  motorcycle: MOTORCYCLE_COMPONENTS,
  scooter: SCOOTER_COMPONENTS,
};

export const TEMPLATE_IDS: TemplateId[] = ["bicycle", "motorcycle", "scooter"];

/** The default (built-in demo) object. */
export const COMPONENTS: InspectionComponent[] = BICYCLE_COMPONENTS;

export function templateComponents(id: TemplateId): InspectionComponent[] {
  return OBJECT_TEMPLATES[id] ?? BICYCLE_COMPONENTS;
}

export function totalStepsOf(components: InspectionComponent[]): number {
  return components.reduce(
    (total, component) => total + component.inspectionSteps.length,
    0,
  );
}

export function getComponentIn(
  components: InspectionComponent[],
  id: string | null | undefined,
): InspectionComponent | null {
  if (!id) return null;
  return components.find((component) => component.id === id) ?? null;
}

/** Back-compatible bicycle lookup (used for default flows). */
export function getComponent(id: string | null | undefined): InspectionComponent | null {
  return getComponentIn(BICYCLE_COMPONENTS, id);
}
