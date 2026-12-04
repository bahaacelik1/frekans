/*
 * SÖZ DÜELLOSU SORULARI
 * ----------------------------------------------------------------------------
 * Her soru, bir şarkıdan KISA tek bir dize içerir; tahmin edilecek kelime(ler) ___ ile gösterilir.
 *   song     : catalog.ts içindeki şarkı id'si (örn. "s-geceler") — tür ve sanatçı oradan alınır
 *   line     : "… ___ …" biçiminde dize
 *   answer   : boşluğa gelen doğru kelime(ler)
 *
 * Sorular gruba göre seçilir: grubun favori sanatçıları ve baskın türleri önceliklidir.
 * Söz sorusu yoksa/yetmezse otomatik "İntro'dan Tahmin" soruları (30 sn önizleme) kullanılır.
 */
export interface LyricQ {
  id: string;
  song: string;
  line: string;
  answer: string;
}

export const LYRICS: LyricQ[] = [
  // Örnek biçim (etkinlik listesi gelince doldurulacak):
  // { id: "l1", song: "s-geceler", line: "…… ___ ……", answer: "……" },
];
