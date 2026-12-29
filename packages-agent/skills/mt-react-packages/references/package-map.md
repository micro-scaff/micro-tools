# 包映射

| 包 | 路径 | 主要导出 | 适用场景 |
| --- | --- | --- | --- |
| `@mt-kit/react-ant-design-extra` | `packages-react/react-ant-design-extra` | `DialogMode`、`DialogProps`、`DialogSize`、`open`、`openIndirect`、`useForm`、`WithModel` | Ant Design dialog/form 增强 |
| `@mt-kit/react-hooks` | `packages-react/react-hooks` | `useIsUnmounted`、`useAsync`、`useRequest`、`useHistory`、`useLocationQuery`、`useService`、`QueryHookResult`、`QueryTypes` | 通用 React hooks |
| `@mt-kit/react-rc` | `packages-react/react-rc` | `KeyValue` | 基础 React 组件 |

## 构建约定

- `react-ant-design-extra` 和 `react-rc` 使用 ESM 包模式。
- 多数 React 包使用 `unbuild` 输出 `dist/index.mjs` 和 `dist/index.d.ts`。
- 使用 Storybook React/Vite 做示例和调试。

## peer dependencies

- `react-ant-design-extra` 2.x 需要 `react >=18`、`react-dom >=18`、`react-router-dom >=7` 和 `antd >=6.3.0`。
- `react-hooks` 需要 `react >=18` 和 `react-router-dom >=7`。
- `react-rc` 需要 `react >=18`。

## 依赖注意

- `react-ant-design-extra` 依赖 `@mt-kit/utils`、`lodash-es`、`styled-components`。
- `react-hooks` 依赖 `lodash-es`、`qs` 和公开声明所需的 `@types/lodash-es`。
- `react-rc` 依赖 `lodash-es`、`styled-components`。
