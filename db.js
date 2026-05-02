const fs   = require('fs');
const path = require('path');
const DB_FILE = path.join(__dirname, 'k2-data.json');

function load() {
  try { if (fs.existsSync(DB_FILE)) return JSON.parse(fs.readFileSync(DB_FILE,'utf8')); }
  catch(e) { console.error('db load:', e.message); }
  return {};
}
function save(store) {
  try { fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf8'); }
  catch(e) { console.error('db save:', e.message); }
}
module.exports = {
  get(key)          { const s=load(); return s[key]!==undefined ? JSON.stringify(s[key]) : null; },
  set(key, jsonStr) { const s=load(); s[key]=JSON.parse(jsonStr); save(s); },
  del(key)          { const s=load(); delete s[key]; save(s); }
};
