import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { claudeProxy } from './server/claude-proxy.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: './',
    plugins: [react(), claudeProxy({ key: env.ANTHROPIC_API_KEY, model: env.CLAUDE_MODEL, url: env.CLAUDE_API_URL })],
    test: { include: ['tests/**/*.test.js'] },
  };
});
