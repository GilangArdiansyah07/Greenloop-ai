const fs = require('fs');
const path = require('path');
const os = require('os');
const { hashPassword } = require('./auth');

function getDbPath() {
  if (process.env.GREENLOOP_DB_PATH) {
    return process.env.GREENLOOP_DB_PATH;
  }
  // /tmp on Linux/Vercel, os.tmpdir() on Windows
  const dir = process.env.VERCEL ? '/tmp' : os.tmpdir();
  return path.join(dir, 'greenloop-db.json');
}

function createSeedData() {
  return {
    users: [
      {
        id: 'usr-demo-1',
        name: 'Alya Pratama',
        email: 'alya@greenloop.id',
        passwordHash: hashPassword('greenloop123'),
        greenScore: 840,
        level: 'Eco Champion',
        co2SavedKg: 42.5,
        recycledKg: 28.4,
        createdAt: '2026-12-01T08:00:00.000Z'
      }
    ],
    marketplace: [
      {
        id: 'mkt-1',
        title: 'Botol PET Bening Bersih (10 kg)',
        category: 'Plastik',
        pricePerKg: 4500,
        weightKg: 10,
        location: 'Jakarta Selatan',
        seller: 'Bank Sampah Melati',
        status: 'available'
      },
      {
        id: 'mkt-2',
        title: 'Kardus Gelombang Kering (25 kg)',
        category: 'Kertas',
        pricePerKg: 2800,
        weightKg: 25,
        location: 'Bandung',
        seller: 'Komunitas Hijau',
        status: 'available'
      },
      {
        id: 'mkt-3',
        title: 'Kaleng Aluminium Press (8 kg)',
        category: 'Logam',
        pricePerKg: 14000,
        weightKg: 8,
        location: 'Surabaya',
        seller: 'EcoHub Timur',
        status: 'available'
      }
    ],
    activities: [
      {
        id: 'act-1',
        userId: 'usr-demo-1',
        type: 'scan',
        title: 'Scan Botol Plastik PET',
        points: 25,
        co2SavedKg: 1.2,
        createdAt: '2026-12-07T09:30:00.000Z'
      },
      {
        id: 'act-2',
        userId: 'usr-demo-1',
        type: 'marketplace',
        title: 'Setor Kardus 5 kg ke Bank Sampah',
        points: 50,
        co2SavedKg: 3.1,
        createdAt: '2026-12-06T14:15:00.000Z'
      }
    ],
    notifications: [
      {
        id: 'notif-1',
        title: 'GreenScore Naik +25 Poin',
        message: 'Terima kasih telah memilah botol plastik PET hari ini.',
        read: false,
        createdAt: '2026-12-07T09:31:00.000Z'
      },
      {
        id: 'notif-2',
        title: 'Penjemputan Sampah Terjadwal',
        message: 'Kurir GreenLoop akan tiba pukul 16:00 WIB.',
        read: true,
        createdAt: '2026-12-06T10:00:00.000Z'
      }
    ],
    articles: [
      {
        id: 'art-1',
        title: 'Ekonomi Sirkular: Mengubah Sampah Plastik Menjadi Nilai Ekonomi',
        category: 'Eco Learning',
        readMinutes: 5,
        summary: 'Panduan praktis memilah plastik PET, HDPE, dan PP agar bernilai jual tinggi di Waste Marketplace.'
      },
      {
        id: 'art-2',
        title: 'Smart City Waste Monitoring dengan AI Vision',
        category: 'Teknologi',
        readMinutes: 4,
        summary: 'Bagaimana sensor IoT dan kamera AI memetakan kepadatan sampah kota secara real-time.'
      }
    ]
  };
}

function readDb() {
  const dbPath = getDbPath();
  if (!fs.existsSync(dbPath)) {
    const seed = createSeedData();
    fs.writeFileSync(dbPath, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(raw);
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(dbPath, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeDb(data) {
  const dbPath = getDbPath();
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
}

module.exports = {
  getDbPath,
  readDb,
  writeDb,
  createSeedData
};
