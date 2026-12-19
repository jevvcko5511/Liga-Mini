const { DataTypes } = require('sequelize');
const sequelize = require('../database');

const GAYA_BERMAIN = ['seimbang', 'menyerang', 'bertahan'];

// Tabel 1: Tim
const Tim = sequelize.define('Tim', {
  nama: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: { msg: 'Nama tim sudah dipakai.' },
    validate: {
      notEmpty: { msg: 'Nama tim wajib diisi.' },
      len: { args: [2, 30], msg: 'Nama tim harus 2 sampai 30 karakter.' },
    },
  },
  rating: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      isInt: { msg: 'Rating harus berupa angka bulat.' },
      min: { args: [1], msg: 'Rating minimal 1.' },
      max: { args: [10], msg: 'Rating maksimal 10.' },
    },
  },
  gayaBermain: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'seimbang',
    validate: { isIn: { args: [GAYA_BERMAIN], msg: 'Gaya bermain tidak valid.' } },
  },
});

// Tabel 2: Pertandingan
const Pertandingan = sequelize.define('Pertandingan', {
  pekan: { type: DataTypes.INTEGER, allowNull: false },
  golKandang: { type: DataTypes.INTEGER, allowNull: false },
  golTamu: { type: DataTypes.INTEGER, allowNull: false },
});

// Relasi ONE-TO-MANY: satu Tim punya banyak Pertandingan (sebagai kandang / tamu)
Tim.hasMany(Pertandingan, { as: 'lagaKandang', foreignKey: 'timKandangId', onDelete: 'CASCADE', hooks: true });
Tim.hasMany(Pertandingan, { as: 'lagaTamu', foreignKey: 'timTamuId', onDelete: 'CASCADE', hooks: true });
Pertandingan.belongsTo(Tim, { as: 'timKandang', foreignKey: 'timKandangId' });
Pertandingan.belongsTo(Tim, { as: 'timTamu', foreignKey: 'timTamuId' });

module.exports = { sequelize, Tim, Pertandingan, GAYA_BERMAIN };
