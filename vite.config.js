import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/* The student API only sends CORS headers for localhost/127.0.0.1, so any other
   origin — a Vercel URL, or the dev server reached over a LAN IP — is blocked.
   Serving the API from a same-origin /api prefix sidesteps CORS entirely.
   vercel.json mirrors this rewrite in production; keep the two in step.
   https://vite.dev/config/ */
const apiProxy = {
  '/api': {
    target: 'https://devopshub.kiu.ac.ug',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, '/erpv2-demo/students/api'),
  },
}

export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  // So `npm run preview` can exercise the production bundle the same way.
  preview: { proxy: apiProxy },
})
