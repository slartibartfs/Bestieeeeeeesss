import { build } from 'esbuild';
await build({
  entryPoints: ['src/main.js'], outfile: 'assets/game.js',
  bundle: true, minify: true, target: 'safari14', format: 'iife',
  legalComments: 'eof'
});
