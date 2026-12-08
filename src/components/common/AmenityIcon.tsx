import {
  Snowflake,
  Speaker,
  Lightbulb,
  Sparkles,
  Armchair,
  Sofa,
  Tv,
  Mic,
  Music,
  Plug,
  PanelsTopLeft,
  Luggage,
  Refrigerator,
  Bath,
  Wifi,
  Cross,
  Check,
  type LucideIcon,
} from "lucide-react";
const icons: Record<string, LucideIcon> = {
  snowflake: Snowflake,
  speaker: Speaker,
  lightbulb: Lightbulb,
  sparkles: Sparkles,
  armchair: Armchair,
  sofa: Sofa,
  tv: Tv,
  mic: Mic,
  music: Music,
  plug: Plug,
  panels: PanelsTopLeft,
  luggage: Luggage,
  refrigerator: Refrigerator,
  bath: Bath,
  wifi: Wifi,
  cross: Cross,
};
export function AmenityIcon({ name, className = "size-4" }: { name: string; className?: string }) {
  const Icon = icons[name] ?? Check;
  return <Icon className={className} />;
}
