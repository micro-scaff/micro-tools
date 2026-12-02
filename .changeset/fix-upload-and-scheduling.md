---
"@mt-kit/request-axios": patch
"@mt-kit/utils": patch
---

修复 PUT 上传的默认权限。需要对象 ACL 时，可通过上传配置的请求头显式传入。

修复同一队列中重叠任务的取消状态，以及动画帧回调抛错后无法安排下一帧的问题。
