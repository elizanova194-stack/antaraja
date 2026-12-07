import { readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { listProductImageFiles } from './src/utils/productImages.js';

const frontendRoot = dirname(fileURLToPath(import.meta.url));
const productImageFiles = listProductImageFiles(
  readdirSync(resolve(frontendRoot, 'public', 'images', 'products'), { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name),
);

export default defineConfig({
  plugins: [react()],
  define: {
    __PRODUCT_IMAGE_FILES__: JSON.stringify(productImageFiles),
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
