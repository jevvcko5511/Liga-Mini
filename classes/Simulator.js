class SimulatorPertandingan {
  constructor({ rataGol = 1.35, keuntunganKandang = 1.1, peredam = 0.6, maksLambda = 4.5, rng = Math.random } = {}) {
    this.rataGol = rataGol; // rata-rata gol per tim per pertandingan
    this.keuntunganKandang = keuntunganKandang; // pengali untuk tuan rumah
    this.peredam = peredam; // eksponen supaya selisih rating tidak terlalu ekstrem
    this.maksLambda = maksLambda;
    this.rng = rng;
  }

  // Rata-rata gol yang diharapkan (lambda) untuk tim penyerang
  hitungLambda(penyerang, bertahan, mainDiKandang) {
    const rasio = penyerang.kekuatanSerang() / bertahan.kekuatanBertahan();
    let lambda = this.rataGol * Math.pow(rasio, this.peredam);
    if (mainDiKandang) lambda *= this.keuntunganKandang;
    return Math.min(lambda, this.maksLambda);
  }

  // Algoritma Knuth: bangkitkan bilangan acak berdistribusi Poisson(lambda)
  poisson(lambda) {
    const batas = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= this.rng();
    } while (p > batas);
    return k - 1;
  }

  main(timKandang, timTamu) {
    const lambdaKandang = this.hitungLambda(timKandang, timTamu, true);
    const lambdaTamu = this.hitungLambda(timTamu, timKandang, false);
    return {
      golKandang: this.poisson(lambdaKandang),
      golTamu: this.poisson(lambdaTamu),
    };
  }
}

// Jadwal round-robin (metode lingkaran). putaran = 1 -> tiap tim ketemu sekali,
// putaran = 2 -> dua kali (kandang-tandang ditukar di paruh kedua).
function buatJadwal(daftarTim, putaran = 1) {
  const peserta = [...daftarTim];
  if (peserta.length % 2 !== 0) peserta.push(null); // null = libur (bye)

  const n = peserta.length;
  const jumlahPekan = n - 1;
  const jadwal = [];

  for (let pekan = 1; pekan <= jumlahPekan; pekan++) {
    // perulangan bersarang: pekan -> pasangan di pekan itu
    for (let i = 0; i < n / 2; i++) {
      const a = peserta[i];
      const b = peserta[n - 1 - i];
      if (a === null || b === null) continue; // tim libur

      const tukar = (pekan + i) % 2 === 1; // selang-seling kandang/tandang
      jadwal.push({
        pekan,
        kandang: tukar ? b : a,
        tamu: tukar ? a : b,
      });
    }
    // putar semua tim kecuali posisi pertama
    peserta.splice(1, 0, peserta.pop());
  }

  if (putaran === 2) {
    const paruhPertama = [...jadwal];
    for (const m of paruhPertama) {
      jadwal.push({ pekan: m.pekan + jumlahPekan, kandang: m.tamu, tamu: m.kandang });
    }
  }

  return jadwal;
}

module.exports = { SimulatorPertandingan, buatJadwal };
