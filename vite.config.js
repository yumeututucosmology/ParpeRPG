import { defineConfig } from 'vite';

export default defineConfig({
    base: '/ParpeRPG/',
    server: {
        port: 5174,
        fs: {
            allow: ['..']
        }
    },
    build: {
        outDir: 'dist',
        rollupOptions: {
            input: {
                main: 'index.html'
            }
        }
    }
});
