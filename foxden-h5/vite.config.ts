import {fileURLToPath, URL} from 'node:url';
import {defineConfig, loadEnv} from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)));
  const apiBase = env.VITE_API_BASE_URL || '/dev-api';

  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: '0.0.0.0',
      port: Number(env.VITE_APP_PORT || 12005),
      proxy: {
        [apiBase]: {
          target: 'http://127.0.0.1:12003',
          changeOrigin: true,
          rewrite: path => path.replace(new RegExp(`^${apiBase}`), ''),
        },
      },
    },
  };
});
