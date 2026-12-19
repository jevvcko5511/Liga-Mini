class Tim {
  constructor(id, nama, rating, gayaBermain = 'seimbang') {
    this.id = id;
    this.nama = nama;
    this.rating = rating; // 1 - 10
    this.gayaBermain = gayaBermain;
  }

  kekuatanSerang() {
    return this.rating;
  }

  kekuatanBertahan() {
    return this.rating;
  }

  deskripsi() {
    return `${this.nama} (rating ${this.rating}, gaya ${this.gayaBermain})`;
  }
}

// Tim menyerang: serangan +15%, pertahanan -10%
class TimMenyerang extends Tim {
  constructor(id, nama, rating) {
    super(id, nama, rating, 'menyerang');
  }

  kekuatanSerang() {
    return this.rating * 1.15;
  }

  kekuatanBertahan() {
    return this.rating * 0.9;
  }
}

// Tim bertahan: serangan -10%, pertahanan +15%
class TimBertahan extends Tim {
  constructor(id, nama, rating) {
    super(id, nama, rating, 'bertahan');
  }

  kekuatanSerang() {
    return this.rating * 0.9;
  }

  kekuatanBertahan() {
    return this.rating * 1.15;
  }
}

// Factory: ubah satu baris data dari database menjadi objek class yang sesuai
function buatTim(baris) {
  switch (baris.gayaBermain) {
    case 'menyerang':
      return new TimMenyerang(baris.id, baris.nama, baris.rating);
    case 'bertahan':
      return new TimBertahan(baris.id, baris.nama, baris.rating);
    default:
      return new Tim(baris.id, baris.nama, baris.rating, 'seimbang');
  }
}

module.exports = { Tim, TimMenyerang, TimBertahan, buatTim };
