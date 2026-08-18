import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import * as path from 'path';
//
const childProcess = require('child_process');
const packageJson = require('./package.json');
function getInfo(command) {
  return childProcess.execSync(command).toString().trim();
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const vue_app_var = {
    BUILD: 'web',
    NODE_ENV: mode, // === 'production' ? 'production' : 'staging',
    VUE_APP_VERSION: packageJson.version,
    VUE_APP_GIT_BRANCH: getInfo('git rev-parse --abbrev-ref HEAD'),
    VUE_APP_GIT_COMMIT_DATE: getInfo('git --no-pager log -1 --format="%aI"'),
  };
  Object.assign(vue_app_var, loadEnv(mode, process.cwd(), 'VUE_APP_'));
  const vars = {};
  for (let k in vue_app_var) {
    vars['process.env.' + k] = JSON.stringify(vue_app_var[k]);
  }

  return {
    define: vars,
    plugins: [
      vue({
        template: {
          compilerOptions: {
            isCustomElement: (tag) =>
              tag.startsWith('xpl-') || tag.startsWith('xcs-'),
          },
        },
      }),
    ],
    server: {
      host: 'localhost',
      port: 8080,
      strictPort: true,
      allowedHosts: ['.ngrok-free.dev', '.ngrok.io', '.ngrok.app'],
    },
    build: {
      rollupOptions: {
        output: {
          assetFileNames: 'assets/[hash:10][extname]',
          entryFileNames: '[hash:10].js',
          chunkFileNames: '[hash:10].js',
          manualChunks: (id) => {
            // if(id.includes('src/components/')) {
            //   return sha1(id.split('src/components/')[1].split('/')[0]);
            // }
            //if (id.includes('node_modules') && id.includes('vue')) return 'xplor1'; //return id.toString().split('node_modules/')[1].split('/')[0].toString();
            if (id.includes('node_modules')) return 'vendor'; //return id.toString().split('node_modules/')[1].split('/')[0].toString();
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  };
});
