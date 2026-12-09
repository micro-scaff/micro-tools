# Vite 库构建配置

## 配置入口

根入口的公开导出是 `libPlugin`。已有 Vite 配置时加入现有的 `plugins`，并确认现有 `build.lib`、`rollupOptions` 和 `build.outDir` 与库目标一致。

| 选项 | 行为 |
| --- | --- |
| `name` | 必填，UMD 在浏览器脚本中使用的全局名称 |
| `entry` | 默认 `./src/index.ts`，按调用插件时的工作目录解析 |
| `fileName` | 默认 `index`，产物名为 `<fileName>.es.js` 和 `<fileName>.umd.js` |
| `external` | 默认 `["path", "vite"]`，可传模块名或正则，传入时替换默认数组 |
| `globals` | 默认空对象，为 UMD 使用的模块 ID 配置对应的浏览器全局变量 |

下例以默认入口和 `dist` 目录构建，同时输出 TypeScript 声明。该示例需要 `vite`、`@mt-kit/vite-plugins` 和 `vite-plugin-dts` 作为开发依赖，并使用项目自己的 TypeScript 配置。

```ts
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";
import { libPlugin } from "@mt-kit/vite-plugins";

export default defineConfig({
  plugins: [
    libPlugin({ name: "DemoLib" }),
    dts({
      tsconfigPath: "./tsconfig.json",
      entryRoot: "./src",
      include: ["src"],
      outDir: "dist",
      rollupTypes: false,
      strictOutput: true
    })
  ]
});
```

对于需要由宿主共享的框架等依赖，把实际 import 的模块 ID 加到 `external`。字符串匹配精确包名，若还需匹配子路径可使用 `/^example(?:\/|$)/`。UMD 依赖的全局变量应由宿主页在库脚本之前加载；ES 模块保留 import，仍需在消费环境解析依赖。修改 `external` 后检查 `dependencies` 或 `peerDependencies` 是否准确声明这些运行时依赖。

## 验证构建和入口

1. 从库目录或运行于该目录的 workspace 脚本执行构建，检查入口文件解析与输出文件。插件根据命令行是否包含 `--watch` 设置 `emptyOutDir`，常规构建清理输出，监听构建保留输出。
2. 逐项核对 `package.json` 中的 `exports`、`main`、`module`、`types` 和 `files`。插件文件名包含固定的 `.js` 扩展名；在 `type: "module"` 下，`require` 指向 `.umd.js` 并不能保证得到 CommonJS 导出。承诺支持 CommonJS 时，为它配置可被正确加载的产物，并在消费端实际调用 `require()`。UMD 浏览器脚本入口也应独立验证。
3. 声明生成遗漏时检查 `tsconfigPath`、`include`、`entryRoot` 和声明输出目录。入口或文件名改变后，构建文件与声明路径分别以生成结果为准。
