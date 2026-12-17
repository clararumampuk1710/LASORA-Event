import mysql from 'mysql2/promise';
import fs from 'node:fs';

const env = {};
if (fs.existsSync('.env.local')) {
  const contents = fs.readFileSync('.env.local', 'utf8');
  contents.split(/\r?\n/).forEach((line) => {
    const separator = line.indexOf('=');
    if (separator > 0) {
      env[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
    }
  });
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || env.DB_PORT || 3306),
  user: process.env.DB_USER || env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || env.DB_PASSWORD || '',
  database: process.env.DB_NAME || env.DB_NAME || 'lasora',
});

try {
  const [columns] = await connection.query('SHOW COLUMNS FROM sertifikat');
  console.log('Kolom tabel MySQL sertifikat:', columns.map((column) => column.Field).join(', '));
} finally {
  await connection.end();
}
