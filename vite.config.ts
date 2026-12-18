import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves this repo from /grimoire/, so every built asset URL needs that prefix.
export default defineConfig({
  base: '/grimoire/',
  plugins: [react()],
})
