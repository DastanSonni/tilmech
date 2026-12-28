# Tilmech

Сайт услуги русификации Changan и Li Auto (Lixiang) в Бишкеке. HTML, CSS и JS без сборки и зависимостей.

- Номера WhatsApp для заявок и подсказки моделей: `message.js`. Номера в подвале и в JSON-LD: `index.html`.
- Тексты: `index.html`. Китайские подписи экрана: атрибуты `data-zh`.
- Дизайн-система (шкала шрифтов, 12 колонок, акцент): переменные в начале `style.css`.
- Горы на первом экране: `peaks.js` (WebGL без библиотек), карта глубины `assets/ala-too-depth.webp`.
- Логотип: `assets/logo.svg` (на светлом), `assets/logo-light.svg` (на тёмном), `assets/avatar-1080.png` (для Instagram и WhatsApp).
- Проверка: `node message.test.mjs`. Просмотр: `python -m http.server`.
- Свой домен: Settings → Pages → Custom domain, затем заменить `dastansonni.github.io/tilmech` в `index.html`.
