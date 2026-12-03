import { defineConfig } from 'vite';
import compression from 'vite-plugin-compression';

export default defineConfig({
    base: './',
    plugins: [
        compression({ algorithm: 'gzip' }),
        compression({ algorithm: 'brotliCompress', ext: '.br' })
    ],
    build: {
        target: 'es2020',
        assetsInlineLimit: 0
    }
});