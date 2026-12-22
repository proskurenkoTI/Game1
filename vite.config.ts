import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths make the build work both at a custom domain
  // and at https://username.github.io/repository-name/.
  base: '/Game1/',
  build: {
    // iPhone 11 и старые Safari: не используем синтаксис новее ES2019.
    target: ['es2019', 'safari13'],
  },
  server: {
    host: true,
  },
});
