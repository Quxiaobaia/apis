import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  // externalize all deps, but bundle workspace packages
  external: [/node_modules/],
  noExternal: ['@apis/shared'],
  clean: true,
  target: 'node22',
  sourcemap: true,
  splitting: false,
  tsconfig: './tsconfig.json',
  // keep banner for reflect-metadata
  banner: {
    js: "import 'reflect-metadata';",
  },
});
