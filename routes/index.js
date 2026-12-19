const express = require('express');
const { Tim, GAYA_BERMAIN } = require('../models');
const liga = require('../services/liga');
const { bacaLaporan, FILE_LAPORAN } = require('../services/laporan');

const router = express.Router();

const pesanUrl = (jalur, pesan, jenis = 'sukses') =>
  `${jalur}?pesan=${encodeURIComponent(pesan)}&jenis=${jenis}`;

// Ambil pesan error yang ramah dari error validasi Sequelize
function pesanError(err) {
  if (err.errors && err.errors.length) return err.errors.map((e) => e.message);
  return [err.message];
}

function bacaFormTim(body) {
  return {
    nama: (body.nama || '').trim(),
    rating: Number(body.rating),
    gayaBermain: body.gayaBermain,
  };
}

// ---------- HALAMAN 1: HOME ----------
router.get('/', async (req, res) => {
  const data = await liga.ambilKlasemen();
  const sudahSelesai = data.pekanTerakhir > 0;
  res.render('home', {
    title: 'Beranda',
    ...data,
    statistik: liga.hitungStatistik(data.klasemen, sudahSelesai),
    sudahSimulasi: sudahSelesai,
    laporan: await bacaLaporan(),
  });
});

// ---------- CRUD TIM ----------
// READ (daftar)
router.get('/tim', async (req, res) => {
  const daftar = await Tim.findAll({ order: [['nama', 'ASC']] });
  res.render('tim-daftar', { title: 'Daftar Tim', daftar, maks: liga.MAKS_TIM });
});

// CREATE (form + simpan)  -> HALAMAN 2: FORM INPUT
router.get('/tim/baru', (req, res) => {
  res.render('tim-form', {
    title: 'Tambah Tim',
    tim: { nama: '', rating: 5, gayaBermain: 'seimbang' },
    aksi: '/tim',
    galat: [],
    gaya: GAYA_BERMAIN,
    edit: false,
  });
});

router.post('/tim', async (req, res) => {
  const data = bacaFormTim(req.body);
  try {
    if (Number.isNaN(data.rating)) throw new Error('Rating harus berupa angka bulat.');
    if ((await Tim.count()) >= liga.MAKS_TIM) throw new Error(`Maksimal ${liga.MAKS_TIM} tim dalam satu liga.`);
    await Tim.create(data);
    res.redirect(pesanUrl('/tim', `Tim ${data.nama} berhasil ditambahkan.`));
  } catch (err) {
    res.status(400).render('tim-form', {
      title: 'Tambah Tim', tim: data, aksi: '/tim', galat: pesanError(err), gaya: GAYA_BERMAIN, edit: false,
    });
  }
});

// UPDATE
router.get('/tim/:id/edit', async (req, res) => {
  const tim = await Tim.findByPk(req.params.id);
  if (!tim) return res.status(404).render('404', { title: 'Tidak ditemukan' });
  res.render('tim-form', {
    title: 'Ubah Tim', tim, aksi: `/tim/${tim.id}/ubah`, galat: [], gaya: GAYA_BERMAIN, edit: true,
  });
});

router.post('/tim/:id/ubah', async (req, res) => {
  const tim = await Tim.findByPk(req.params.id);
  if (!tim) return res.status(404).render('404', { title: 'Tidak ditemukan' });
  const data = bacaFormTim(req.body);
  try {
    if (Number.isNaN(data.rating)) throw new Error('Rating harus berupa angka bulat.');
    await tim.update(data);
    res.redirect(pesanUrl('/tim', `Tim ${data.nama} berhasil diubah.`));
  } catch (err) {
    res.status(400).render('tim-form', {
      title: 'Ubah Tim', tim: { id: tim.id, ...data }, aksi: `/tim/${tim.id}/ubah`,
      galat: pesanError(err), gaya: GAYA_BERMAIN, edit: true,
    });
  }
});

// DELETE
router.post('/tim/:id/hapus', async (req, res) => {
  const tim = await Tim.findByPk(req.params.id);
  if (!tim) return res.status(404).render('404', { title: 'Tidak ditemukan' });
  const nama = tim.nama;
  await tim.destroy();
  res.redirect(pesanUrl('/tim', `Tim ${nama} dihapus. Jalankan simulasi ulang untuk memperbarui klasemen.`));
});

// ---------- SIMULASI ----------
router.get('/simulasi', async (req, res) => {
  const jumlahTim = await Tim.count();
  res.render('simulasi', { title: 'Jalankan Simulasi', jumlahTim, min: liga.MIN_TIM, maks: liga.MAKS_TIM, galat: null });
});

router.post('/simulasi', async (req, res) => {
  const putaran = Number(req.body.putaran) === 2 ? 2 : 1;
  try {
    const hasil = await liga.simulasiLiga(putaran);
    res.redirect(pesanUrl('/hasil', `Simulasi selesai: ${hasil.jumlahLaga} pertandingan dalam ${hasil.jumlahPekan} pekan.`));
  } catch (err) {
    const jumlahTim = await Tim.count();
    res.status(400).render('simulasi', {
      title: 'Jalankan Simulasi', jumlahTim, min: liga.MIN_TIM, maks: liga.MAKS_TIM, galat: err.message,
    });
  }
});

// ---------- HALAMAN 3: RESULTS ----------
router.get('/hasil', async (req, res) => {
  const awal = await liga.ambilKlasemen();
  if (awal.pekanTerakhir === 0) {
    return res.render('hasil', { title: 'Hasil', kosong: true });
  }
  let pekan = parseInt(req.query.pekan, 10);
  if (Number.isNaN(pekan) || pekan < 1 || pekan > awal.pekanTerakhir) pekan = awal.pekanTerakhir;

  const [data, laga] = await Promise.all([liga.ambilKlasemen(pekan), liga.ambilLagaPekan(pekan)]);
  res.render('hasil', {
    title: 'Hasil dan Klasemen',
    kosong: false,
    ...data,
    laga,
    statistik: liga.hitungStatistik(data.klasemen, pekan === data.pekanTerakhir),
  });
});

// Unduh laporan JSON yang ditulis ke file
router.get('/laporan.json', async (req, res) => {
  const laporan = await bacaLaporan();
  if (!laporan) return res.status(404).render('404', { title: 'Belum ada laporan' });
  res.download(FILE_LAPORAN, 'laporan-klasemen.json');
});

module.exports = router;
