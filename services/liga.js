// ============================================================
// Logika utama liga. Semua fungsi di sini async (Promise / async-await):
//  - query database lewat Sequelize (Promise.all untuk paralel)
//  - transaksi database saat menyimpan hasil simulasi
// ============================================================
const { sequelize, Tim, Pertandingan } = require('../models');
const { buatTim } = require('../classes/Tim');
const { SimulatorPertandingan, buatJadwal } = require('../classes/Simulator');
const { Klasemen } = require('../classes/Klasemen');
const { simpanLaporan } = require('./laporan');

const MIN_TIM = 4;
const MAKS_TIM = 6;

async function isiDataAwal() {
  if ((await Tim.count()) > 0) return;
  await Tim.bulkCreate([
    { nama: 'Garuda FC', rating: 8, gayaBermain: 'menyerang' },
    { nama: 'Elang FC', rating: 7, gayaBermain: 'seimbang' },
    { nama: 'Macan FC', rating: 6, gayaBermain: 'bertahan' },
    { nama: 'Banteng FC', rating: 4, gayaBermain: 'seimbang' },
  ]);
}

async function simulasiLiga(putaran) {
  const baris = await Tim.findAll({ order: [['id', 'ASC']] });
  if (baris.length < MIN_TIM || baris.length > MAKS_TIM) {
    throw new Error(`Jumlah tim harus ${MIN_TIM} sampai ${MAKS_TIM}. Sekarang ada ${baris.length} tim.`);
  }

  const daftarTim = baris.map(buatTim);
  const jadwal = buatJadwal(daftarTim, putaran);
  const simulator = new SimulatorPertandingan();

  const hasil = jadwal.map((laga) => {
    const skor = simulator.main(laga.kandang, laga.tamu);
    return {
      pekan: laga.pekan,
      timKandangId: laga.kandang.id,
      timTamuId: laga.tamu.id,
      golKandang: skor.golKandang,
      golTamu: skor.golTamu,
    };
  });

  // Hapus hasil lama dan simpan hasil baru dalam satu transaksi
  await sequelize.transaction(async (transaksi) => {
    await Pertandingan.destroy({ where: {}, transaction: transaksi });
    await Pertandingan.bulkCreate(hasil, { transaction: transaksi });
  });

  const jumlahPekan = Math.max(...hasil.map((h) => h.pekan));
  const { klasemen } = await ambilKlasemen(jumlahPekan);
  await simpanLaporan(klasemen, jumlahPekan); // tulis file laporan

  return { jumlahLaga: hasil.length, jumlahPekan };
}

// Klasemen sampai pekan tertentu (kosong = semua pekan)
async function ambilKlasemen(sampaiPekan = null) {
  const [daftarTim, semuaLaga] = await Promise.all([
    Tim.findAll({ order: [['id', 'ASC']] }),
    Pertandingan.findAll({ order: [['pekan', 'ASC'], ['id', 'ASC']] }),
  ]);

  const pekanTerakhir = semuaLaga.length ? Math.max(...semuaLaga.map((l) => l.pekan)) : 0;
  const batas = sampaiPekan === null ? pekanTerakhir : sampaiPekan;

  const klasemen = new Klasemen(daftarTim.map(buatTim));
  for (const laga of semuaLaga) {
    if (laga.pekan <= batas) {
      klasemen.catat(laga.timKandangId, laga.timTamuId, laga.golKandang, laga.golTamu);
    }
  }

  return { klasemen: klasemen.urutkan(), pekanTerakhir, pekanDipilih: batas, jumlahLaga: semuaLaga.length };
}

async function ambilLagaPekan(pekan) {
  return Pertandingan.findAll({
    where: { pekan },
    include: [
      { model: Tim, as: 'timKandang' },
      { model: Tim, as: 'timTamu' },
    ],
    order: [['id', 'ASC']],
  });
}

// Statistik dari klasemen: top skor, paling banyak kebobolan, juara
function hitungStatistik(klasemen, sudahSelesai) {
  if (klasemen.length === 0 || klasemen.every((k) => k.main === 0)) return null;
  const terbanyak = (kunci) => klasemen.reduce((a, b) => (b[kunci] > a[kunci] ? b : a));
  return {
    topSkor: terbanyak('golMasuk'),
    palingKebobolan: terbanyak('golKemasukan'),
    juara: sudahSelesai ? klasemen[0] : null,
  };
}

module.exports = { isiDataAwal, simulasiLiga, ambilKlasemen, ambilLagaPekan, hitungStatistik, MIN_TIM, MAKS_TIM };
