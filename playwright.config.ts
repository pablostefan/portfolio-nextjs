import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://localhost:3123',
    // Sem animação de entrada: o axe mede o texto já visível.
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: 'npm run start -- -p 3123',
    url: 'http://localhost:3123/pt',
    reuseExistingServer: false,
  },
});
