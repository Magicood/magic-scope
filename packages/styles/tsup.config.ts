import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    styles: 'src/styles.css',
    base: 'src/base.css',
    reveal: 'src/reveal.css',
  },
  clean: true,
  sourcemap: false,
  minify: false,
});
