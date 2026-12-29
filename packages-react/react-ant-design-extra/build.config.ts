import {
  defineBuildConfig
} from "unbuild";

export default defineBuildConfig({
  entries: [
    "src/index.ts"
  ],
  externals: [
    "react",
    "react-dom",
    "react-router-dom",
    "antd"
  ],
  clean: true,
  declaration: true,
  rollup: {
    emitCJS: false,
    esbuild: {
      jsx: "automatic",
      target: "esnext",
      legalComments: "inline" // 保留法律声明注释
    },
    output: {
      format: "esm",
      preserveModules: true, // 保留模块结构
      entryFileNames: "[name].mjs"
    }
  }
});
