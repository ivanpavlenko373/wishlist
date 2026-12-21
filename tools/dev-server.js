/*
 * Локальний сервер для перевірки сайту без Google.
 * Запуск: node tools/dev-server.js   →   http://localhost:8080/
 * Справжній backend/Code.gs працює в пам'яті з імітацією сервісів Google:
 * листи нікуди не надсилаються, їх видно на http://localhost:8080/__mail
 * Ключ організатора для локальної перевірки: local-test-key-12345
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { createGas } = require('../tests/gas-mock.js');

const PORT = Number(process.env.PORT || 8080);
const docs = path.join(__dirname, '..', 'docs');
const gas = createGas({ key: 'local-test-key-12345', quota: Number(process.env.QUOTA || 100) });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/api') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; if (body.length > 300000) req.destroy(); });
    req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(gas.context.doPost({ postData: { contents: body } }).getContent());
    });
    return;
  }
  if (url.pathname === '/__mail') {
    const format = url.searchParams.get('format');
    if (format === 'json') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(gas.state.mail));
      return;
    }
    const index = url.searchParams.get('i');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    if (index != null && gas.state.mail[index]) { res.end(gas.state.mail[index].htmlBody); return; }
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    res.end('<meta charset="utf-8"><h1>Тестові листи (' + gas.state.mail.length + ')</h1><ol>' + gas.state.mail.map((m, i) =>
      '<li><a href="/__mail?i=' + i + '">' + esc(m.subject) + '</a> → ' + esc(m.to) + '</li>').join('') + '</ol>');
    return;
  }
  let file = path.normalize(path.join(docs, decodeURIComponent(url.pathname)));
  if (!file.startsWith(docs)) { res.writeHead(403); res.end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Не знайдено'); return; }
    res.writeHead(200, { 'Content-Type': (TYPES[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log('Сайт: http://localhost:' + PORT + '/');
  console.log('Панель: http://localhost:' + PORT + '/admin.html (ключ: local-test-key-12345)');
  console.log('Листи: http://localhost:' + PORT + '/__mail');
});
