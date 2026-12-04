---
layout: home
title: DHX Blog
hero:
  name: DHX Blog
  text: AI / Agent 技术译文集
  tagline: 把值得读的英文原文翻译成中文，按主题归档
  actions:
    - theme: brand
      text: 开始阅读
      link: /anthropic/engineering/building-effective-agents
    - theme: alt
      text: 原文仓库
      link: https://github.com/a981008/doc
features:
  - title: Anthropic 工程实践
    details: 智能体构建方法、上下文工程、工具设计、记忆系统
  - title: Agent 基础设施
    details: Managed Agents、运行框架（Harness）、长周期任务
  - title: 智能体研究
    details: 智能体定义、递归语言模型、上下文腐蚀、检索与循环
  - title: 记忆与上下文管理
    details: MemGPT、Memory OS、记忆优化
---

## Anthropic 工程实践

- [构建高效智能体（Building Effective Agents）](./anthropic/engineering/building-effective-agents.md) —— 工作流 vs 智能体、五种常见模式、框架选择与实施要点
- [面向 AI 智能体的有效上下文工程](./anthropic/engineering/effective-context-engineering-for-ai-agents.md) —— 上下文工程与提示词工程的区别、系统提示的“高度”、长周期上下文策略
- [用智能体写工具](./anthropic/engineering/writing-tools-for-agents.md) —— 为什么给智能体写工具不同于给人写 API，以及怎么迭代优化
- [长周期智能体的上下文编辑与记忆](./anthropic/engineering/memory-and-context-editing-cookbook.md) —— Claude Cookbook：记忆工具 + 上下文编辑，跨会话学习与长会话管理
- [智能体记忆的组成](./anthropic/engineering/components-of-agent-memory.md) —— 记忆笔记、表示、注入上下文四层结构，以及“做梦”如何修正与扩展记忆

## Agent 基础设施

- [扩展 Managed Agents：把“大脑”与“双手”解耦](./anthropic/infra/scaling-managed-agents.md) —— Session / Orchestration / Harness / Sandbox 六组件接口
- [长周期智能体的有效运行框架](./anthropic/infra/effective-harnesses-for-long-running-agents.md) —— 环境管理、进度记录、上下文交接
- [长周期应用开发的 Harness 设计](./anthropic/infra/harness-design-long-running-apps.md) —— 为什么简单实现会失败，如何把主观质量变成可评分

## 智能体研究

- [我认为「智能体」终于有了一个广泛认可的定义](./research/agents/simonwillison-agents-2025.md) —— Simon Willison
- [LLM 驱动的自主智能体](./research/agents/llm-powered-autonomous-agents.md) —— Lilian Weng 的经典综述：规划、记忆、工具使用三大组件，以及 MIPS、ReAct、Reflexion 与早期智能体实践
- [递归语言模型（Recursive Language Models）](./research/agents/recursive-language-models.md) —— arXiv 2512.24601
- [上下文腐蚀：输入 token 增加如何影响 LLM 性能](./research/agents/context-rot.md) —— Chroma Research
- [Grep 就是你所需的一切吗？](./research/agents/is-grep-all-you-need.md) —— Agent Harness 如何重塑 Agentic 搜索
- [万物皆为 Ralph 循环](./research/agents/everything-is-a-ralph-loop.md) —— Geoffrey Huntley
- [惨痛的教训（The Bitter Lesson）](./research/agents/the-bitter-lesson.md) —— Rich Sutton
- [你的野心，才是智能体的瓶颈](./research/agents/your-ambition-is-your-agents-bottleneck.md) —— Addy Osmani：为什么 10x 目标反而更容易，以及验证、决策、砍掉这三道关口
- [如何更有野心：给"带模型的人"的一份教程](./research/agents/how-to-be-more-ambitious.md) —— Felix Rieseberg：高度、深度、广度三种野心，以及自我效能
- [如何把 AI 智能体用到“危险地好用”](./research/agents/dangerously-good-with-ai-agents.md) —— Greg Isenberg 的七部分实战指南：简报、记忆、技能、评测、品味、多智能体、日程

## 记忆与上下文管理

- [AI Agent 记忆优化](./research/memory/ai-agent-memory-optimization.md) —— 对话记忆管理技术对比
- [MemGPT：将 LLMs 当做操作系统](./research/memory/MemGPT-Towards_LLMs_as_Operating_Systems.md) —— arXiv 2310.08560
- [Memory OS of AI Agent](./research/memory/memory-os-ai-agent.md) —— arXiv 2506.06326

## 目录结构

```
docs/
├── index.md                    # 本索引页
├── .images/<slug>/             # 各文章配图
├── anthropic/
│   ├── engineering/            # 智能体构建、上下文工程、工具设计
│   └── infra/                  # Managed Agents、Harness、长周期任务
└── research/
    ├── agents/                 # 智能体定义、RLM、上下文腐蚀、检索、循环
    └── memory/                 # MemGPT、Memory OS、记忆优化
```

新增文章：在对应子目录下新建 `.md`，并在 `.vitepress/config.js` 的 `SECTIONS` 中加一行，即可出现在侧边栏。

- 图片引用：`../../.images/<slug>/xxx.png`
- 文章互链：相对路径，如 `../engineering/xxx.md`

## 部署

推送到 `main` 分支后会自动部署到 GitHub Pages：
https://a981008.github.io/doc/
