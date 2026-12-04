/*
 * Eşini kalabalıkta bulmak için kısa görünüm bilgileri.
 * Etkinlikten sonra kapatmak için COLLECT_LOOKS = false yapman yeterli.
 */
export const COLLECT_LOOKS = true;

export interface Looks { gender: string; age: string; height: string; hair: string }

export const GENDERS = ["Kadın", "Erkek", "Belirtmek istemiyorum"];
export const HEIGHTS = ["160 altı", "160–170", "170–180", "180–190", "190 üstü"];
export const HAIRS = ["Siyah", "Kahverengi", "Kumral", "Sarı", "Kızıl", "Gri / Beyaz", "Renkli", "Kel / Çok kısa"];

export const looksComplete = (l?: Partial<Looks> | null) =>
  !!l && !!l.gender && !!l.height && !!l.hair && !!l.age && Number(l.age) >= 10 && Number(l.age) <= 99;

/** "Kadın · 24 yaş · 170–180 cm · Kahverengi saç" */
export function looksLine(l?: Partial<Looks> | null) {
  if (!l) return "";
  return [
    l.gender && l.gender !== "Belirtmek istemiyorum" ? l.gender : null,
    l.age ? `${l.age} yaş` : null,
    l.height ? `${l.height} cm` : null,
    l.hair ? `${l.hair} saç` : null,
  ].filter(Boolean).join(" · ");
}
