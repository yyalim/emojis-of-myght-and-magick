import { defineConfig } from 'vitest/config'
import { geaPlugin } from '@geajs/vite-plugin'

export default defineConfig({
  plugins: [geaPlugin()],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
