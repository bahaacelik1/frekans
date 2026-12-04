import { Disc3, Drum, Guitar, Headphones, Mic, Music, Piano, Radio } from "lucide-react";

export const AVATARS = [
  { Icon: Mic, color: "#f472b6", name: "Mikrofon" },
  { Icon: Guitar, color: "#f87171", name: "Gitar" },
  { Icon: Headphones, color: "#22d3ee", name: "Kulaklık" },
  { Icon: Drum, color: "#facc15", name: "Davul" },
  { Icon: Piano, color: "#c084fc", name: "Piyano" },
  { Icon: Radio, color: "#fb923c", name: "Radyo" },
  { Icon: Disc3, color: "#22c55e", name: "Plak" },
  { Icon: Music, color: "#60a5fa", name: "Nota" },
];

export function Avatar({ i, size = 40 }: { i: number; size?: number }) {
  const a = AVATARS[((i % AVATARS.length) + AVATARS.length) % AVATARS.length];
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, background: `${a.color}22`, border: `1.5px solid ${a.color}88`, color: a.color }}
      aria-label={a.name}
    >
      <a.Icon size={size * 0.5} strokeWidth={2.2} />
    </span>
  );
}
