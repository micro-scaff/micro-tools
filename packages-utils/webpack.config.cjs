const ForkTsCheckerWebpackPlugin = require("fork-ts-checker-webpack-plugin");

const path = require("path");

module.exports = {

  // Target: 'web', // 或者 'browserslist: defaults'
  mode: "none", // 或 'production'，或 'none'
  devtool: "source-map",

  // 保留浏览器示例的 UMD 文件名，为 Node 的 require 单独提供 .cjs 入口。
  entry: {
    "index.js": "./src/index.ts",
    "index.cjs": "./src/index.ts"
  },
  output: {
    filename: "[name]",
    globalObject: "globalThis",
    library: "microUtil",
    path: path.resolve(__dirname, "lib"),
    libraryTarget: "umd"
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: "ts-loader",
        exclude: /node_modules/
      }
    ]
  },
  resolve: {
    extensions: [
      ".ts",
      ".js"
    ]
  },
  plugins: [
    new ForkTsCheckerWebpackPlugin()
  ]
};
