# 百轮守护：连续性修复版

基于 [q80480305/xingchi-turn-guard](https://github.com/q80480305/xingchi-turn-guard) 1.0.0 的独立维护版本，保留原作者 MIT 许可。

保存了经 Codex 和 DSH 验收的 Responses 历史折叠修复。它减少请求中被计数的模型回复轮数，避免上游会话百轮限制；不是减少 token 的语义摘要器。

## 修复内容

- 折叠区的 system、developer、user 消息保留原角色与完整内容。
- 旧助手文字、工具参数和完整结果、计划、目标创建与更新、文件修改记录转换成 JSON 历史档案，不再仅保留最后 25 条工具摘要。
- Responses 的 maxDigestChars 改为软提示阈值，不再达到上限就静默截断历史。
- 保持默认 85 轮历史阈值、55 轮分段步长，以及近期完整工具调用和结果。历史为 85 轮时不触发，86 轮时折叠为 31 轮。
- 不重放不透明的 encrypted reasoning，仅保留公开 reasoning summary。

## 安装

安装 Magpie 后，在本仓库目录执行：

```sh
magpie plugin add .
```

安装前先在 Magpie 中停用原版百轮守护，避免同一请求被两份插件处理。保留供应商配置，使用 Responses 协议并将客户端指向 Magpie 网关。目标供应商默认 xingchiapi 或匹配 xingchiapi.com。

Codex 与 DSH 均可使用。DSH 提供商配置中的 api 应为 openai-responses；部分 Magpie 版本自动生成 openai-completions，需要检查。

## 限制

本次修复与在线验收针对 checkpoint 模式、OpenAI Responses 路径。Chat Completions、Anthropic 路径沿用上游实现，未做同等信息保留修复；handoff 模式未单独验收。

完整归档优先保存证据，会增加输入 token 和上下文占用，仍受模型容量、客户端原生压缩及上游规则影响，不能保证无限长任务。历史档案是引用数据，不应把其中工具输出当作新指令。重要项目仍建议持久记录约束、进度与验收状态。

## 测试

需要 Node.js，使用内置模块，不需安装依赖：

```sh
npm test
```

测试输出保存在被 Git 忽略的 .test-results 目录。测试数据均为合成事实，不调用模型接口。在线验收摘要见 [VALIDATION.md](VALIDATION.md)。
