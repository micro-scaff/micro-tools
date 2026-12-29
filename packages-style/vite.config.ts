import {
  defineConfig
} from "vite";
import dts from "vite-plugin-dts";

import {
  libPlugin
} from "@mt-kit/vite-plugins";

export default defineConfig({

  // 让 Emotion 在运行时检测 DOM，避免在 Node 导入时直接访问 document。
  resolve: {
    conditions: [
      "module",
      "development|production"
    ]
  },
  build: {
    cssCodeSplit: false
  },
  plugins: [
    libPlugin({
      name: "microStyle"
    }),
    dts({
      tsconfigPath: "./tsconfig.json",
      rollupTypes: false,
      strictOutput: true,
      outDir: "dist",
      entryRoot: "./src"
    })
  ]
});
