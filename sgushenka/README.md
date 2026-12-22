# Синяя банка: промо-сайт сгущёнки (Desktop 1512px и телефон)

Запуск: `python3 -m http.server 5178` в этой папке, затем http://localhost:5178/ (превью в рамке) или `/site.html` (сам сайт).

- `blender/build.py` моделирует все объекты и печёт текстуры в Blender 5.3 (`pip install bpy==5.3.1`), экспорт в `assets/*.glb`
- `src/label.mjs` строит развёртку этикетки по фото банки (`assets/label.svg`, растр `label.jpg`)
- `src/pack.mjs` упаковывает GLB и этикетку в `assets/*.js` (их и грузит сайт)
- `gl.js` 3D-сцена на Three.js, `app.js` таймлайн GSAP + ScrollTrigger и резиновая типографика
- Шрифт Roboto Flex (OFL), библиотеки лежат в `vendor/`
