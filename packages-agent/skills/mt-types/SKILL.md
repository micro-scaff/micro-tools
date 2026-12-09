---
name: mt-types
description: 在内部或外部 TypeScript 项目中接入、维护或排查 @mt-kit/types。适用于复用 AnyObject 或 EventName、处理类型导入和模块解析问题，以及维护 packages-types 的公开类型入口。
---

# MT Types

用目标项目的包管理器在实际消费该类型的包中安装 `@mt-kit/types`。只在应用内部编译时使用可装为开发依赖。如果发布的类型声明仍引用它，让下游可以按发布包的依赖声明解析该包。本仓库的 `@mt-kit/vue-hooks` 就把它列为依赖。

所有公开符号都从根入口做命名类型导入。包的 `main` 指向 `src/index.ts`，入口只导出类型。遇到模块解析问题时，先检查消费方的依赖安装和 TypeScript 模块解析配置，再检查安装后的包是否包含声明所引用的入口文件。

```ts
import type { AnyObject, EventName } from "@mt-kit/types";

const event: EventName = "click";
const data: AnyObject = { enabled: true };

if (typeof data.enabled === "boolean") {
  console.log(event, data.enabled);
}
```

- `AnyObject` 是键可以为 `string | symbol | number`、值为 `unknown` 的索引类型。访问值后按实际类型收窄。有固定字段契约时优先用能描述该契约的类型。
- `EventName` 是包内维护的 DOM 事件名称联合类型，覆盖部分鼠标、键盘、表单、焦点、窗口、触摸、拖放和媒体事件。需要支持更多事件或根据事件名称关联事件对象类型时，按目标元素和任务选择相应的 DOM 事件映射。
- 如果消费方启用了 `verbatimModuleSyntax` 并在依赖源码看到 TS1284，检查安装版本的子模块是否用 `export default` 导出仅类型符号。消费方使用 `import type` 仍会检查这些源码文件。在维护包时可把该处改成显式的类型导出，例如 `export type { IAnyObject as default }`，保留根入口的公开名称，再在启用该选项的项目验证。
- 在本仓库维护公开类型时，检查 `packages-types/src/index.ts` 的 `export type` 与对应子目录定义。修改现有联合类型时同时检查下游用法，例如 `packages-vue/vue-hooks/src/use-event-listener/index.ts`。可从仓库根目录运行 `pnpm exec tsc --noEmit -p packages-types/tsconfig.json`，再用消费项目已有的类型检查验证导入。
