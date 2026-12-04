import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' membuat aplikasi tetap jalan di alamat GitHub Pages (nama-anda.github.io/elzan-store/)
export default defineConfig({
  plugins: [react()],
  base: './',
});
