const { transformSync } = require('esbuild');

module.exports = {
  process(source, sourcefile) {
    return transformSync(source, {
      sourcefile, loader: 'ts', format: 'cjs', target: 'es2022', sourcemap: 'inline',
    });
  },
};
