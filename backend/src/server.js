import 'dotenv/config';
import app from './app.js';
import pool from './config/database.js';

const port = Number(process.env.PORT || 4000);

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('replace-this')) {
  console.error('Atur JWT_SECRET acak dengan panjang minimal 32 karakter di backend/.env.');
  await pool.end();
  process.exitCode = 1;
} else {
  try {
    await pool.query('SELECT 1');
    app.listen(port, () => {
      console.log(`AntarAja API berjalan di http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Gagal menghubungkan database MySQL:', error.message);
    process.exitCode = 1;
  }
}
