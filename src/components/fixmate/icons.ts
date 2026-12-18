// Icon registry for all supported components across templates
// (bicycle, motorcycle, scooter) plus sensible defaults for
// user-defined custom parts.
// NOTE: consumers must access COMPONENT_ICONS as a plain member
// lookup (no factory function) so React components are never
// created during render (react-hooks/static-components).
import {
  Armchair,
  BatteryCharging,
  Bell,
  Circle,
  CircleDot,
  Disc3,
  Footprints,
  Gauge,
  Lightbulb,
  Link2,
  MoveHorizontal,
  SquareStack,
  type LucideIcon,
} from "lucide-react";

export const COMPONENT_ICONS: Record<string, LucideIcon> = {
  // bicycle
  front_wheel: CircleDot,
  rear_wheel: Circle,
  brake_system: Disc3,
  handlebar: MoveHorizontal,
  seat: Armchair,
  chain: Link2,
  pedals: Footprints,
  // motorcycle
  mc_front_wheel: CircleDot,
  mc_rear_wheel: Circle,
  mc_brakes: Disc3,
  mc_handlebar: MoveHorizontal,
  mc_chain: Link2,
  mc_lights: Lightbulb,
  mc_tyres: Gauge,
  // scooter
  sc_deck: SquareStack,
  sc_front_wheel: CircleDot,
  sc_rear_wheel: Circle,
  sc_brakes: Disc3,
  sc_handlebar: MoveHorizontal,
  sc_battery: BatteryCharging,
  sc_lights: Bell,
};

export const DEFAULT_ICON: LucideIcon = CircleDot;
