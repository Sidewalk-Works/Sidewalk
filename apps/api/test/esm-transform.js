// The Stellar SDK depends on an ESM-only package. Node 22 can require it, Jest cannot, so compile it for tests.
const { transpileModule, ModuleKind, ScriptTarget } = require("typescript");

module.exports = {
  process: (source) => ({
    code: transpileModule(source, {
      compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 }
    }).outputText
  })
};
