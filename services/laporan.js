// ============================================================
// Proses asynchronous #2: baca/tulis file dengan fs.promises + async/await
// ============================================================
const fs = require('fs/promises');
const path = require('path');

const FOLDER = path.join(__dirname, '..', 'data');
const FILE_LAPORAN = path.join(FOLDER, 'laporan-klasemen.json');

async function simpanLaporan(klasemen, jumlahPekan) {
  await fs.mkdir(FOLDER, { recursive: true });
  const laporan = {
    dibuatPada: new Date().toISOString(),
    jumlahPekan,
    juara: klasemen.length ? klasemen[0].nama : null,
    klasemen: klasemen.map((k) => ({
      posisi: k.posisi,
      tim: k.nama,
      main: k.main,
      menang: k.menang,
      seri: k.seri,
      kalah: k.kalah,
      golMasuk: k.golMasuk,
      golKemasukan: k.golKemasukan,
      selisihGol: k.selisihGol,
      poin: k.poin,
    })),
  };
  await fs.writeFile(FILE_LAPORAN, JSON.stringify(laporan, null, 2), 'utf8');
  return laporan;
}

async function bacaLaporan() {
  try {
    const isi = await fs.readFile(FILE_LAPORAN, 'utf8');
    return JSON.parse(isi);
  } catch (err) {
    if (err.code === 'ENOENT') return null; // belum pernah ada simulasi
    throw err;
  }
}

module.exports = { simpanLaporan, bacaLaporan, FILE_LAPORAN };
