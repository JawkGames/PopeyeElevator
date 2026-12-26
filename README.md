# Popeye Elevator — Cargo Rush (JawkGames)

A native-model 3D freight-elevator arcade game with original lift timing, manifest-gate level layouts, stage mechanics, and world art. Ride moving freight lifts, collect the missing shipping manifests on each deck, and recover six harbor environments. Defeat the cargo foreman’s six mechanical incarnations and unlock the final gate.

## Features

- 30 progressive stages and six boss encounters; 6 unique hazard families, procedural 3D scenery and independently animated skinned hero.
- Keyboard and multitouch controls: left/right, ladder climb up/down, jump, punch.
- Cargo coins, spinach power, checkpoints, health and time limits; three-star ranks, scoreboards, outfit shop, health upgrades, daily reward and progress persistence.
- Turkish and English interface. Original Web Audio score and sound cues; three-position sound control.
- Capacitor Android and iOS projects; separate AdMob app IDs and interstitial, rewarded, rewarded-interstitial units. Ad breaks only at transitions, optional rewarded continue and optional double-cargo reward. Consent flow gates native requests; no live ads are requested by desktop browser preview. Browser reward curtain is explicitly a test.
- Original game mode, visuals, levels and score, inspired by generic classic arcade ladder-platform mechanics; no original commercial game maps/graphics/music copied. The hero head, skinned body and compatible hats intentionally reused from the user's Popeye Mania project; the new game carries only that shared character subset.

## Run
Open `web/index.html` via a local/static HTTP server. `node tools/standalone.mjs` makes a single offline-playable HTML copy with all assets embedded. For source changes:
```sh
npm ci
npm run build
npm test
npm run check
```
The build is a self-contained browser bundle. On Android/iOS run `npx cap sync` after building, then use the corresponding IDE for a native test. Use official test ads on test devices, never click real ads in development. Native device validation, store review, territory rights and publication are separate release steps.

No store submission or signed release bundle is performed by this project. 

## v1.0.1 — scale and clearance
Deck spacing expanded 2.3 → 3.6 units, deck width 9.4 → 11.2, with the same hero scale. Wider lift cages, ladders, and gates match the sailor. Floating X-shaped braces removed, leaving connected structure. Normal jumps stop underneath an overhead deck; spring pads are the intentional high-jump route. All 30 campaign stages are regression-tested with the widened geometry.

## Jawk Games — UI / ses ve AAB öncesi kontrol
- Mevcut kapak yükleme ilerledikçe soldan sağa renklenir. Web: sağ üst tam ekran / O; destekleyen tarayıcıda portre kilidi. Native: sistem çubukları gizlenir, iOS ana ekran çizgisi otomatik gizlenir.
- Ses ayarı: müzik + efekt → yalnız efekt → sessiz → ilk durum. Seçim kayıtlıdır. Arka plana geçince, odak kaybolunca veya tam ekran reklamdayken ses üretilmez.
- **AAB almadan önce** tüm oyun içi arayüz, öğretici, mesaj ve açıklamalar şu 16 dile çevrilip test edilecek: en-US, tr-TR, es-ES, fr-FR, de-DE, pt-BR, ru-RU, id, vi, ja-JP, zh-CN, ko-KR, hi-IN, ar, bn-BD, ur. Bu güncellemede çeviri yapılmadı. Dil seçimi açılır liste; mevcut İngilizce/Türkçe korunur. Popeye adı değişmez.
- Sesler mevcut projedeki özgün prosedürel efekt ve müzik kodudur (`src/audio.js`); yeni ses/görsel varlığı eklenmedi. Mağaza yayını veya AAB işlemi yapılmadı.
