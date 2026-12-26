import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'preview-title',
      apply: 'serve',
      transformIndexHtml: (html) =>
        html.replace(/<title>.*?<\/title>/, '<title>LIVE preview</title>'),
    },
  ],
  server: { strictPort: true },
  build: { assetsInlineLimit: 2048 },
});
