import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';

const name = process.env.ADMIN_NAME?.trim();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!name || !email || !password || password.length < 12) {
  console.error('Atur ADMIN_NAME, ADMIN_EMAIL, dan ADMIN_PASSWORD (minimal 12 karakter) di .env.');
  process.exitCode = 1;
} else {
  try {
    const [existing] = await pool.execute('SELECT admin_id FROM admin WHERE email = ?', [email]);
    if (existing.length) {
      throw new Error('Email admin sudah terdaftar; gunakan akun yang ada atau ubah email konfigurasi.');
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await pool.execute(
      'INSERT INTO admin (nama_admin, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash],
    );
    console.log(`Akun admin ${email} berhasil dibuat.`);
  } catch (error) {
    console.error('Gagal membuat akun admin:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
