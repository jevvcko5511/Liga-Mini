# Liga Mini

Aplikasi web simulasi liga sepak bola mini (4 sampai 6 tim): jadwal, skor acak, klasemen dengan sistem poin dan selisih gol, serta statistik juara.

## Instalasi

Butuh Node.js 20.17 atau lebih baru (diuji di Node 22).

```
npm install
npm start
```

Buka [http://localhost:3000](http://localhost:3000). Database SQLite dan 4 tim contoh dibuat otomatis di `data/liga.sqlite`. Untuk memakai port lain: `PORT=4000 npm start`.

## Halaman

| Alamat | Fungsi |
|---|---|
| `/` | Beranda: klasemen terakhir, juara, gol terbanyak, paling sering kebobolan |
| `/tim` | Daftar tim (lihat, ubah, hapus) |
| `/tim/baru` | Form tambah tim |
| `/simulasi` | Form pilih satu atau dua putaran, lalu mainkan musim |
| `/hasil?pekan=N` | Hasil per pekan dan klasemen sampai pekan tersebut |
| `/laporan.json` | Unduh laporan klasemen yang tersimpan di file |

## Algoritma (CPMK-1)

1. Kekuatan tim dinormalisasi menjadi rasio: `kekuatan serang penyerang / kekuatan bertahan lawan`.
2. Rata-rata gol yang diharapkan: `lambda = 1,35 x rasio^0,6`. Tuan rumah dikali 1,1 dan lambda dibatasi maksimal 4,5.
3. Jumlah gol dibangkitkan dengan distribusi Poisson (algoritma Knuth), sehingga tim kuat lebih sering menang tetapi tetap ada kejutan.
4. Jadwal round-robin dengan metode lingkaran (perulangan bersarang): satu putaran atau dua putaran. Jumlah tim ganjil mendapat jatah libur bergantian.
5. Klasemen: menang 3 poin, seri 1, kalah 0. Urutan: poin, selisih gol, gol masuk, nama tim. Tabel juga menampilkan form 5 laga terakhir dan moving average poin 3 laga terakhir.

Batasan: jumlah tim 4 sampai 6, rating 1 sampai 10, dan hasil berbeda tiap simulasi karena memakai bilangan acak. Model ini sederhana dan tidak memperhitungkan faktor seperti cedera atau kartu.

## Teknologi

Express dengan EJS dan `layout.ejs` (template inheritance lewat express-ejs-layouts). Sequelize ORM dengan SQLite: query, transaksi saat menyimpan hasil simulasi, dan CRUD lengkap untuk tabel Tim. Proses asynchronous memakai async/await dan `Promise.all` untuk query database, serta `fs/promises` untuk menulis dan membaca `data/laporan-klasemen.json`. Kode dibuat dengan bantuan AI (Claude).

## Struktur folder

```
liga-mini/
  app.js              server Express
  database.js         koneksi Sequelize (SQLite)
  models/             model Tim dan Pertandingan beserta relasinya
  classes/            Tim, TimMenyerang, TimBertahan, Simulator, Klasemen
  services/           logika liga dan laporan file
  routes/             daftar route
  views/              halaman EJS dan layout.ejs
  public/             CSS
  data/               database dan file laporan (dibuat otomatis)
```

## Diagram class

```mermaid
classDiagram
  class Tim {
    +int id
    +string nama
    +int rating
    +string gayaBermain
    +kekuatanSerang() number
    +kekuatanBertahan() number
    +deskripsi() string
  }
  class TimMenyerang {
    +kekuatanSerang() number
    +kekuatanBertahan() number
  }
  class TimBertahan {
    +kekuatanSerang() number
    +kekuatanBertahan() number
  }
  class SimulatorPertandingan {
    +number rataGol
    +number keuntunganKandang
    +number peredam
    +number maksLambda
    +hitungLambda() number
    +poisson() int
    +main() skor
  }
  class Klasemen {
    +Map baris
    +catat() void
    +urutkan() array
  }
  Tim <|-- TimMenyerang
  Tim <|-- TimBertahan
  SimulatorPertandingan ..> Tim : memakai
  Klasemen ..> Tim : mencatat hasil
```

## ERD

```mermaid
erDiagram
  Tim ||--o{ Pertandingan : "tuan rumah (timKandangId)"
  Tim ||--o{ Pertandingan : "tamu (timTamuId)"
  Tim {
    int id PK
    string nama
    int rating
    string gayaBermain
  }
  Pertandingan {
    int id PK
    int pekan
    int golKandang
    int golTamu
    int timKandangId FK
    int timTamuId FK
  }
```

Catatan: rating dan gaya bermain tim adalah angka contoh, bisa diubah lewat halaman Tim.