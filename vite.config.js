import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          teams: ['@microsoft/teams-js'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5174,
    headers: {
      // Allow Microsoft Teams iframe embedding during local/ngrok testing
      'Content-Security-Policy': "frame-ancestors 'self' https://teams.microsoft.com https://*.teams.microsoft.com https://*.skype.com https://*.office.com https://*.cloud.microsoft",
    },
  },
});
