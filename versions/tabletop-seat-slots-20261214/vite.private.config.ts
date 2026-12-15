import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';import {resolve} from 'node:path';
export default defineConfig({root:import.meta.dirname,plugins:[react()],resolve:{alias:{'@':resolve(import.meta.dirname), 'next/navigation':resolve(import.meta.dirname,'private-client/navigation.tsx')}},build:{outDir:'../web',emptyOutDir:true},server:{host:'127.0.0.1'}});
