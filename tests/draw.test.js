const test = require('node:test');
const assert = require('node:assert');
const { drawPairs, shuffleList } = require('../backend/src/draw.js');

function checkPairs(ids, pairs) {
  const givers = Object.keys(pairs);
  assert.strictEqual(givers.length, ids.length, 'кожен дарує рівно одній людині');
  const receivers = new Set(Object.values(pairs));
  assert.strictEqual(receivers.size, ids.length, 'кожен отримує рівно від однієї людини');
  for (const id of ids) {
    assert.ok(id in pairs, 'кожен учасник є дарувальником');
    assert.ok(receivers.has(pairs[id]));
    assert.notStrictEqual(pairs[id], id, 'ніхто не дарує сам собі');
  }
  // Одне коло: пройшовши за парами, обходимо всіх.
  let current = ids[0];
  const visited = new Set();
  do {
    visited.add(current);
    current = pairs[current];
  } while (current !== ids[0]);
  assert.strictEqual(visited.size, ids.length, 'усі учасники в одному колі');
}

test('жеребкування коректне для груп від 3 до 200 осіб', () => {
  for (let n = 3; n <= 200; n++) {
    const ids = Array.from({ length: n }, (_, i) => 'p' + i);
    for (let run = 0; run < 5; run++) checkPairs(ids, drawPairs(ids));
  }
});

test('менше трьох учасників: помилка', () => {
  assert.throws(() => drawPairs([]));
  assert.throws(() => drawPairs(['a']));
  assert.throws(() => drawPairs(['a', 'b']));
  assert.throws(() => drawPairs(null));
});

test('дублікати учасників: помилка', () => {
  assert.throws(() => drawPairs(['a', 'b', 'a']));
});

test('вхідний список не змінюється', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  const copy = ids.slice();
  drawPairs(ids);
  shuffleList(ids);
  assert.deepStrictEqual(ids, copy);
});

test('результат випадковий: для 3 осіб трапляються обидва можливі кола', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) seen.add(drawPairs(['a', 'b', 'c']).a);
  assert.deepStrictEqual([...seen].sort(), ['b', 'c']);
});

test('перемішування рівномірне (Фішер-Єйтс)', () => {
  const counts = {};
  const runs = 12000;
  for (let i = 0; i < runs; i++) {
    const key = shuffleList([1, 2, 3]).join('');
    counts[key] = (counts[key] || 0) + 1;
  }
  assert.strictEqual(Object.keys(counts).length, 6);
  for (const key of Object.keys(counts)) {
    assert.ok(Math.abs(counts[key] - runs / 6) < runs / 6 * 0.15, 'перестановка ' + key + ' трапляється приблизно в 1/6 випадків');
  }
});

test('з фіксованим генератором результат відтворюваний', () => {
  const fixed = () => 0;
  assert.deepStrictEqual(drawPairs(['a', 'b', 'c', 'd'], fixed), drawPairs(['a', 'b', 'c', 'd'], fixed));
});
