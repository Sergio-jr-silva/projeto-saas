const path = require('path');
const root = path.resolve(__dirname, '..');
module.exports = {
  root,
  dataDir: process.env.DATA_DIR || path.join(root, 'data'),
  port: Number(process.env.PORT || 3000),
  fb: {
    host: process.env.FB_HOST || '127.0.0.1',
    port: Number(process.env.FB_PORT || 3050),
    database: process.env.FB_DATABASE || path.join(root, 'BM.FDB'),
    user: process.env.FB_USER || 'SYSDBA',
    password: process.env.FB_PASSWORD || 'masterkey',
  },
};
