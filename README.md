# Beşinci Portre
1-4 kişilik, tarayıcıda oynanan korku oyunu (Three.js + WebRTC). Bu evde kimse ölmez, sadece çerçevelenir.

**Oyna:** https://erenadgzl.github.io/besinci-portre/

- `npm install`, `npm run dev`: geliştirme. `npm run build`: `dist/` klasörü; herhangi bir statik adrese (HTTPS) konabilir.
- Evi kuran kişinin sekmesi host'tur; oyun mantığı (`src/sim.js`) orada çalışır. Sunucu gerekmez. Buluşma için PeerJS'in ücretsiz bulut servisi, oyun verisi ve ses için doğrudan WebRTC kullanılır.
- Açık evler listesi de sunucusuzdur: her açık oda PeerJS üzerinde 12 sabit vitrin adresinden birini alır (`src/board.js`). Ev sahibi listede görünmeyi lobide kapatabilir. Test: `node test/rooms.mjs`.
- Beş bölüm: Davet (orman), Köşk, Sağır Köy, Işık Yiyen (maden), Beşinci Portre. Bölüm verisi `src/levels.js`, senaryo ve sonlar `src/story.js`, canavarlar `src/monsters.js` ve `src/actors.js`, dış dünya `src/outdoor.js`.
- İlerleme ve bulunan anılar tarayıcıda (localStorage) saklanır. Dört anı üçüncü sonu açar.
- Testler: `npm test` (harita + bot koşuları); `npm run build && npm run preview` açıkken `node test/solo.mjs <0-4> [burn|sit|name]`, `node test/mp.mjs a|b`, `node test/fresh.mjs`, ekran görüntüsü için `node test/shots.mjs <0-4>` (yüklü Chrome ister).
- Dokular `npm run bake` ile `src/bake.js` reçetelerinden üretilir. Harita motoru `src/map.js`.
