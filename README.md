# 🎁 Wishlist

**Українською** · [English](#english)

Обмін подарунками між колегами без клопоту: організатор створює захід і запрошує учасників електронною поштою, кожен заповнює свій список бажань, а додаток випадково визначає, хто кому дарує подарунок, і надсилає всім листи.

- **Без реєстрації.** Учасник відкриває персональне посилання з листа й заповнює форму.
- **Чесне жеребкування.** Ніхто не дарує сам собі; кожен дарує рівно одній людині й отримує рівно від однієї.
- **Святкові теми.** Різдвяна тема діє одразу. Нову тему для будь-якого свята можна створити в Claude за готовим промтом і вставити в панелі.
- **Дві мови.** Українська за замовчуванням, англійська вмикається перемикачем.
- **Ваші дані у вас.** Адреси й списки бажань лежать у приватній Google Таблиці організатора, а не в цьому репозиторії.
- **Безкоштовно.** Сайт працює на GitHub Pages, бекенд на Google Apps Script.

## Як це працює

| Частина | Де лежить | Що робить |
| --- | --- | --- |
| Сайт | `docs/` (GitHub Pages) | Форма учасника, панель організатора, теми |
| Бекенд | `backend/Code.gs` (Google Apps Script), у кожного організатора свій | Зберігає дані, проводить жеребкування, надсилає листи |
| Дані | Google Таблиця організатора | Заходи, учасники, списки бажань, пари |

Сторінки сайту:

- `index.html`: коротке пояснення та вхід для організатора;
- `admin.html`: панель організатора (вхід за секретним ключем; першого разу підказує, як почати);
- `wish.html`: форма учасника (відкривається за посиланням із листа).

## Початок роботи для організатора

Потрібен лише акаунт Google: з нього йтимуть листи, і в ньому лежатиме таблиця з даними. Програмувати не доведеться.

1. **Створіть свою таблицю.** Відкрийте панель організатора (`…/admin.html`) і натисніть **Створити свою таблицю**. Google запропонує зробити копію готової таблиці: натисніть **Створити копію**.
2. **Відкрийте меню «Wishlist → Налаштувати».** Меню з'являється вгорі таблиці за кілька секунд після відкриття. Першого разу Google попросить дозвіл: оберіть свій акаунт, на екрані «Google не перевірив цей додаток» натисніть **Додатково → Перейти на сторінку…**, потім **Дозволити**. Це нормально, бо скрипт працює лише у вашій таблиці. Після цього відкрийте меню ще раз.
3. **Збережіть ключ організатора.** Вікно покаже ваш секретний ключ. Збережіть його, наприклад, у менеджері паролів: він показується лише один раз.
4. **Увімкніть бекенд.** Вікно підкаже п'ять коротких кроків: **Розширення → Apps Script**, синя кнопка **Ввести в дію → Нове введення в дію**, тип **Веб-додаток**, виконувати від свого імені («Я»), доступ **Усі** (без слів про обліковий запис Google), синя кнопка внизу. Скопіюйте адресу веб-додатка (закінчується на `/exec`) і вставте її у вікно.
5. **Відкрийте посилання на панель.** Вікно дасть посилання на вашу панель організатора. Додайте його в закладки й увійдіть зі своїм ключем.

Доступ «Усі» означає лише те, що сайт може звертатися до бекенду. Таблицю при цьому ніхто, крім вас, не бачить: бекенд віддає дані тільки за ключем організатора або персональним посиланням учасника.

Загубили ключ? У таблиці оберіть **Wishlist → Новий ключ організатора**. Старий ключ перестане діяти.

Перед справжнім заходом варто перевірити все на собі: створіть тестовий захід, додайте три свої адреси, заповніть три списки бажань і переконайтеся, що листи з результатом дійшли. Потім видаліть тестовий захід на вкладці «Видалення».

## Для власника сайту (один раз)

Ці кроки робить той, хто публікує сайт і готує таблицю-шаблон для інших організаторів.

### 1. Опублікуйте сайт на GitHub Pages

1. У репозиторії на GitHub відкрийте **Settings → Pages**.
2. У розділі **Build and deployment** оберіть **Source: Deploy from a branch**.
3. Оберіть гілку `main` і папку `/docs`, натисніть **Save**.
4. За хвилину-дві сайт відкриється за адресою `https://<ваш-логін>.github.io/<назва-репозиторію>/`.

Якщо це ваша власна копія сайту (форк), вкажіть її адресу в `DEFAULT_SITE_URL` у файлі `backend/src/main.js` і виконайте `npm run build`: з цієї адреси будуються посилання на панель.

### 2. Створіть таблицю-шаблон

1. Відкрийте [sheets.new](https://sheets.new) і назвіть таблицю, наприклад, «Wishlist (шаблон)».
2. Оберіть **Розширення → Apps Script**, видаліть усе в редакторі, вставте вміст [`backend/Code.gs`](backend/Code.gs) цілком і натисніть **Зберегти**.
3. Не запускайте в шаблоні налаштування: він має лишатися порожнім, без ключа й без даних.
4. У таблиці натисніть **Доступ** і оберіть «Усі, хто має посилання» з роллю **Може переглядати**. Шаблон не містить даних, а копії належать тим, хто їх створив.
5. Скопіюйте адресу таблиці й замініть її закінчення `/edit…` на `/copy`. Вийде `https://docs.google.com/spreadsheets/d/…/copy`.
6. Вставте це посилання в `templateUrl` у файлі [`docs/js/config.js`](docs/js/config.js) і надішліть зміну на GitHub.

### Оновлення коду

Копії таблиці не оновлюються самі. Після зміни бекенду:

- у шаблоні замініть код на новий `backend/Code.gs`: нові організатори отримають його одразу;
- організатор, який уже має копію, вставляє новий `Code.gs` у свій редактор Apps Script і публікує нову версію: **Ввести в дію → Керувати введеннями в дію → Редагувати (олівець) → Версія: Нова версія**, потім синя кнопка внизу. Адреса й посилання лишаються ті самі.

## Як користуватися

**Організатор**

1. Створює захід: назва, за бажанням дата, бюджет і кінцевий термін.
2. Вставляє адреси учасників (по одній у рядку або через кому). Дублікати прибираються, некоректні адреси показуються.
3. Надсилає запрошення, стежить, хто заповнив форму, за потреби надсилає нагадування.
4. Жеребкування запускається автоматично, коли всі заповнили форму, або кнопкою.
5. Бачить усі списки бажань. Пари «хто кому дарує» приховані за окремою кнопкою.
6. Після заходу видаляє його разом з усіма даними.

**Учасник**

1. Відкриває посилання з листа.
2. Вказує ім'я, бажання (назва, посилання, коментар) і те, чого краще не дарувати.
3. Може змінювати список до жеребкування.
4. Після жеребкування отримує лист з іменем і списком бажань людини, якій дарує.

## Теми

Тема це дані, а не код: один JSON-об'єкт із кольорами, шрифтами, тлом, декораціями й текстами. Формат описано в [`docs/themes/schema.json`](docs/themes/schema.json), вбудована різдвяна тема лежить у [`docs/themes/christmas.json`](docs/themes/christmas.json).

Щоб створити свою тему:

1. У панелі відкрийте захід, вкладку **Тема**.
2. Вкажіть свято або ідею, натисніть **Створити промт**, потім **Копіювати**.
3. Вставте промт у нову розмову з [Claude](https://claude.ai) і скопіюйте відповідь.
4. Вставте відповідь у поле **Вставити тему** й натисніть **Перевірити тему**.
5. Подивіться попередній перегляд (комп'ютер і телефон, сайт і лист) і натисніть **Застосувати до заходу**.

Тема перевіряється і в браузері, і на бекенді: дозволені лише відомі поля та значення, без HTML, CSS, JavaScript і посилань. Помилкова тема ніколи не замінює робочу, а повернути Різдво можна одним натисканням.

## Обмеження

- Звичайний Gmail надсилає через Apps Script до **100 листів на добу**, Google Workspace до 1500. Кожен учасник отримує щонайменше два листи (запрошення й результат), тож зі звичайним Gmail за один день вистачить приблизно на 45 учасників. Якщо ліміт вичерпано, повторіть надсилання наступного дня: дійдуть лише ті листи, що не були надіслані, пари не зміняться.
- В одному заході до 200 учасників.
- Для жеребкування потрібно щонайменше 3 учасники.

## Безпека та приватність

- Адреси, списки бажань і пари зберігаються лише в Google Таблиці організатора. Їх немає в репозиторії, у файлах сайту та в браузері.
- Не відкривайте таблицю за посиланням: залиште доступ **«Обмежений»**. Увімкніть [двоетапну перевірку Google](https://myaccount.google.com/signinoptions/two-step-verification).
- Ключ організатора створюється автоматично для кожної таблиці й лежить у властивостях скрипта, а не в коді. Код бекенду в посиланнях (`#a=…`) не є секретом: без ключа чи персонального токена бекенд нічого не віддає. Після 5 невдалих спроб вхід блокується на 15 хвилин.
- Персональні посилання містять довгий випадковий код. У таблиці зберігається лише його хеш (SHA-256). Кожен повторний лист створює нове посилання, старе перестає діяти.
- Учасник бачить лише свій список і список людини, якій дарує. Якщо хтось не заповнив форму, його дарувальник побачить замість імені електронну адресу.
- **Чесно:** власник акаунта Google технічно може відкрити таблицю й побачити все, зокрема пари «хто кому дарує». Панель ховає пари за окремою кнопкою, але таблиця лишається доступною власнику.
- Після завершення заходу видаліть його в панелі: разом із ним зникнуть усі дані.

## Для розробників

Потрібен лише [Node.js](https://nodejs.org) 20 або новіший, залежностей немає.

```bash
npm test       # зібрати backend/Code.gs і запустити тести
npm run dev    # локальний сайт на http://localhost:8080 без Google
npm run build  # лише зібрати backend/Code.gs
```

Локальний сервер запускає справжній бекенд у пам'яті з імітацією сервісів Google. Листи нікуди не надсилаються, їх видно на `http://localhost:8080/__mail`. Ключ для локальної перевірки: `local-test-key-12345`.

`backend/Code.gs` збирається автоматично з `backend/src/`, `docs/js/theme-core.js` і `docs/themes/*.json`. Не редагуйте його вручну.

```
docs/            сайт для GitHub Pages
  themes/        схема тем і різдвяна тема
  js/            логіка сторінок, переклади, перевірка тем
backend/src/     джерела бекенду
backend/Code.gs  зібраний файл для Apps Script
tests/           тести (node --test)
tools/           збірка та локальний сервер
```

---

<a id="english"></a>

# 🎁 Wishlist (English)

[Українською](#-wishlist) · **English**

A hassle-free gift exchange for teams, in the spirit of Secret Santa. The organizer creates an event and invites people by email, everyone fills in a wishlist, and the app randomly decides who gives a gift to whom and emails each person their match.

- **No sign-up.** Participants open a personal link from the email and fill in a form.
- **A fair draw.** Nobody draws themselves; everyone gives to exactly one person and receives from exactly one.
- **Festive themes.** A Christmas theme works out of the box. A theme for any other occasion can be generated in Claude from a ready-made prompt and pasted into the panel.
- **Two languages.** Ukrainian by default, English via the switch in the top corner.
- **You own the data.** Addresses and wishlists live in the organizer's private Google Sheet, never in this repository.
- **Free to run.** The site is hosted on GitHub Pages, the backend runs on Google Apps Script.

## How it works

| Part | Location | Role |
| --- | --- | --- |
| Site | `docs/` (GitHub Pages) | Participant form, organizer panel, themes |
| Backend | `backend/Code.gs` (Google Apps Script), one per organizer | Stores data, runs the draw, sends emails |
| Data | The organizer's Google Sheet | Events, participants, wishlists, pairs |

## Getting started as an organizer

All you need is a Google account: emails are sent from it and the sheet with your data lives in it. No programming is required.

1. **Create your sheet.** Open the organizer panel (`…/admin.html`) and click **Create my sheet**. Google offers to copy a ready-made sheet: click **Make a copy**.
2. **Open the “Wishlist → Set up” menu.** It appears at the top of the sheet a few seconds after it opens. The first time Google asks for permission: choose your account, on the "Google hasn't verified this app" screen click **Advanced → Go to …**, then **Allow**. This is expected, the script only runs inside your own sheet. Then open the menu once more.
3. **Save your organizer key.** The window shows your secret key. Store it in a password manager: it is shown only once.
4. **Turn on the backend.** The window lists five short steps: **Extensions → Apps Script → Deploy → New deployment**, type **Web app**, "Execute as: Me", "Who has access: Anyone", **Deploy**. Copy the web app URL and paste it into the window.
5. **Open your panel link.** The window gives you the link to your organizer panel. Bookmark it and sign in with your key.

"Who has access: Anyone" only means the site can talk to the backend. Nobody but you can see the sheet: the backend returns data only for the organizer key or a participant's personal link.

Lost the key? In the sheet choose **Wishlist → New organizer key**. The old key stops working.

## For the site owner (once)

1. **Publish the site.** In the repository open **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/docs`. If this is your own fork, set its address in `DEFAULT_SITE_URL` in `backend/src/main.js` and run `npm run build`.
2. **Create the template sheet.** Open [sheets.new](https://sheets.new), go to **Extensions → Apps Script**, replace the editor contents with [`backend/Code.gs`](backend/Code.gs) and save. Do not run the setup in the template. Share the sheet as "Anyone with the link: Viewer".
3. **Publish the copy link.** Take the sheet address, replace the trailing `/edit…` with `/copy`, put it into `templateUrl` in [`docs/js/config.js`](docs/js/config.js) and push.

Copies do not update themselves. After a backend change, replace the code in the template; an organizer with an existing copy pastes the new `Code.gs` and publishes a new version: **Deploy → Manage deployments → Edit → Version: New version → Deploy**. The address and all links stay the same.

## Themes

A theme is data, not code: a single JSON object with colours, fonts, background, decorations and texts, described by [`docs/themes/schema.json`](docs/themes/schema.json). In the panel, open an event, go to the **Theme** tab, describe the occasion, copy the generated prompt into a new Claude conversation and paste the reply back. The app finds the JSON, validates it in the browser and on the backend, shows a preview of the site and the email on desktop and phone, and applies it to the event. HTML, CSS, JavaScript, unknown fields and links are rejected, and a broken theme never replaces a working one.

## Limits

- A regular Gmail account can send up to **100 emails a day** through Apps Script (Google Workspace: 1,500). Each participant gets at least two emails, so plan for about 45 participants a day on regular Gmail. If the limit runs out, retry the next day: only the missing emails are sent and the pairs do not change.
- Up to 200 participants per event; the draw needs at least 3.

## Security and privacy

- Addresses, wishlists and pairs are stored only in the organizer's Google Sheet. Keep its sharing set to **Restricted** and turn on Google 2-Step Verification.
- The organizer key is generated automatically for each sheet and lives in Script Properties, not in code. The backend code in links (`#a=…`) is not a secret: without the key or a personal token the backend returns nothing. Sign-in is blocked for 15 minutes after 5 failed attempts.
- Personal links contain a long random token; only its SHA-256 hash is stored. Every re-sent email issues a new link and invalidates the old one.
- A participant sees only their own wishlist and that of the person they give to.
- **To be clear:** the owner of the Google account can technically open the sheet and see everything, including who gives to whom.
- Delete the event in the panel once it is over; all of its data goes with it.

## Development

Requires only [Node.js](https://nodejs.org) 20+; there are no dependencies.

```bash
npm test       # build backend/Code.gs and run the tests
npm run dev    # local site at http://localhost:8080, no Google needed
npm run build  # build backend/Code.gs only
```

The local server runs the real backend in memory against mocked Google services. No email is sent; messages are listed at `http://localhost:8080/__mail`. The local organizer key is `local-test-key-12345`.
