import jwt from 'jsonwebtoken';
import { httpError } from './errors.js';

export function requireAdmin(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) {
    return next(httpError(401, 'Silakan masuk sebagai admin terlebih dahulu.'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'admin' || !Number.isInteger(payload.adminId)) {
      return next(httpError(401, 'Sesi admin tidak valid.'));
    }

    req.admin = { id: payload.adminId, name: payload.name };
    return next();
  } catch {
    return next(httpError(401, 'Sesi admin telah berakhir. Silakan masuk kembali.'));
  }
}
