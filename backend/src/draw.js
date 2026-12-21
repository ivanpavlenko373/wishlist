/*
 * Жеребкування: перемішати список (Фішер-Єйтс), кожен дарує наступному, останній першому.
 * Так ніхто не дарує сам собі, кожен дарує рівно одній людині й отримує рівно від однієї.
 */

/** Перемішує копію масиву. random: функція, що повертає число в [0, 1). */
function shuffleList(list, random) {
  var rnd = random || Math.random;
  var a = list.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1));
    var tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

/**
 * Повертає об'єкт { дарувальник: отримувач } для списку унікальних ідентифікаторів.
 * Кидає помилку, якщо учасників менше трьох або є дублікати.
 */
function drawPairs(ids, random) {
  if (!Array.isArray(ids) || ids.length < 3) {
    throw new Error('Для жеребкування потрібно щонайменше 3 учасники.');
  }
  var seen = {};
  ids.forEach(function (id) {
    var key = String(id);
    if (seen[key]) throw new Error('У списку учасників є дублікати.');
    seen[key] = true;
  });
  var order = shuffleList(ids, random);
  var pairs = {};
  for (var i = 0; i < order.length; i++) {
    pairs[order[i]] = order[(i + 1) % order.length];
  }
  return pairs;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { shuffleList: shuffleList, drawPairs: drawPairs };
}
