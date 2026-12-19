const POIN_MENANG = 3;
const POIN_SERI = 1;
const POIN_KALAH = 0;

// Moving average: rata-rata dari `jendela` data terakhir
function rataRataBergerak(data, jendela = 3) {
  if (data.length === 0) return 0;
  const potongan = data.slice(-jendela);
  let total = 0;
  for (const nilai of potongan) total += nilai;
  return total / potongan.length;
}

class Klasemen {
  constructor(daftarTim) {
    this.baris = new Map();
    for (const tim of daftarTim) {
      this.baris.set(tim.id, {
        id: tim.id,
        nama: tim.nama,
        main: 0,
        menang: 0,
        seri: 0,
        kalah: 0,
        golMasuk: 0,
        golKemasukan: 0,
        poin: 0,
        riwayatPoin: [], // poin tiap laga, urut waktu
        riwayatHasil: [], // 'M' / 'S' / 'K'
      });
    }
  }

  // Padanan pseudocode perbaruiKlasemen(timA, timB, golA, golB)
  catat(timKandangId, timTamuId, golKandang, golTamu) {
    const a = this.baris.get(timKandangId);
    const b = this.baris.get(timTamuId);
    if (!a || !b) return;

    a.main++;
    b.main++;
    a.golMasuk += golKandang;
    a.golKemasukan += golTamu;
    b.golMasuk += golTamu;
    b.golKemasukan += golKandang;

    if (golKandang > golTamu) {
      this._hasil(a, 'M', POIN_MENANG);
      this._hasil(b, 'K', POIN_KALAH);
    } else if (golKandang < golTamu) {
      this._hasil(b, 'M', POIN_MENANG);
      this._hasil(a, 'K', POIN_KALAH);
    } else {
      this._hasil(a, 'S', POIN_SERI);
      this._hasil(b, 'S', POIN_SERI);
    }
  }

  _hasil(baris, kode, poin) {
    baris.poin += poin;
    baris.riwayatPoin.push(poin);
    baris.riwayatHasil.push(kode);
    if (kode === 'M') baris.menang++;
    else if (kode === 'S') baris.seri++;
    else baris.kalah++;
  }

  // Urut: poin -> selisih gol -> gol dicetak -> nama
  urutkan() {
    const hasil = [...this.baris.values()].map((b) => ({
      ...b,
      selisihGol: b.golMasuk - b.golKemasukan,
      form: b.riwayatHasil.slice(-5),
      rataPoinForm: Number(rataRataBergerak(b.riwayatPoin, 3).toFixed(2)),
    }));

    hasil.sort((x, y) => {
      if (y.poin !== x.poin) return y.poin - x.poin;
      if (y.selisihGol !== x.selisihGol) return y.selisihGol - x.selisihGol;
      if (y.golMasuk !== x.golMasuk) return y.golMasuk - x.golMasuk;
      return x.nama.localeCompare(y.nama);
    });

    return hasil.map((b, i) => ({ ...b, posisi: i + 1 }));
  }
}

module.exports = { Klasemen, rataRataBergerak, POIN_MENANG, POIN_SERI, POIN_KALAH };
