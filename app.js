const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');

const { sequelize } = require('./models');
const { isiDataAwal } = require('./services/liga');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Template inheritance: semua halaman otomatis dibungkus views/layout.ejs
app.use(expressLayouts);
app.set('layout', 'layout');

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Pesan sukses/gagal lewat query string
app.use((req, res, next) => {
  res.locals.pesan = req.query.pesan || null;
  res.locals.jenisPesan = req.query.jenis === 'gagal' ? 'gagal' : 'sukses';
  res.locals.halamanAktif = req.path;
  next();
});

app.use('/', routes);

app.use((req, res) => {
  res.status(404).render('404', { title: 'Tidak ditemukan' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('404', { title: 'Terjadi kesalahan', pesanGalat: err.message });
});

async function mulai() {
  await sequelize.sync(); // buat tabel kalau belum ada
  await isiDataAwal(); // isi 4 tim contoh kalau masih kosong
  app.listen(PORT, () => console.log(`Liga Mini jalan di http://localhost:${PORT}`));
}

mulai().catch((err) => {
  console.error('Gagal memulai aplikasi:', err);
  process.exit(1);
});
