# Frekans — Etkinlik Günü Rehberi

**Katılımcı adresi:** https://bahaacelik1.github.io/frekans/
**Yönetici paneli:** https://bahaacelik1.github.io/frekans/#/admin
**Sahne (projeksiyon):** https://bahaacelik1.github.io/frekans/#/sahne

Yönetici ve sahne sayfalarına Firebase'de oluşturduğun e-posta/şifre ile girilir.

## Önerilen düzen

- **Dizüstü bilgisayar:** Bir pencerede `#/sahne` açık ve projeksiyona yansıtılıyor (sağ üstteki düğmeyle tam ekran). Başka bir pencerede ya da telefonunda `#/admin` açık.
- Sahne ekranı aşamaya göre kendiliğinden değişir; sen yalnızca admin panelinden aşama düğmelerine basarsın.

## Akış

1. **Başlamadan önce:** Admin → *Her şeyi sıfırla* (test kayıtlarını temizler).
2. **Lobi:** Sahnede QR kod görünür. Herkes okutur; adını, simgesini, cinsiyetini, yaşını, yaklaşık boyunu ve saç rengini girer (eşi onu kalabalıkta bu bilgilerle bulur). Katılanlar sahnede canlı belirir.
3. **1. Oyun:** Sanatçı Düellosu (20 tur, yaklaşık 3 dakika). Sahnede "bitirdi" sayacı görünür.
4. **2. Oyun:** Şarkı & Tür Düellosu (20 tur). İsteyen önizleme dinleyebilir.
5. **Eşleştir:** *Eşleştir* (herkes ikili eşleşir; tek sayıda kişide bir grup 3 kişi olur). Gerekirse bir kişinin adına, sonra hedef gruba dokunarak taşı → *Yayınla*. Herkesin telefonunda eşleşme kartı açılır (oyunu yarım kalanlar dahil), sahnede tüm eşleşmeler ve "🤝 X / Y takım buluştu" sayacı görünür.
   - **Buluşma kodu:** Her takımda rastgele bir kişinin kartında 6 haneli kod çıkar (admin panelinde 🔑 ile işaretli). Diğer üyeler kartlarındaki bilgilerle o kişiyi bulur, kodu kendi telefonlarına girer. Herkes girince takım "Takım tamam! 🤝" olur. Admin panelinde her grupta "Kod girildi 1/2" ya da "🤝 Takım buluştu", üstte de "Buluşan takım X/Y" görünür. Kodu tutan kişinin telefonundaki ✓'ler admin paneli açıkken güncellenir, bu yüzden admin sekmesini kapatma.
6. **Söz Düellosu:** Bir grubu çağır (sahneden ya da admin panelindeki **Cevap anahtarı** kartından). O grubun telefonlarında "sahneye çağrıldınız" uyarısı çıkar.
   - **Cevap anahtarı** yalnızca admin panelinde görünür: o grubun tüm soruları ve doğru cevapları. Telefonundan admin panelini açıp soruları oradan da yönetebilirsin.
   - Sorular grubun ortak zevkine göre seçilir (grup başına 4 soru, her biri 30 saniye).
   - Kısayollar: `Boşluk` önizlemeyi çal/durdur · `H` ipucu · `G` cevabı göster · `D` doğru (puan ver) · `→` sonraki soru.
   - Puan: 10 + hızlı cevap bonusu 2, her ipucu −3 (en az 4).
7. **Final:** Skor tablosu.

## Bir şey ters giderse

- **Admin sekmesini etkinlikten hemen önce yenile.** Yeni sürüm çıktıysa admin ve sahne ekranında sarı “Yeni sürüm yayında” şeridi çıkar, dokununca yenilenir. Telefonlar kendiliğinden yenilenir. Eski sekmeyle *Yayınla*'ya basılırsa sayfa önce kendini yeniler.
- **Projeksiyon çalışmazsa:** Herkes grubunu kendi telefonunda görür. Soruları admin ekranından sesli okuyabilirsin.
- **Bir katılımcı sayfayı kapatırsa:** Aynı telefondan tekrar açınca kaldığı yerden devam eder.
- **Geç gelenler:** Katılabilirler; kaçırdıkları oyunları sırayla oynarlar. Sonra *Eşleştir* ile yeniden gruplayabilirsin.
- **Eşleştirmeyi denemek için:** Admin panelinde *Test: sanal katılımcı* (+30 / +90) açılabilir. Sanal katılımcılar açıkken yayınlama kapalıdır.

## İçeriği güncellemek

- Görünüm bilgilerini (boy, saç, yaş, cinsiyet) kapatmak için: `src/lib/looks.ts` → `COLLECT_LOOKS = false`
- Bir şarkının önizlemesini ileri sarmak için: `catalog.ts`'de o şarkıya `start: 12` (saniye) ekle
- Sanatçılar ve şarkılar: `src/data/catalog.ts`
- Söz soruları: `src/data/lyrics.ts`
- Kapak görselleri ve önizlemeler: `npm run artwork`
