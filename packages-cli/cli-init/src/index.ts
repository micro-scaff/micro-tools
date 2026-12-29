/**
 * CLI 的构建入口。bin/index.mjs 调用 run 启动命令，导入本模块本身不会执行初始化。
 *
 * 交互模式可通过 targets 选择工作区项目。detect 读取目标项目信息，loadCatalog 加载可选包。
 * planDependencies 和 planConfigs 负责生成可预览的变更，只有 applyPlan 会写入项目。
 * 构建时 scripts/catalog.mjs 还会调用 scanCatalog，为发布包生成 catalog.json。
 */
export { run } from "./cli";
export { applyPlan } from "./apply";
export {
  targets, detect
} from "./detect";
export {
  loadCatalog, scanCatalog
} from "./catalog";
export { planConfigs } from "./configs";
export { planDependencies } from "./plan";
