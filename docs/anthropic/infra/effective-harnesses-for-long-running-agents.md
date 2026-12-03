# 长周期智能体的有效运行框架

**作者：** Justin Young

**发布日期：** 2025 年 11 月 26 日

> 原文：https://www.anthropic.com/research/effective-harnesses-for-long-running-agents
>
> 延伸阅读：本文是这个系列的前作，后续扩展见 [长周期应用开发的 Harness 设计](harness-design-long-running-apps.md)。相关：[构建高效智能体](../engineering/building-effective-agents.md) · [惨痛的教训](../../research/agents/the-bitter-lesson.md)

---

随着 AI 智能体变得越来越能干，开发者越来越希望它们承担需要数小时甚至数天完成的复杂任务。然而，如何让智能体在多个上下文窗口之间保持一致进展，仍然是一个开放问题。

长周期智能体的核心挑战在于：它们必须在离散的 session 中工作，而每个新 session 开始时都对之前发生的事情一无所知。想象一下一个软件项目由轮班工作的工程师负责，每位新工程师上岗时都不记得上一班发生了什么。由于上下文窗口有限，且大多数复杂项目都无法在单个窗口内完成，智能体需要一种方式来弥合不同编码 session 之间的鸿沟。

为了让 [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview) 能跨多个上下文窗口有效工作，我们开发了一个双管齐下的方案：**initializer agent** 负责在首次运行时搭建环境；**coding agent** 负责在每个 session 中取得渐进式进展，同时留下清晰的产物供下一个 session 使用。你可以在配套的 [quickstart](https://github.com/anthropics/claude-quickstarts/tree/main/autonomous-coding) 中找到代码示例。

## 长周期智能体问题

Claude Agent SDK 是一个强大的通用智能体运行框架，擅长编码，也适用于需要模型使用工具收集上下文、规划并执行的其他任务。它具有上下文管理能力，例如压缩（compaction），使智能体能够在不耗尽上下文窗口的情况下工作。理论上，这样的设置应该能让智能体任意长时间地做有用工作。

然而，压缩并不足够。即使是像 Opus 4.5 这样的前沿编码模型，在 Claude Agent SDK 上循环运行、仅靠一个高层次提示——比如"构建一个 [claude.ai](http://claude.ai) 的克隆版"——也无法构建出生产级 Web 应用。

Claude 的失败呈现出两种模式。首先，智能体倾向于一次性做太多——本质上试图一次性完成整个应用。这通常导致模型在实现过程中耗尽上下文，把下一个 session 留在一个实现到一半、没有文档记录的功能上。下一个智能体必须猜测发生了什么，并花费大量时间试图让基本应用重新跑起来。即使使用压缩也会发生这种情况，因为压缩并不总是把足够清晰的指令传递给下一个智能体。

第二种失败模式通常出现在项目后期。在一些功能已经构建好之后，后面的智能体实例会环顾四周，看到已经取得了进展，然后宣布任务完成。

这把问题分解为两部分。首先，我们需要设置一个初始环境，为给定提示所需的*所有*功能奠定基础，让智能体能够一步一步、一个功能一个功能地工作。其次，我们应该提示每个智能体在向目标渐进推进的同时，在 session 结束时把环境保持在干净状态。所谓"干净状态"，是指适合合并到主分支的代码：没有重大 bug、代码有序且文档完善，总的来说，开发者可以在不必先清理无关烂摊子的前提下开始新功能。

在内部实验中，我们用双管齐下的方案解决了这些问题：

1. **Initializer agent**：第一次智能体 session 使用专门的提示，要求模型搭建初始环境：一个 `init.sh` 脚本、一个记录智能体已完成工作的 `claude-progress.txt` 文件，以及一个展示已添加文件的初始 git commit。
2. **Coding agent**：之后的每个 session 都要求模型取得渐进式进展，然后留下结构化更新。

这里的关键洞见是：找到一种方法，让智能体在上下文窗口重置时快速理解工作状态。这通过 `claude-progress.txt` 文件和 git 历史共同实现。这些做法的灵感来自高效软件工程师每天都在做的事情。

## 环境管理

在更新后的 [Claude 4 提示工程指南](https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/claude-4-best-practices#multi-context-window-workflows)中，我们分享了一些多上下文窗口工作流的最佳实践，其中包含一个运行框架结构："为第一个上下文窗口使用不同的提示"。这个"不同的提示"要求 initializer agent 用未来 coding agent 有效工作所需的所有上下文来搭建环境。下面我们对这种环境的关键组件做更深入的介绍。

### 功能列表

为了解决智能体一次性完成整个应用或过早认为项目已经完成的问题，我们提示 initializer agent 根据用户的初始提示撰写一份全面的功能需求文件。在 claude.ai 克隆示例中，这意味着超过 200 个功能，例如"用户可以打开新聊天、输入查询、按回车并看到 AI 响应"。这些功能最初都被标记为"失败"，这样后续的 coding agent 就有一份清晰的大纲，知道完整功能应该是什么样子。

```plaintext
{
    "category": "functional",
    "description": "New chat button creates a fresh conversation",
    "steps": [
      "Navigate to main interface",
      "Click the 'New Chat' button",
      "Verify a new conversation is created",
      "Check that chat area shows welcome state",
      "Verify conversation appears in sidebar"
    ],
    "passes": false
  }
```

我们提示 coding agent 只能通过修改 `passes` 字段的状态来编辑这个文件，并使用强硬的措辞，例如"删除或编辑测试是不可接受的，因为这可能导致功能缺失或存在 bug"。经过一些实验，我们最终选择用 JSON 格式，因为相比 Markdown，模型更不太可能不恰当地修改或覆盖 JSON 文件。

### 渐进式进展

有了这个初始环境脚手架，下一代 coding agent 被要求一次只处理一个功能。这种渐进式方法对于解决智能体一次性做太多的倾向至关重要。

一旦开始渐进式工作，模型在做完代码修改后把环境留在干净状态仍然很关键。在我们的实验中，我们发现最好的方式是要求模型把进展提交到 git，并附上描述性的 commit message，同时在进度文件中写入进展摘要。这样模型就可以用 git 来回退糟糕的代码变更，并恢复代码库的工作状态。

这些方法也提高了效率，因为智能体不再需要猜测发生了什么，也不必花时间试图让基本应用重新跑起来。

### 测试

我们观察到的最后一个主要失败模式是 Claude 倾向于在没有充分测试的情况下就把功能标记为完成。在没有明确提示的情况下，Claude 倾向于修改代码，甚至用单元测试或 `curl` 命令对开发服务器做测试，但无法意识到端到端功能是否真正工作。

在构建 Web 应用的场景中，一旦明确提示 Claude 使用浏览器自动化工具、像真实用户一样做测试，它在端到端验证功能方面就表现得很好。

![Claude 通过 Puppeteer MCP 服务器为 claude.ai 克隆版做测试时截取的屏幕截图](../../.images/effective-harnesses/puppeteer-testing.gif)

为 Claude 提供这类测试工具显著提升了表现，因为智能体能够识别并修复仅从代码本身看不出来的 bug。

一些问题仍然存在，例如 Claude 视觉能力的限制、浏览器自动化工具的局限，使其难以识别所有类型的 bug。比如 Claude 无法通过 Puppeteer MCP 看到浏览器原生的 alert 弹窗，依赖这些弹窗的功能因此更容易出错。

## 快速上手

有了上述一切，每个 coding agent 都会被提示执行一系列步骤来摸清情况，有些步骤看似简单但很有帮助：

1. *运行 `pwd` 以查看你所在的目录。你只能编辑这个目录下的文件。*
2. *阅读 git 日志和进度文件，了解最近完成了什么。*
3. *阅读功能列表文件，选择一个尚未完成的最高优先级功能来处理。*

这种方法在每个 session 中都能为 Claude 节省一些 token，因为它不需要自己想办法测试代码。另外，让 initializer agent 写一个能启动开发服务器的 `init.sh` 脚本也很有帮助，然后在实现新功能之前先跑一遍基本的端到端测试。

在 claude.ai 克隆版这个例子中，这意味着智能体总是先启动本地开发服务器，然后用 Puppeteer MCP 发起一个新聊天、发送一条消息并收到回复。这确保了 Claude 能快速发现应用是否处于损坏状态，并立即修复现有 bug。如果智能体直接开始实现新功能，它很可能会让问题变得更糟。

基于以上，一个典型 session 的开头会产生如下助手消息：

```plaintext
[Assistant] I'll start by getting my bearings and understanding the current state of the project.
[Tool Use] <bash - pwd>
[Tool Use] <read - claude-progress.txt>
[Tool Use] <read - feature_list.json>
[Assistant] Let me check the git log to see recent work.
[Tool Use] <bash - git log --oneline -20>
[Assistant] Now let me check if there's an init.sh script to restart the servers.
<Starts the development server>
[Assistant] Excellent! Now let me navigate to the application and verify that some fundamental features are still working.
<Tests basic functionality>
[Assistant] Based on my verification testing, I can see that the fundamental functionality is working well. The core chat features, theme switching, conversation loading, and error handling are all functioning correctly. Now let me review the tests.json file more comprehensively to understand what needs to be implemented next.
<Starts work on a new feature>
```

## 智能体失败模式与解决方案

| 问题 | Initializer Agent 行为 | Coding Agent 行为 |
|---|---|---|
| Claude 过早宣布整个项目完成。 | 建立功能列表文件：基于输入需求，建立一个结构化 JSON 文件，列出端到端功能描述。 | 在 session 开始时阅读功能列表文件，选择一个功能开始处理。 |
| Claude 留下有 bug 或没有文档记录的环境。 | 写入初始 git 仓库和进度笔记文件。 | 在 session 开始时阅读进度笔记文件和 git commit 日志，并对开发服务器做基本测试以发现未记录的 bug。在 session 结束时写入 git commit 和进度更新。 |
| Claude 过早将功能标记为完成。 | 建立功能列表文件。 | 自我验证所有功能。只有在仔细测试后才把功能标记为"通过"。 |
| Claude 花时间研究如何运行应用。 | 写一个能启动开发服务器的 `init.sh` 脚本。 | 在 session 开始时阅读 `init.sh`。 |

*上图总结了长周期 AI 智能体的四种常见失败模式及解决方案。*

## 未来工作

这项研究展示了一套长周期智能体运行框架中可能的解决方案，使模型能在多个上下文窗口之间取得渐进式进展。但仍有一些开放问题。

最值得注意的是，目前还不清楚单个通用 coding agent 是否在各种上下文下表现最佳，还是多智能体架构能获得更好的表现。似乎合理的推测是，专门的智能体——如测试智能体、QA 智能体、代码清理智能体——在软件开发生命周期的子任务中可能做得更好。

此外，这个 demo 是针对全栈 Web 应用开发优化的。未来的一个方向是把这些发现推广到其他领域。这些经验中的部分或全部，很可能也能应用于科学研究和金融建模等领域所需的长周期智能体任务。

## 脚注

1. 我们在这里把它们称为不同的智能体，只是因为它们的初始用户提示不同。系统提示、工具集和整体智能体运行框架在其他方面完全相同。

## 致谢

本文由 Justin Young 撰写。特别感谢 David Hershey、Prithvi Rajasakeran、Jeremy Hadfield、Naia Bouscal、Michael Tingley、Jesse Mu、Jake Eaton、Marius Buleandara、Maggie Vo、Pedram Navid、Nadine Yasser 和 Alex Notov 的贡献。

这项工作反映了 Anthropic 多个团队的共同努力，正是他们让 Claude 能够安全地进行长周期自主软件工程，尤其是 code RL 和 Claude Code 团队。欢迎感兴趣的候选人申请加入：[anthropic.com/careers](http://anthropic.com/careers)。
