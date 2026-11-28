// Executa uma consulta SQL (somente leitura): node tools/q.js "select ..."
const Firebird = require('node-firebird');
const path = require('path');
Firebird.attach({ host: '127.0.0.1', port: 3050, database: path.resolve(__dirname, '..', 'BM.FDB'), user: 'SYSDBA', password: 'masterkey', lowercase_keys: true }, (err, db) => {
  if (err) { console.error(err.message); process.exit(1); }
  db.query(process.argv[2], (e, r) => { if (e) console.error(e.message); else console.log(JSON.stringify(r, (k, v) => Buffer.isBuffer(v) ? '[blob]' : v, 1)); db.detach(); });
});

