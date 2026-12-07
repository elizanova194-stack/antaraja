import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Router } from 'express';
import pool from '../config/database.js';
import { asyncHandler, httpError } from '../middleware/errors.js';
import { requireAdmin } from '../middleware/require-admin.js';

const router = Router();

router.post('/admin/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw httpError(400, 'Email dan kata sandi wajib diisi.');
  }

  const [admins] = await pool.execute(
    'SELECT admin_id, nama_admin, email, password_hash FROM admin WHERE email = ? AND aktif = 1',
    [email.trim().toLowerCase()],
  );
  if (!admins.length || !(await bcrypt.compare(password, admins[0].password_hash))) {
    throw httpError(401, 'Email atau kata sandi tidak sesuai.');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw httpError(500, 'JWT_SECRET belum dikonfigurasi dengan aman.');
  }

  const admin = admins[0];
  const token = jwt.sign(
    { adminId: admin.admin_id, name: admin.nama_admin, role: 'admin' },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  );
  res.json({ token, admin: { id: admin.admin_id, nama: admin.nama_admin, email: admin.email } });
}));

router.get('/admin/me', requireAdmin, asyncHandler(async (req, res) => {
  const [admins] = await pool.execute(
    'SELECT admin_id, nama_admin, email FROM admin WHERE admin_id = ? AND aktif = 1',
    [req.admin.id],
  );
  if (!admins.length) {
    throw httpError(401, 'Akun admin tidak aktif.');
  }
  res.json({ id: admins[0].admin_id, nama: admins[0].nama_admin, email: admins[0].email });
}));

export default router;
