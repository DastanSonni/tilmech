# Tilmech

Сайт услуги русификации Changan и Li Auto (Lixiang) в Бишкеке. HTML, CSS и JS без сборки и зависимостей.

- Номера WhatsApp для заявок и подсказки моделей: `message.js`. Номера в подвале и в JSON-LD: `index.html`.
- Тексты: `index.html`. Китайские подписи экрана: атрибуты `data-zh`.
- Логотип: `assets/logo.svg` (на светлом), `assets/logo-light.svg` (на тёмном), `assets/avatar-1080.png` (для Instagram и WhatsApp).
- Проверка: `node message.test.mjs`. Просмотр: `python -m http.server`.
- Свой домен: Settings → Pages → Custom domain, затем заменить `dastansonni.github.io/tilmech` в `index.html`.
