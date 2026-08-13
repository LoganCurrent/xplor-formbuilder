// Under Jest, rewrite `import.meta` → `{ env: process.env }` (CJS cannot use import.meta).
function transformImportMetaForJest({ types: t }) {
  return {
    name: 'transform-import-meta-jest',
    visitor: {
      MetaProperty(path) {
        if (
          path.node.meta &&
          path.node.meta.name === 'import' &&
          path.node.property &&
          path.node.property.name === 'meta'
        ) {
          path.replaceWith(
            t.objectExpression([
              t.objectProperty(
                t.identifier('env'),
                t.memberExpression(t.identifier('process'), t.identifier('env'))
              ),
            ])
          );
        }
      },
    },
  };
}

module.exports = function (api) {
  const isTest = api.env('test');

  return {
    presets: [
      '@babel/preset-env',
      ['@babel/preset-typescript', { allowDeclareFields: true }],
    ],
    plugins: isTest ? [transformImportMetaForJest] : [],
  };
};
