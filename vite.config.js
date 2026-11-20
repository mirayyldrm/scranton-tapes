import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // Pure functions run in Node; component/hook tests opt into jsdom with a file comment.
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}'],
  },
})
