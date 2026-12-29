# @mt-kit/utils

## 1.8.2

### Patch Changes

- 548e931: 修复 Node.js 原生加载 ESM 时的目录导入和 DOM 访问错误。工具库为 CommonJS 提供独立的 `.cjs` 入口，并保留原有浏览器 UMD 文件。

## 1.8.1

### Patch Changes

- docs 文档布丁

## 1.8.0

### Minor Changes

- 修复 Sourcemap for "xxx.js" points to missing source files

## 1.7.0

### Minor Changes

- 新增 queue 队列方法

## 1.6.0

### Minor Changes

- 增加 createDedupedRequest

## 1.5.1

### Patch Changes

- downloadByUrl 增加参数 isCORS，默认 false

## 1.5.0

### Minor Changes

- 强制添加response-content-disposition参数以确保文件下载

## 1.4.0

### Minor Changes

- 迁移方法到 @mt-kit/utils

## 1.3.0

### Minor Changes

- 新增 createContainer

## 1.2.2

### Patch Changes

- 新增类型导出，及 fingerprint 参数传入

## 1.2.1

### Patch Changes

- 更新文档

## 1.2.0

### Minor Changes

- 更新 api，新增获取设备信息

## 1.1.0

### Minor Changes

- 修复 get 方法返回值，确保返回值为 parsedItem.value
