// Inspeciona o schema do BM.FDB (somente leitura). Uso: node tools/inspect.js [TABELA]
const Firebird = require('node-firebird');
const path = require('path');
const opts = {
  host: '127.0.0.1', port: 3050,
  database: path.resolve(__dirname, '..', 'BM.FDB'),
  user: 'SYSDBA', password: 'masterkey', lowercase_keys: true, role: null, pageSize: 4096,
};
const q = (db, sql, p = []) => new Promise((res, rej) => db.query(sql, p, (e, r) => (e ? rej(e) : res(r))));
Firebird.attach(opts, async (err, db) => {
  if (err) { console.error('ERRO CONEXAO:', err.message); process.exit(1); }
  try {
    const t = process.argv[2];
    if (!t) {
      const r = await q(db, `select trim(rdb$relation_name) n from rdb$relations where rdb$system_flag=0 and rdb$view_blr is null order by 1`);
      console.log(r.map(x => x.n).join(' '));
    } else {
      const r = await q(db, `select trim(rf.rdb$field_name) f, f.rdb$field_type t, f.rdb$field_length l, f.rdb$field_scale s from rdb$relation_fields rf join rdb$fields f on f.rdb$field_name=rf.rdb$field_source where rf.rdb$relation_name=? order by rf.rdb$field_position`, [t]);
      console.log(r.map(x => `${x.f}:${x.t}/${x.l}/${x.s}`).join('\n'));
    }
  } catch (e) { console.error(e.message); }
  db.detach();
});

