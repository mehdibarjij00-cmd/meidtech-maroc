import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    host: '0.0.0.0',   // Écoute sur toutes les interfaces
    strictPort: true,   // Erreur si port occupé au lieu de changer
    cors: true,
    allowedHosts: 'all' // Autorise tous les domaines (ngrok, tunnels, etc.)
  }
});
