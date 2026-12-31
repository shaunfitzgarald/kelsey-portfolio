import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // REACT_APP_ keeps the existing Vercel environment variables working.
  envPrefix: ['VITE_', 'REACT_APP_FIREBASE_'],
  server: { port: 5173 },
  test: { include: ['src/**/*.test.ts'] },
});
