export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Data dengan nilai tersebut sudah tersedia.' });
  }

  if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({ message: 'Data masih digunakan oleh pesanan atau data lain.' });
  }

  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ message: 'Pilihan toko, kos, atau produk tidak valid.' });
  }

  const status = error.status || 500;
  if (status >= 500) {
    console.error(error);
  }

  return res.status(status).json({
    message: status >= 500 ? 'Terjadi kesalahan pada server.' : error.message,
  });
}
