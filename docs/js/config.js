/*
 * Налаштування сайту. Тут не має бути ключів, адрес учасників чи даних.
 *
 * templateUrl: посилання «Створити копію» на таблицю-шаблон із вбудованим кодом
 *   (https://docs.google.com/spreadsheets/d/…/copy). Шаблон порожній і публічний.
 * apiUrl: зазвичай порожній. Кожен організатор має власний бекенд, і сайт дізнається
 *   про нього з посилання на панель (admin.html#a=…). Заповнюйте лише якщо сайт
 *   обслуговує один-єдиний бекенд: адреса веб-додатка Apps Script, що закінчується на /exec.
 */
window.WISHLIST_CONFIG = {
  templateUrl: 'https://docs.google.com/spreadsheets/d/1m6QD9ZtvorZYr-FpPEFBusI0rVecNpLTIoClyzFEJwE/copy',
  apiUrl: ''
};
