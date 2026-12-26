/**
 * Dashboard Sales & Marketing - server
 * Spreadsheet = database. Skrip ini menempel pada spreadsheet dan melayani halaman di GitHub Pages.
 * Token MOKA disimpan di Script Properties (MOKA_ACCESS_TOKEN) dan tidak pernah dikirim ke browser.
 */
var MOKA = 'https://api.mokapos.com', TZ = 'Asia/Makassar';
var BR = ['TK', 'MYNO', 'GRAFIKA', 'MAMU'], GRAFIKA = '1172886';
var TOLERANSI = 100;          // selisih rupiah per toko per hari yang masih dianggap pembulatan
var HARI_KATEGORI = 45;       // rincian kategori yang dikirim ke browser; periode lebih lama diambil saat diminta

/* ---------- struktur sheet: [field, judul kolom, tipe]  s=teks n=angka b=ya/tidak j=JSON ---------- */
var AK = [['by', 'Diisi Oleh', 's'], ['at', 'Waktu Simpan', 'n']];
var COL = {
  leads: { sheet: 'Lead', cols: [['id', 'ID', 's'], ['date', 'Tanggal', 's'], ['campaign', 'Campaign', 's'], ['channel', 'Channel', 's'], ['source', 'Sumber', 's'], ['brand', 'Brand', 's'], ['store', 'Toko', 's'], ['name', 'Nama Pelanggan', 's'], ['contact', 'Kontak', 's'], ['lead', 'Status Lead', 's'], ['conv', 'Status Konversi', 's'], ['value', 'Nilai Pembelian Pertama', 'n'], ['pic', 'PIC', 's']].concat(AK) },
  customers: { sheet: 'Pelanggan', cols: [['id', 'ID', 's'], ['cid', 'ID Pelanggan', 's'], ['name', 'Nama', 's'], ['phone', 'Telepon', 's'], ['email', 'Email', 's'], ['gender', 'Gender', 's'], ['dob', 'Tanggal Lahir', 's'], ['location', 'Lokasi', 's'], ['store', 'Toko', 's'], ['first', 'Pembelian Pertama', 's'], ['last', 'Pembelian Terakhir', 's'], ['trx', 'Total Transaksi', 'n'], ['spend', 'Total Belanja', 'n'], ['brand', 'Brand Favorit', 's'], ['status', 'Status', 's'], ['source', 'Sumber', 's'], ['pic', 'PIC CRM', 's']].concat(AK) },
  crm: { sheet: 'Aktivitas CRM', cols: [['id', 'ID', 's'], ['date', 'Tanggal', 's'], ['customer', 'Pelanggan', 's'], ['type', 'Jenis Aktivitas', 's'], ['pic', 'PIC', 's'], ['desc', 'Keterangan', 's'], ['follow', 'Tanggal Follow Up', 's'], ['status', 'Status', 's'], ['outcome', 'Hasil', 's']].concat(AK) },
  campaigns: { sheet: 'Campaign', cols: [['id', 'ID', 's'], ['name', 'Nama Campaign', 's'], ['objective', 'Tujuan', 's'], ['brand', 'Brand', 's'], ['start', 'Mulai', 's'], ['end', 'Selesai', 's'], ['channel', 'Channel', 's'], ['status', 'Status', 's'], ['budget', 'Budget', 'n'], ['spend', 'Realisasi Biaya', 'n'], ['ads', 'Belanja Iklan', 'n'], ['target', 'Target Revenue', 'n'], ['reach', 'Reach', 'n'], ['engagement', 'Engagement', 'n'], ['leads', 'Leads', 'n'], ['newc', 'Pelanggan Baru', 'n'], ['revenue', 'Revenue Teratribusi', 'n'], ['pic', 'PIC', 's']].concat(AK) },
  expenses: { sheet: 'Biaya Marketing', cols: [['id', 'ID', 's'], ['date', 'Tanggal', 's'], ['campaign', 'Campaign', 's'], ['category', 'Kategori', 's'], ['brand', 'Brand', 's'], ['desc', 'Keterangan', 's'], ['amount', 'Nilai', 'n'], ['vendor', 'Vendor', 's'], ['pic', 'PIC', 's'], ['doc', 'Dokumen', 's'], ['status', 'Status', 's']].concat(AK) },
  actions: { sheet: 'Action Plan', cols: [['id', 'ID', 's'], ['kpi', 'KPI', 's'], ['pic', 'PIC', 's'], ['problem', 'Masalah', 's'], ['root', 'Akar Masalah', 's'], ['action', 'Tindakan', 's'], ['start', 'Mulai', 's'], ['due', 'Tenggat', 's'], ['expected', 'Hasil yang Diharapkan', 's'], ['progress', 'Progress', 'n'], ['status', 'Status', 's'], ['evidence', 'Bukti', 's']].concat(AK) },
  sync_logs: { sheet: 'Log Sinkron MOKA', cols: [['id', 'ID', 's'], ['from', 'Dari', 'n'], ['to', 'Sampai', 'n'], ['status', 'Status', 's'], ['records', 'Baris', 'n'], ['failed', 'Gagal', 'n'], ['diff', 'Selisih', 'n'], ['error', 'Pesan', 's']].concat(AK) },
  audit: { sheet: 'Audit Trail', cols: [['id', 'ID', 's'], ['act', 'Aksi', 's'], ['coll', 'Data', 's'], ['sum', 'Ringkasan', 's']].concat(AK) }
};
var DAY = { sheet: 'MOKA Harian', cols: [['d', 'Tanggal', 'n'], ['net', 'Revenue Bersih', 'n'], ['nt', 'Jumlah Nota', 'n'], ['partial', 'Hari Berjalan', 'b'], ['at', 'Waktu Tarik', 'n'], ['by', 'Oleh', 's'], ['rows', 'Toko x Brand (JSON)', 'j'], ['nota', 'Nota (JSON)', 'j'], ['cat', 'Kategori (JSON)', 'j'], ['unk', 'Outlet Belum Dipetakan (JSON)', 'j']] };
var CONF = { sheet: 'Pengaturan', cols: [['id', 'Kunci', 's'], ['value', 'Isi (JSON)', 'j']] };
var BASE = { sheet: 'Data Awal', cols: [['key', 'Data', 's'], ['part', 'Bagian', 'n'], ['isi', 'Isi', 's']] };
var USERS = { sheet: 'User', cols: [['id', 'Username', 's'], ['name', 'Nama', 's'], ['role', 'Peran', 's'], ['active', 'Aktif', 'b'], ['created', 'Dibuat', 's']] };
var KEYS = ['facts', 'ref', 'customers2026', 'register2026'];

/* ---------- peran: diperiksa di server untuk setiap baca dan tulis ---------- */
var ROLES = ['admin', 'bod', 'manager', 'sales', 'marketing', 'crm'];
var READ = { leads: ['admin', 'bod', 'manager', 'sales', 'marketing', 'crm'], customers: ['admin', 'bod', 'manager', 'sales', 'crm'], crm: ['admin', 'bod', 'manager', 'sales', 'crm'], campaigns: ROLES, expenses: ['admin', 'bod', 'manager', 'marketing'], actions: ['admin', 'bod', 'manager'], sync_logs: ['admin', 'manager'], audit: ['admin', 'manager'], customers2026: ['admin', 'bod', 'manager', 'sales', 'crm'], register2026: ['admin', 'bod', 'manager', 'marketing'] };
var WRITE = { leads: ['admin', 'manager', 'sales', 'crm'], customers: ['admin', 'manager', 'sales', 'crm'], crm: ['admin', 'manager', 'sales', 'crm'], campaigns: ['admin', 'manager', 'marketing'], expenses: ['admin', 'manager', 'marketing'], actions: ['admin', 'manager'], sync_logs: ['admin', 'manager'], config: ['admin'] };
var APPROVER = ['admin', 'manager'];
function need_(u, l) { if (!l || l.indexOf(u.role) < 0) fail_('Peran Anda tidak mengizinkan tindakan ini.'); }

/* ---------- utilitas ---------- */
var _ss = null;
function ss_() { return _ss = _ss || SpreadsheetApp.getActiveSpreadsheet(); }
function props_() { return PropertiesService.getScriptProperties(); }
function fail_(m) { var e = new Error(m); e.user = true; throw e; }
function has_(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function today_() { return Number(Utilities.formatDate(new Date(), TZ, 'yyyyMMdd')); }
function dt_(n) { return new Date(Date.UTC(Math.floor(n / 1e4), Math.floor(n / 100) % 100 - 1, n % 100)); }
function add_(n, k) { var d = dt_(n); d.setUTCDate(d.getUTCDate() + k); return d.getUTCFullYear() * 1e4 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
function dmy_(n) { return ('0' + n % 100).slice(-2) + '/' + ('0' + Math.floor(n / 100) % 100).slice(-2) + '/' + Math.floor(n / 1e4); }
function okDay_(n) { n = Number(n); if (!(n >= 20240101 && n <= today_()) || add_(n, 0) !== n) fail_('Tanggal tidak valid.'); return n; }
function bump_(c) { props_().setProperty('rev_' + c, String(Date.now()) + Math.floor(Math.random() * 1000)); }

function sheet_(def) {
  var sh = ss_().getSheetByName(def.sheet), n = def.cols.length;
  if (!sh) {
    sh = ss_().insertSheet(def.sheet, ss_().getSheets().length);
    if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
    def.cols.forEach(function (c, i) { sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat(c[2] === 'n' ? '0' : '@'); });
    sh.getRange(1, 1, 1, n).setNumberFormat('@').setValues([def.cols.map(function (c) { return c[1]; })]).setFontWeight('bold').setBackground('#0B1B36').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}
/* posisi kolom dibaca dari judulnya, jadi urutan kolom boleh diubah di spreadsheet */
function head_(sh, def) {
  var w = Math.max(1, sh.getLastColumn()), h = sh.getRange(1, 1, 1, w).getValues()[0].map(function (x) { return String(x).trim().toLowerCase(); });
  var pos = def.cols.map(function (c) { return h.indexOf(c[1].toLowerCase()); });
  if (pos.indexOf(-1) >= 0) fail_('Judul kolom "' + def.cols[pos.indexOf(-1)][1] + '" tidak ada di sheet ' + def.sheet + '. Kembalikan judul kolomnya.');
  return { w: w, pos: pos };
}
function inCell_(v, ty) {
  if (ty === 'b') return v === true || /^(true|ya|1|benar)$/i.test(String(v));
  if (v === '' || v === null || v === undefined) return ty === 'j' ? null : '';
  if (ty === 'n') { if (typeof v === 'number') return v; var s = String(v).replace(/\s/g, ''); if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.'); return s !== '' && isFinite(s) ? Number(s) : ''; }
  if (ty === 'j') { try { return JSON.parse(v); } catch (e) { return null; } }
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, ss_().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  return String(v);
}
function outCell_(v, ty) {
  if (ty === 'b') return v === true || v === 'true' ? 'TRUE' : 'FALSE';
  if (v === null || v === undefined || v === '') return '';
  if (ty === 'n') { var n = Number(v); return isFinite(n) ? n : ''; }
  var s = ty === 'j' ? JSON.stringify(v) : String(v);
  if (s.length > 49000) fail_('Isi terlalu panjang untuk satu sel spreadsheet.');
  return /^[=+']/.test(s) ? "'" + s : s;       // tanda petik di depan: spreadsheet menyimpannya sebagai teks, bukan rumus
}
function read_(def, lastN) {
  var sh = sheet_(def), last = sh.getLastRow(); if (last < 2) return [];
  var from = lastN ? Math.max(2, last - lastN + 1) : 2, h = head_(sh, def), v = sh.getRange(from, 1, last - from + 1, h.w).getValues(), out = [];
  for (var i = 0; i < v.length; i++) {
    var o = {}, any = false;
    for (var c = 0; c < def.cols.length; c++) { var x = v[i][h.pos[c]]; if (x !== '' && x !== null) any = true; o[def.cols[c][0]] = inCell_(x, def.cols[c][2]); }
    if (any) { o._r = i + from; out.push(o); }
  }
  return out;
}
function line_(def, h, o) { var r = new Array(h.w).fill(''); def.cols.forEach(function (c, i) { r[h.pos[i]] = outCell_(o[c[0]], c[2]); }); return r; }
function writeAt_(def, row, o) { var sh = sheet_(def), h = head_(sh, def); sh.getRange(row, 1, 1, h.w).setValues([line_(def, h, o)]); }
function append_(def, list) {
  if (!list.length) return; var sh = sheet_(def), h = head_(sh, def), at = sh.getLastRow() + 1, need = at + list.length - 1 - sh.getMaxRows();
  if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
  sh.getRange(at, 1, list.length, h.w).setValues(list.map(function (o) { return line_(def, h, o); }));
}
function removeRows_(def, rows) { var sh = sheet_(def); if (!rows.length) return; if (sh.getMaxRows() - rows.length < 2) sh.insertRowsAfter(sh.getMaxRows(), 5); rows.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); }); }
function strip_(o) { var r = {}; for (var k in o) if (k !== '_r') r[k] = o[k]; return r; }
function newId_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 16); }
function locked_(f) { var l = LockService.getScriptLock(); l.waitLock(25000); try { var r = f(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); } }

/* perubahan langsung di spreadsheet ikut terbaca dashboard */
function onEdit(e) { try { var n = e.range.getSheet().getName(); for (var c in COL) if (COL[c].sheet === n) bump_(c); if (n === CONF.sheet) bump_('config'); if (n === USERS.sheet) bump_('users'); } catch (x) { } }
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Dashboard S&M').addItem('1. Siapkan database', 'setup').addItem('2. Simpan token MOKA', 'simpanToken').addItem('Tarik data MOKA sekarang', 'tarikManual')
    .addSeparator().addItem('Lihat kode aktivasi admin', 'lihatKode').addToUi();
}

/* ---------- penyiapan ---------- */
function tell_(m) { try { SpreadsheetApp.getUi().alert(m); } catch (e) { console.log(m); } }
function setup() {
  var kode = locked_(function () {
    var p = props_(); for (var k in COL) sheet_(COL[k]); [DAY, CONF, BASE, USERS].forEach(sheet_);
    if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
    if (!p.getProperty('ADMIN_READY') && !p.getProperty('SETUP_CODE')) p.setProperty('SETUP_CODE', Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase());
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tarikOtomatis') ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('tarikOtomatis').timeBased().everyMinutes(30).create();
    var blank = ss_().getSheets().filter(function (s) { return /^(Sheet|Lembar)\s?1$/i.test(s.getName()) && s.getLastRow() === 0; })[0]; if (blank && ss_().getSheets().length > 1) ss_().deleteSheet(blank);
    return p.getProperty('SETUP_CODE');
  });
  tell_('Database siap. Data MOKA ditarik otomatis tiap 30 menit setelah token disimpan dan data awal dimuat.' + (kode ? '\n\nKode aktivasi admin: ' + kode : ''));
}
function simpanToken() {
  var ui = SpreadsheetApp.getUi(), r = ui.prompt('Token MOKA', 'Tempel access token MOKA. Token disimpan di Script Properties dan tidak tampil di sheet.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return; var t = r.getResponseText().trim().replace(/^Bearer\s+/i, ''); if (!t) return ui.alert('Token kosong, tidak ada yang disimpan.');
  var x = UrlFetchApp.fetch(MOKA + '/v1/profile/self', { headers: { Authorization: 'Bearer ' + t, Accept: 'application/json' }, muteHttpExceptions: true });
  if (x.getResponseCode() !== 200) return ui.alert('MOKA menolak token ini (HTTP ' + x.getResponseCode() + '). Token lama tidak diubah.');
  props_().setProperty('MOKA_ACCESS_TOKEN', t); CacheService.getScriptCache().remove('outlets'); ui.alert('Token diterima MOKA dan sudah disimpan.');
}
function tarikManual() { var s = tarikOtomatis(); tell_(s.msg); }
function lihatKode() { var c = props_().getProperty('SETUP_CODE'); tell_(c ? 'Kode aktivasi admin: ' + c : 'Admin sudah dibuat. Kode tidak berlaku lagi.'); }

/* ---------- MOKA ---------- */
function uang_(v) {
  if (v === null || v === undefined || v === '') return 0; if (typeof v === 'number') return v;
  var s = String(v).trim(), neg = /^\(.*\)$/.test(s); s = s.replace(/[()\s]|Rp|IDR/gi, ''); if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  var n = Number(s); if (!isFinite(n)) throw new Error('Nilai uang dari MOKA tidak terbaca: ' + v); return neg ? -Math.abs(n) : n;
}
/* beberapa panggilan sekaligus; 429 dan 5xx diulang sampai 4 kali. Hasil: [{ok,data,code,msg}] */
function moka_(paths) {
  var t = props_().getProperty('MOKA_ACCESS_TOKEN'); if (!t) fail_('Token MOKA belum disimpan. Buka spreadsheet, menu Dashboard S&M, Simpan token MOKA.');
  var out = new Array(paths.length), todo = paths.map(function (_, i) { return i; });
  for (var n = 0; n < 4 && todo.length; n++) {
    if (n) Utilities.sleep(1500 * Math.pow(2, n)); var next = [];
    for (var a = 0; a < todo.length; a += 8) {
      var part = todo.slice(a, a + 8), res;
      try { res = UrlFetchApp.fetchAll(part.map(function (i) { return { url: MOKA + paths[i], headers: { Authorization: 'Bearer ' + t, Accept: 'application/json' }, muteHttpExceptions: true }; })); }
      catch (e) { part.forEach(function (i) { out[i] = { ok: false, code: 0, msg: 'MOKA tidak dapat dihubungi' }; next.push(i); }); continue; }
      res.forEach(function (r, k) {
        var i = part[k], c = r.getResponseCode(), b = null; try { b = JSON.parse(r.getContentText()); } catch (e) { }
        var isi = b && typeof b === 'object' ? (has_(b, 'data') ? b.data : b) : null;    // jawaban profil tidak dibungkus "data"
        if (c === 200 && isi) { out[i] = { ok: true, data: isi }; return; }
        out[i] = { ok: false, code: c, msg: c === 401 ? 'Token MOKA ditolak atau kedaluwarsa' : c === 429 ? 'MOKA membatasi jumlah panggilan' : c === 200 ? 'Jawaban MOKA kosong' : 'MOKA HTTP ' + c };
        if (c === 429 || c >= 500 || c === 200) next.push(i);
      });
    }
    todo = next;
  }
  if (out.some(function (o) { return o.code === 401; })) fail_('Token MOKA ditolak atau kedaluwarsa. Simpan token baru lewat menu spreadsheet Dashboard S&M.');
  return out;
}
function cfg_() { var r = read_(CONF).filter(function (x) { return x.id === 'kpi'; })[0]; return r ? r.value : null; }
/* urutan toko harus sama dengan di halaman: daftar data awal, lalu toko baru dari Pengaturan */
function stores_(cfg) { var s = props_().getProperty('STORES'); if (!s) fail_('Data awal belum dimuat.'); return JSON.parse(s).concat(((cfg || {}).outlets || []).map(function (o) { return String(o.id); })); }
function brand_(cat, oid, map) { cat = String(cat || '').trim(); if (oid === GRAFIKA) return 'GRAFIKA'; if (has_(map, cat)) return map[cat]; return /MYNO/i.test(cat) ? 'MYNO' : /DEFECT|REJECT/i.test(cat) ? 'TK' : /MAMU/i.test(cat) ? 'MAMU' : 'TK'; }
function outlets_() {
  var c = CacheService.getScriptCache(), x = c.get('outlets'); if (x) return JSON.parse(x);
  var p = moka_(['/v1/profile/self'])[0]; if (!p.ok) throw new Error(p.msg); var o = moka_(['/v1/businesses/' + p.data.business_id + '/outlets'])[0]; if (!o.ok) throw new Error(o.msg);
  var L = o.data.outlets.filter(function (z) { return !z.is_deleted && !(z.end_date && new Date(z.end_date) < new Date(Date.now() - 864e5)); }).map(function (z) { return [String(z.id), z.name]; });
  c.put('outlets', JSON.stringify(L), 21600); return L;
}
function perKategori_(list) { var m = {}; list.forEach(function (r) { var k = String(r.category_name || '').trim() || 'Uncategorized', o = m[k] = m[k] || { category: k, net_sales: 0, cogs: 0, discount: 0, refund: 0, item_sold: 0 }; o.net_sales += uang_(r.net_sales); o.cogs += uang_(r.cogs); o.discount += uang_(r.discount); o.refund += uang_(r.refund); o.item_sold += Number(r.item_sold) || 0; }); return Object.keys(m).map(function (k) { return m[k]; }); }
/* satu hari penuh. Rincian item tiap toko dicocokkan dengan ringkasan resmi MOKA; hari yang tidak cocok tidak disimpan */
function ambilHari_(d) {
  var cfg = cfg_(), ST = stores_(cfg), gs = Number((cfg || {}).grafikaStart) || 20270101, map = JSON.parse(props_().getProperty('CATBRAND') || '{}'), q = 'start=' + encodeURIComponent(dmy_(d)) + '&end=' + encodeURIComponent(dmy_(d)), all = outlets_(), nm = {}; all.forEach(function (o) { nm[o[0]] = o[1]; });
  var ids = ST.filter(function (i) { return i !== GRAFIKA || d >= gs; }), sumIds = ids.concat(all.map(function (o) { return o[0]; }).filter(function (i) { return ST.indexOf(i) < 0; }));
  var it = function (i) { return '/v3/outlets/' + i + '/reports/item_sales?' + q + '&per_page=1000'; }, sm = function (i) { return '/v2/outlets/' + i + '/reports/sales_summary?' + q; };
  var res = moka_(ids.map(it).concat(sumIds.map(sm))), I = {}, S = {}; ids.forEach(function (i, k) { I[i] = res[k]; }); sumIds.forEach(function (i, k) { S[i] = res[ids.length + k]; });
  var tot = function (i) { return I[i].data.item_sales.reduce(function (a, r) { return a + uang_(r.net_sales); }, 0); }, beda = function (i) { return I[i].ok && S[i].ok ? tot(i) - uang_(S[i].data.net_sales) : null; };
  var ulang = ids.filter(function (i) { var b = beda(i); return b !== null && Math.abs(b) > TOLERANSI; });
  if (ulang.length) { Utilities.sleep(3000); var r2 = moka_(ulang.map(it).concat(ulang.map(sm))); ulang.forEach(function (i, k) { I[i] = r2[k]; S[i] = r2[ulang.length + k]; }); }
  var o = { d: d, rows: [], cat: [], nota: [], unk: [], bad: [], skip: [], diff: 0, net: 0, nt: 0, partial: d === today_() };
  ids.forEach(function (i) {
    var n = nm[i] || i, ix = ST.indexOf(i), b = beda(i); if (I[i].code === 403 && S[i].code === 403) { o.skip.push(ix); return; } if (b === null) { o.bad.push(n + ': ' + (I[i].msg || S[i].msg)); return; }
    if (Math.abs(b) > TOLERANSI && !o.partial) { o.bad.push(n + ': rincian item berbeda Rp' + Math.round(Math.abs(b)) + ' dari ringkasan MOKA'); return; } o.diff += b; var B = {};
    perKategori_(I[i].data.item_sales).forEach(function (r) { var k = BR.indexOf(brand_(r.category, i, map)), z = B[k] = B[k] || [0, 0, 0, 0, 0]; z[0] += r.net_sales; z[1] += r.cogs; z[2] += r.discount; z[3] += r.refund; z[4] += r.item_sold; o.cat.push([ix, k, r.category.replace(/\|/g, '/'), Math.round(r.net_sales), Math.round(r.cogs), r.item_sold].join('|')); });
    for (var k in B) { o.rows.push([ix, k].concat(B[k].map(Math.round)).join('|')); o.net += B[k][0]; }
    var t = Number(S[i].data.number_of_transactions) || 0; if (t) { o.nota.push(ix + '|' + t); o.nt += t; }
  });
  sumIds.slice(ids.length).forEach(function (i) { var x = S[i]; if (x.ok && uang_(x.data.net_sales)) o.unk.push([i, String(nm[i]).replace(/\|/g, '/'), uang_(x.data.net_sales)].join('|')); });
  o.diff = Math.round(o.diff); o.net = Math.round(o.net); return o;
}
function simpanHari_(o, by) { return locked_(function () { o.at = Date.now(); o.by = by; var old = read_(DAY).filter(function (x) { return x.d === o.d; })[0]; /* outlet yang langganan MOKA-nya berakhir (403) dilewati; penjualannya yang sudah tersimpan tidak ikut hilang */
  if (old && o.skip && o.skip.length) { var mine = function (t) { return o.skip.indexOf(Number(t.split('|')[0])) >= 0; }; ['rows', 'cat', 'nota'].forEach(function (k) { o[k] = o[k].concat((old[k] || []).filter(mine)); }); o.net = o.rows.reduce(function (a, t) { return a + Number(t.split('|')[2]); }, 0); }
  if (old) writeAt_(DAY, old._r, o); else append_(DAY, [o]); bump_('moka_days'); }); }
function status_(ok, msg) { var p = props_(), s = { ok: ok, msg: msg, at: Date.now() }; p.setProperty('MOKA_STATUS', JSON.stringify(s)); return s; }
/* jadwal 30 menit: hari yang belum ada, hari yang tadinya masih berjalan, hari ini, dan sekali sehari 3 hari terakhir (transaksi susulan) */
function tarikOtomatis() {
  var p = props_(), t0 = Date.now(), prev = JSON.parse(p.getProperty('MOKA_STATUS') || 'null');
  if (!p.getProperty('MOKA_ACCESS_TOKEN')) return status_(false, 'Token MOKA belum disimpan.'); if (!p.getProperty('AS_OF')) return status_(false, 'Data awal belum dimuat.');
  var td = today_(), have = {}, list = [], from = 0, rec = 0, err = '', nerr = 0, done = []; read_(DAY).forEach(function (x) { have[x.d] = x.partial ? 'p' : 'y'; });
  for (var d = add_(Number(p.getProperty('AS_OF')), 1); d <= td; d = add_(d, 1)) if (d === td || have[d] !== 'y') list.push(d);
  var deep = p.getProperty('DEEP') !== String(td) && Number(Utilities.formatDate(new Date(), TZ, 'H')) >= 4; if (deep) for (var k = 1; k <= 3; k++) { var e = add_(td, -k); if (list.indexOf(e) < 0) list.push(e); }
  list.sort(function (a, b) { return a - b; });
  for (var i = 0; i < list.length; i++) {
    if (Date.now() - t0 > 240000) { err = err || 'Sisa hari dilanjutkan pada jadwal berikutnya.'; break; }
    try { var o = ambilHari_(list[i]); if (o.bad.length) { nerr += o.bad.length; err = o.bad[0]; continue; } simpanHari_(o, 'Otomatis'); rec += o.rows.length; done.push(list[i]); } catch (x) { nerr++; err = String(x.message || x).slice(0, 200); if (/Token MOKA/.test(err)) break; }
  }
  if (deep && !nerr) p.setProperty('DEEP', String(td));
  var full = done.filter(function (x) { return x !== td; });
  if ((nerr && (!prev || prev.msg !== err)) || full.length) locked_(function () { append_(COL.sync_logs, [{ id: newId_(), by: 'Otomatis', at: Date.now(), from: list[0], to: list[list.length - 1], status: !nerr ? 'Sukses' : done.length ? 'Sebagian' : 'Gagal', records: rec, failed: nerr, diff: 0, error: nerr ? err : '' }]); bump_('sync_logs'); });
  return status_(!nerr, nerr ? err : done.length + ' hari ditarik, ' + rec + ' baris.');
}

/* ---------- login ---------- */
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function mac_(s) { return hex_(Utilities.computeHmacSha256Signature(s, props_().getProperty('SECRET'), Utilities.Charset.UTF_8)); }
function uname_(u) { u = String(u || '').trim().toLowerCase(); if (!/^[a-z0-9._-]{3,40}$/.test(u)) fail_('Username 3 sampai 40 karakter: huruf, angka, titik, garis bawah, atau strip.'); return u; }
function cred_(u) { var c = props_().getProperty('pw_' + u); return c ? JSON.parse(c) : null; }
function setCred_(u, salt, dk) { if (!/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{64}$/.test(dk)) fail_('Data password tidak valid.'); var c = cred_(u); props_().setProperty('pw_' + u, JSON.stringify({ s: salt, h: sha_(salt + dk + props_().getProperty('SECRET')), v: (c ? c.v : 0) + 1 })); }
function users_() { return read_(USERS); }
function user_(u) { return users_().filter(function (x) { return x.id === u; })[0] || null; }
function token_(u, long) { var c = cred_(u), b = Utilities.base64EncodeWebSafe(JSON.stringify({ u: u, v: c.v, e: Date.now() + (long ? 30 * 864e5 : 12 * 36e5) })); return b + '.' + mac_(b); }
function auth_(t) {
  var p = String(t || '').split('.'); if (p.length !== 2 || mac_(p[0]) !== p[1]) fail_('SESI'); var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString());
  var c = cred_(d.u); if (d.e < Date.now() || !c || c.v !== d.v) fail_('SESI'); var u = user_(d.u); if (!u || !u.active || ROLES.indexOf(u.role) < 0) fail_('SESI'); return u;
}
function pub_(u) { return { id: u.id, name: u.name, role: u.role }; }
function login_(q) {
  var u = uname_(q.user), ch = CacheService.getScriptCache(), k = 'try_' + u, n = Number(ch.get(k) || 0); if (n >= 8) fail_('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  var c = cred_(u), x = user_(u); if (!c || !x || !x.active || sha_(c.s + String(q.dk) + props_().getProperty('SECRET')) !== c.h) { ch.put(k, String(n + 1), 900); fail_('Username atau password salah.'); }
  ch.remove(k); return { token: token_(u, q.long === true), me: pub_(x) };
}
function aktivasi_(q) {
  var p = props_(), ch = CacheService.getScriptCache(), t = Number(ch.get('akt') || 0); if (t >= 10) fail_('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  if (p.getProperty('ADMIN_READY')) fail_('Admin sudah dibuat.'); if (!p.getProperty('SETUP_CODE') || String(q.kode || '').trim().toUpperCase() !== p.getProperty('SETUP_CODE')) { ch.put('akt', String(t + 1), 900); fail_('Kode aktivasi salah.'); }
  var id = uname_(q.user); setCred_(id, q.salt, q.dk); append_(USERS, [{ id: id, name: String(q.name || id).trim().slice(0, 60), role: 'admin', active: true, created: String(today_()) }]);
  p.setProperty('ADMIN_READY', '1'); p.deleteProperty('SETUP_CODE'); log_({ id: id }, 'Aktivasi', 'user', 'Admin pertama: ' + id); return { token: token_(id, false), me: pub_(user_(id)) };
}
function userPut_(q, u) {
  need_(u, ['admin']); var id = uname_(q.id), old = user_(id); if (ROLES.indexOf(q.role) < 0) fail_('Peran tidak dikenal.'); if (!String(q.name || '').trim()) fail_('Nama kosong.'); if (!old && !q.dk) fail_('Password awal wajib diisi.');
  if (q.create && old) fail_('Username sudah dipakai.'); if (id === u.id && (q.role !== 'admin' || q.active === false)) fail_('Anda tidak dapat menurunkan peran atau menonaktifkan akun sendiri.');
  var n = { id: id, name: String(q.name).trim().slice(0, 60), role: q.role, active: q.active !== false, created: old ? old.created : String(today_()) }; if (q.dk) setCred_(id, q.salt, q.dk); if (old) writeAt_(USERS, old._r, n); else append_(USERS, [n]);
  bump_('users'); log_(u, old ? 'Ubah' : 'Tambah', 'user', id + ', ' + n.role + (n.active ? '' : ', nonaktif') + (q.dk ? ', password diatur' : '')); return { users: users_().map(strip_) };
}

/* ---------- audit trail: ditulis server, tidak bisa dilewati dari browser ---------- */
function log_(u, act, coll, sum) { append_(COL.audit, [{ id: newId_(), by: u.id, at: Date.now(), act: act, coll: coll, sum: String(sum || '').slice(0, 400) }]); bump_('audit'); }
function ringkas_(coll, o) { return { leads: o.name, customers: o.name, crm: o.customer + ', ' + o.type, campaigns: o.name, expenses: o.campaign + ', Rp' + o.amount + ', ' + o.status, actions: o.kpi + ': ' + o.action }[coll] || ''; }
function beda_(def, a, b) { return def.cols.map(function (c) { var k = c[0]; return k === 'at' || k === 'by' || String(a[k]) === String(b[k]) ? null : c[1] + ': ' + String(a[k]).slice(0, 40) + ' → ' + String(b[k]).slice(0, 40); }).filter(Boolean).join('; '); }

/* ---------- baca & tulis ---------- */
function phone_(p) { var s = String(p || '').replace(/\D/g, ''); if (s.indexOf('62') === 0) s = s.slice(2); return s.replace(/^0+/, ''); }
function samar_(v) { v = String(v || ''); return v ? '•••' + v.slice(-3) : ''; }
function data_(q, u) {
  var P = props_().getProperties(), known = q.revs || {}, R = {}, out = {};
  Object.keys(COL).concat(['config', 'moka_days', 'users', 'base']).forEach(function (c) { if (READ[c] && READ[c].indexOf(u.role) < 0) return; R[c] = P['rev_' + c] || '1'; });
  Object.keys(R).forEach(function (c) {
    if (String(known[c]) === R[c] || c === 'base') return;
    if (c === 'config') { out.config = cfg_(); return; }
    if (c === 'users') return;
    if (c === 'moka_days') { var min = add_(today_(), -HARI_KATEGORI), since = Number(q.mat) || 0; out.moka_days = read_(DAY).filter(function (x) { return x.at > since; }).map(function (x) { var o = strip_(x); if (o.d < min) delete o.cat; delete o.nt; delete o.net; return o; }); return; }
    var L = read_(COL[c], c === 'audit' || c === 'sync_logs' ? 200 : 0).map(strip_);
    if (u.role === 'bod') L.forEach(function (o) { ['contact', 'phone', 'email'].forEach(function (k) { if (o[k]) o[k] = samar_(o[k]); }); });
    out[c] = L;
  });
  var res = { revs: R, data: out, me: pub_(u), moka: JSON.parse(P.MOKA_STATUS || 'null'), token: !!P.MOKA_ACCESS_TOKEN, siap: !!P.AS_OF };
  if (READ.audit.indexOf(u.role) >= 0 && known.users !== R.users) { var U = users_(); res.names = {}; U.forEach(function (x) { res.names[x.id] = x.name; }); if (u.role === 'admin') res.users = U.map(strip_); }
  return res;
}
function base_(u) {
  var R = {}, o = {}; read_(BASE).forEach(function (x) { if (READ[x.key] && READ[x.key].indexOf(u.role) < 0) return; (R[x.key] = R[x.key] || [])[x.part] = x.isi.slice(1); });
  KEYS.forEach(function (k) { if (R[k]) o[k] = R[k].join(''); }); return { rev: props_().getProperty('rev_base') || '1', isi: o };
}
function seed_(q, u) {
  need_(u, ['admin']); if (KEYS.indexOf(q.key) < 0) fail_('Jenis data awal tidak dikenal.'); var j; try { j = JSON.parse(q.isi); } catch (e) { fail_('File data awal rusak.'); }
  var p = props_();
  if (q.key === 'facts') { if (!Array.isArray(j.rows) || !/^\d{4}-\d\d-\d\d$/.test(j.asOf)) fail_('Data penjualan tidak sesuai format.'); }
  if (q.key === 'ref') { if (!Array.isArray(j.stores) || !j.catBrand || !j.t27) fail_('Data referensi tidak sesuai format.'); }
  var old = read_(BASE).filter(function (x) { return x.key === q.key; }).map(function (x) { return x._r; }), L = []; for (var i = 0, n = 0; i < q.isi.length; i += 45000) L.push({ key: q.key, part: n++, isi: '~' + q.isi.slice(i, i + 45000) });
  append_(BASE, L); removeRows_(BASE, old);
  if (q.key === 'facts') p.setProperty('AS_OF', j.asOf.replace(/-/g, '')); if (q.key === 'ref') { p.setProperty('STORES', JSON.stringify(j.stores.map(function (s) { return s.id; }))); p.setProperty('CATBRAND', JSON.stringify(j.catBrand)); }
  bump_('base'); log_(u, 'Muat', 'data awal', q.key + ', ' + Math.round(q.isi.length / 1024) + ' KB'); return { ok: 1 };
}
function putCfg_(v, u) {
  need_(u, WRITE.config); if (!v || typeof v !== 'object' || !v.w || !v.rev) fail_('Pengaturan tidak lengkap.');
  var w = 0; for (var k in v.w) w += Number(v.w[k]); if (Math.abs(w - 100) > .01) fail_('Total bobot KPI harus 100%.'); for (var b in v.rev) if (!(Number(v.rev[b]) >= 0)) fail_('Target revenue tidak valid.');
  var old = read_(CONF).filter(function (x) { return x.id === 'kpi'; })[0], o0 = ((old || {}).value || {}).outlets || [], o1 = v.outlets || []; if (o1.some(function (o) { return !/^\d{4,12}$/.test(String(o.id)); })) fail_('ID outlet harus angka.');
  for (var i = 0; i < Math.min(o0.length, o1.length); i++) if (String(o0[i].id) !== String(o1[i].id)) fail_('Urutan toko baru berubah. Muat ulang halaman.');
  if (old) writeAt_(CONF, old._r, { id: 'kpi', value: v }); else append_(CONF, [{ id: 'kpi', value: v }]); bump_('config');
  var a = (old || {}).value || {}, ch = Object.keys(v).filter(function (k) { return JSON.stringify(a[k]) !== JSON.stringify(v[k]); }).map(function (k) { return k + (['rev', 'gp', 'opex', 'portion', 'w', 'outlets'].indexOf(k) >= 0 ? ': ' + JSON.stringify(a[k] === undefined ? null : a[k]).slice(0, 90) + ' → ' + JSON.stringify(v[k]).slice(0, 90) : ''); });
  log_(u, 'Ubah', 'pengaturan', ch.join('; ') || 'tidak ada perubahan'); return { doc: v };
}
function put_(q, u) {
  var coll = String(q.coll), id = String(q.id || ''), set = q.data || {}; if (coll === 'config') return putCfg_(set, u);
  var def = COL[coll]; if (!def || coll === 'audit') fail_('Jenis data tidak dikenal.'); need_(u, WRITE[coll]); if (!/^[A-Za-z0-9_-]{4,40}$/.test(id)) fail_('ID tidak valid.');
  var L = coll === 'sync_logs' ? [] : read_(def), old = L.filter(function (o) { return o.id === id; })[0] || null, o = {};
  if (q.edit && !old) fail_('Data ini sudah dihapus pengguna lain.');
  def.cols.forEach(function (c) { var k = c[0], v = has_(set, k) ? set[k] : old ? old[k] : ''; if (c[2] === 'n') { if (v !== '' && v !== null && !isFinite(Number(v))) fail_(c[1] + ' harus angka.'); v = v === '' || v === null ? '' : Number(v); if (v < 0 && k !== 'diff') fail_(c[1] + ' tidak boleh negatif.'); } else v = String(v === null || v === undefined ? '' : v).slice(0, 4000); o[k] = v; });
  o.id = id; o.by = u.id; o.at = Date.now();
  if (coll === 'expenses' && APPROVER.indexOf(u.role) < 0) { if (o.status !== 'Diajukan') fail_('Hanya Manager atau Admin yang bisa menyetujui biaya.'); if (old && old.status !== 'Diajukan') fail_('Biaya yang sudah diproses tidak bisa diubah.'); }
  if (coll === 'leads' || coll === 'customers') {
    var by = (cfg_() || {}).uniq || 'phone', key = function (x) { return by === 'phone' ? phone_(coll === 'leads' ? x.contact : x.phone) : by === 'email' ? String(x.email || '').toLowerCase() : String(x.name || '').trim().toLowerCase(); }, kk = key(o);
    if (kk && L.some(function (x) { return x.id !== id && key(x) === kk; })) fail_('Sudah ada pelanggan dengan data unik yang sama.');
  }
  if (old) writeAt_(def, old._r, o); else append_(def, [o]); bump_(coll); if (coll !== 'sync_logs') log_(u, old ? 'Ubah' : 'Tambah', coll, ringkas_(coll, o) + (old ? ' | ' + beda_(def, old, o) : '')); return { doc: o };
}
function del_(q, u) {
  var def = COL[q.coll]; if (!def || q.coll === 'audit' || q.coll === 'sync_logs') fail_('Jenis data tidak dikenal.'); need_(u, WRITE[q.coll]); var o = read_(def).filter(function (x) { return x.id === q.id; })[0]; if (!o) return { ok: 1 };
  if (q.coll === 'expenses' && APPROVER.indexOf(u.role) < 0 && o.status !== 'Diajukan') fail_('Biaya yang sudah diproses tidak bisa dihapus.');
  removeRows_(def, [o._r]); bump_(q.coll); log_(u, 'Hapus', q.coll, ringkas_(q.coll, o)); return { ok: 1 };
}
function tarik_(q, u) { need_(u, ['admin', 'manager']); var o = ambilHari_(okDay_(q.d)); if (!o.bad.length) simpanHari_(o, u.id); return { rows: o.rows, bad: o.bad, diff: o.diff }; }
function kategori_(q) {
  var a = okDay_(q.dari), b = okDay_(q.sampai), id = String(q.outlet); if (a > b) fail_('Tanggal tidak valid.'); if (stores_(cfg_()).indexOf(id) < 0) fail_('Toko tidak dikenal.');
  var r = moka_(['/v3/outlets/' + id + '/reports/item_sales?start=' + encodeURIComponent(dmy_(a)) + '&end=' + encodeURIComponent(dmy_(b)) + '&per_page=1000'])[0]; if (!r.ok) fail_(r.msg);
  var L = perKategori_(r.data.item_sales); return { rows_total: L.length, rows: L, errors: [] };
}

/* ---------- pintu masuk web ---------- */
function doGet() { return json_({ ok: true, app: 'Dashboard Sales & Marketing', siap: !!props_().getProperty('SECRET') }); }
function doPost(e) {
  try { return json_({ ok: true, r: handle_(JSON.parse(e.postData.contents)) }); }
  catch (x) { if (!x.user) console.error(x && x.stack || x); return json_({ ok: false, e: x.user ? x.message : /lock/i.test(String(x)) ? 'Server sedang sibuk. Coba lagi.' : 'Server gagal memproses permintaan. ' + String(x.message || x).slice(0, 160) }); }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function handle_(q) {
  var p = props_(); if (!p.getProperty('SECRET')) fail_('Database belum disiapkan. Buka spreadsheet, menu Dashboard S&M, Siapkan database.');
  if (q.a === 'status') return { admin: !!p.getProperty('ADMIN_READY') };
  if (q.a === 'salt') { var n = uname_(q.user), c = cred_(n); return { salt: c ? c.s : mac_('salt' + n).slice(0, 32) }; }
  if (q.a === 'login') return login_(q);
  if (q.a === 'aktivasi') return locked_(function () { return aktivasi_(q); });
  var u = auth_(q.t0);
  if (q.a === 'data') return data_(q, u);
  if (q.a === 'base') return base_(u);
  if (q.a === 'tarik') return tarik_(q, u);
  if (q.a === 'kategori') return kategori_(q);
  if (q.a === 'put') return locked_(function () { return put_(q, u); });
  if (q.a === 'del') return locked_(function () { return del_(q, u); });
  if (q.a === 'seed') return locked_(function () { return seed_(q, u); });
  if (q.a === 'user') return locked_(function () { return userPut_(q, u); });
  if (q.a === 'password') return locked_(function () { var c = cred_(u.id); if (sha_(c.s + String(q.lama) + p.getProperty('SECRET')) !== c.h) fail_('Password lama salah.'); setCred_(u.id, q.salt, q.dk); return { token: token_(u.id, false), me: pub_(u) }; });
  fail_('Permintaan tidak dikenal.');
}
