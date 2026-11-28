// Criptografia: AES-256-GCM. Cada pedido tem um código aleatório; a chave dos dados é derivada dele (scrypt).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const config = require('./config');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem caracteres ambíguos (0/O, 1/I)

function masterKey() {
  const f = path.join(config.dataDir, 'secret.key');
  if (!fs.existsSync(f)) {
    fs.mkdirSync(config.dataDir, { recursive: true });
    fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  return Buffer.from(fs.readFileSync(f, 'utf8').trim(), 'hex');
}
const MASTER = masterKey();

function generateCode() {
  let s = '';
  for (let i = 0; i < 16; i++) { s += ALPHABET[crypto.randomInt(ALPHABET.length)]; if (i % 4 === 3 && i < 15) s += '-'; }
  return s; // 16 caracteres de 32 símbolos = 80 bits
}
const normalizeCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const publicId = () => crypto.randomBytes(18).toString('base64url');
const newSalt = () => crypto.randomBytes(16).toString('base64');
const deriveKey = (code, salt) => crypto.scryptSync(normalizeCode(code), Buffer.from(salt, 'base64'), 32, { N: 16384, r: 8, p: 1 });

function encrypt(obj, key) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return `${iv.toString('base64')}.${c.getAuthTag().toString('base64')}.${data.toString('base64')}`;
}
function decrypt(str, key) {
  const [iv, tag, data] = String(str).split('.').map((x) => Buffer.from(x, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(data), d.final()]).toString('utf8'));
}
const sealWithMaster = (obj) => encrypt(obj, MASTER);
const openWithMaster = (s) => decrypt(s, MASTER);

module.exports = { generateCode, normalizeCode, publicId, newSalt, deriveKey, encrypt, decrypt, sealWithMaster, openWithMaster };

