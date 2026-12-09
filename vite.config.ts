import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    allowedHosts: ['.us4.manus.computer', '.us5.manus.computer'],
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
})
