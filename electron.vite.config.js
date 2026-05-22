import { defineConfig } from 'electron-vite'

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        input: 'src/main/index.js',
        external: ['better-sqlite3', 'electron', 'path', 'fs', 'os', 'sql.js']
      }
    }
  },
  preload: {
    build: {
      rollupOptions: {
        input: {
          index: 'src/preload/index.js',
          preview: 'src/preload/preview.js',
        },
      },
      format: 'cjs'
    }
  },
  renderer: {
    root: 'src/renderer',
    build: {
      rollupOptions: {
        input: 'src/renderer/index.html'
      }
    },
    server: {
      hmr: { overlay: false }
    }
  }
})
