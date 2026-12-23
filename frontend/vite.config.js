import { resolve } from 'path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Prevent Vite from walking up to parent folders (e.g. Desktop/postcss.config.js)
  css: {
    postcss: {
      plugins: [],
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        home: resolve(import.meta.dirname, 'home.html'),
        login: resolve(import.meta.dirname, 'login.html'),
        booking: resolve(import.meta.dirname, 'booking.html'),
      },
    },
  },
})
