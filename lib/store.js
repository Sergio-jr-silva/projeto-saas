// Armazenamento local (JSON, gravação atômica) dos dados do aplicativo. O BM.FDB nunca é alterado.
const fs = require('fs');
const path = require('path');
const config = require('./config');

const FILE = path.join(config.dataDir, 'store.json');
const DEFAULTS = {
  seq: { cotacao: 0, fornecedor: 0 },
  config: {
    empresa: 'Minha Empresa', cnpj: '', contato: '', email: '',
    baseUrl: `http://localhost:${config.port}`,
    leadTimePadrao: 3,        // dias de entrega quando o fornecedor não informa
    diasSeguranca: 7,         // dias extras de cobertura antes de alertar "baixo"
    diasCobertura: 15,        // cobertura desejada ao sugerir quantidade
    janelaGiro: 90,           // informativo
    validadeDias: 7,          // validade do link/código
    creditoIcms: false,       // considerar crédito de ICMS no custo efetivo
  },
  fornecedores: [],           // fornecedores cadastrados pelo app
  overrides: {},              // contatos complementares de fornecedores do BM (email, whatsapp...)
  cotacoes: [],
};

let data = null;
function load() {
  if (data) return data;
  try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { data = {}; }
  data = { ...DEFAULTS, ...data, config: { ...DEFAULTS.config, ...(data.config || {}) }, seq: { ...DEFAULTS.seq, ...(data.seq || {}) } };
  return data;
}
function save() {
  fs.mkdirSync(config.dataDir, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1));
  fs.renameSync(tmp, FILE);
}
module.exports = { get: load, save };

