# 浏览器接口

都从 `@mt-kit/utils` 根入口命名导入。外部项目以实际安装版本的声明为准。

## 存储和交互

- `cookieHelper.setCookie(name, value, options?)`、`.getCookie(name)`、`.deleteCookie(name, options?)` 操作页面 Cookie。数字 `expires` 以秒为单位，`sameSite` 接受 `"Strict"`、`"Lax"`、`"None"`。删除有路径或域配置的 Cookie 时沿用设置时的 `path` 和 `domain`。
- `localStorageHelper.set({ key, value, expire? })` 保存带过期信息的 JSON。`expire` 以天为单位，可用小数。`.get<T>(key)` 在不存在或已过期时返回 `null`，单键删除用 `.delete(key)`，`.clear()` 会清除当前源的整个 localStorage。读取已有键时确认它按该 helper 的格式写入。
- `copyText(text, onSuccess?)` 优先走 Clipboard API，检查安全上下文和用户触发条件。当前 Clipboard 分支会记录错误并以错误对象兑现 Promise。`execCommand` 回退分支成功时调用回调，但 Promise 保持待定，失败时会拒绝。用成功回调更新界面，并测试两种分支的失败场景。
- `openWindow(url, { target, noopener, noreferrer })` 返回 `void`，后两个选项默认开启。弹窗行为需要在实际用户手势下验证。
- `createContainer({ positionOptions, append, customElement })` 返回 `{ element, remove }`。仅在 `append: true` 时自动挂载，有 `customElement` 时追加到该元素，否则追加到 `document.body`。

## 图片和文件

- `downloadByUrl({ url, target?, fileName?, isCORS? })` 触发浏览器下载或打开 URL，返回布尔值。文件名和跨域下载行为同时受浏览器及 HTTP 响应头影响。
- `downloadDataFile(data, filename, mime?, bom?)` 适用于已有 `BlobPart` 的导出数据。`downloadBase64File(dataUrl, filename, mime?, bom?)` 走 `imageBase64ToBlob` 解析 Data URL，传入 `data:<MIME>;base64,...` 形式。
- `imageUrlToBase64(url, mimeType?)` 返回 Promise，跨域图片需要服务端允许 Canvas 读取。`downloadUrlFile(url, filename, mime?, bom?)` 走这条图片转换链路并返回 `void`。需要等待或捕获转换错误时，直接等待 `imageUrlToBase64` 再调用下载函数。

## iframe 和设备

- 在浏览器中用 `const bridge = new IframeMessage()` 创建实例，通过 `bridge.createIframe(url)` 挂载 iframe，再用 `bridge.onMessage(callback)` 注册监听。等待 iframe 就绪后用 `bridge.postMessage({ type, data })` 发送消息。接收端会校验 iframe 的窗口、origin 和基本消息形状。移除监听时将同一回调传给 `bridge.removeMessageListener(callback)`。重新创建 iframe 后需重新注册监听。消息类型通过 `import type { Message } from "@mt-kit/utils"` 引入。
- 只需要语言、浏览器或屏幕信息时可调用 `deviceLanguage`、`deviceBrowser`、`deviceScreen` 等单项函数。`deviceAll()` 默认包含定位和公网 IP 查询，分别涉及浏览器权限和第三方网络请求。按任务关闭不需要的来源，例如 `deviceAll({ location: false, publicIp: false })`。关闭的字段会从返回对象中省略，读取时以实际开启项为准。
- `getAvailableFonts`、`measureTextWidthDom`、`measureTextWidthCanvas` 依赖客户端渲染环境。`fingerprint()` 的结果会随浏览器环境变化。若明确需要使用它并自定义选项，注意传入对象会替代函数缺省选项，需显式保留所需的排除项，例如 `publicIp: false`。
