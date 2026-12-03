# 我认为「智能体」终于有了一个广泛认可的定义，可以当作有用的术语了

**作者：** Simon Willison

**发布日期：** 2025 年 9 月 18 日

> 原文：https://simonwillison.net/2025/Sep/18/agents/
>
> 延伸阅读：[构建高效智能体](../../anthropic/engineering/building-effective-agents.md) · [面向 AI 智能体的有效上下文工程](../../anthropic/engineering/effective-context-engineering-for-ai-agents.md) · [用智能体写工具](../../anthropic/engineering/writing-tools-for-agents.md)

---

> 译注：这篇短文给出了被 Anthropic《面向 AI 智能体的有效上下文工程》直接引用的那句定义——「智能体就是在循环中自主使用工具的 LLM」。它是整个译文中「agent / 智能体」一词的标准出处。仓库中原有一篇同址旧译文，本次以更完整的版本（本地配图、统一术语、站内互链）替换之。

---

过去几周我注意到一件有趣的事：我开始在对话中使用「智能体（agent）」这个词，而不觉得有必要随即给它下定义、翻个白眼，或者给它加上引号。

这对我来说是一次重大的个人性格成长！

往后我谈到智能体时，就用这个定义：

**LLM 智能体在循环中运行工具以达成一个目标。**

在过去几年里，我对在有意义的沟通中使用「智能体」一词*非常*犹豫。它给我的感觉是流行语宾果游戏的终极形态——人人都在谈智能体，但如果你追问他们，每个人脑子里对智能体究竟是什么似乎都有不同的模型。

我甚至开始在我的 [agent-definitions 标签](https://simonwillison.net/tags/agent-definitions/)下收集各种定义，包括在 Twitter 上众筹了 211 个定义，并尝试用 Gemini 对它们做总结和分组（我得到了 [13 组](https://gist.github.com/simonw/beaa5f90133b30724c5cc1c4008d0654#response)，这是其中的[「使用工具的 LLM」组](https://gist.github.com/simonw/beaa5f90133b30724c5cc1c4008d0654#2-tool-using-llms)）。

术语只有在你能确信交谈对象和你共享同一定义时才有用！如果不共享，沟通反而变得*更低效*——你可能会热情洋溢地讨论两个完全不同的概念，白白浪费时间。

事实证明这并非新问题。在 1994 年的《Intelligent Agents: Theory and Practice》一书中，[Michael Wooldridge 写道](https://www.cs.ox.ac.uk/people/michael.wooldridge/pubs/ker95/subsection3_1_1.html)：

> Carl Hewitt 最近指出，「什么是智能体？」这个问题让基于智能体的计算领域感到尴尬，正如「什么是智能？」这个问题让主流 AI 领域感到尴尬一样。问题在于，尽管这个术语被广泛使用，被许多在密切相关领域工作的人使用，人们却始终无法给出一个被普遍接受的单一定义。

只要智能体缺乏一个共同认可的定义，使用这个词就会降低而非提高对话的清晰度。

在 AI 工程领域，我想我们终于就一个足够广泛接受的定义达成了共识，现在可以围绕智能体展开有成效的对话了。

## 在循环中运行工具以达成目标

LLM 智能体*在循环中运行工具以达成一个目标*。让我们拆解一下。

「循环中的工具」这个定义已经流行了一段时间——尤其是 Anthropic [已经选定了这一个](https://simonwillison.net/2025/May/22/tools-in-a-loop/)。这一模式已经被固化进许多 LLM API，表现为工具或函数调用——LLM 被赋予请求执行某些动作的能力，这些工具的结果会被回传给模型，让它继续推理并解决给定问题。

「以达成一个目标」说明这些不是无限循环——存在一个停止条件。

我曾犹豫是否要写明「……一个由用户设定的目标」。我决定这不是定义的必要组成部分：我们已经有了子智能体模式，由另一个 LLM 来设定目标（见 [Claude Code](https://simonwillison.net/2025/Jun/2/claude-trace/) 和 [Claude Research](https://simonwillison.net/2025/Jun/14/multi-agent-research-system/)）。

仍然存在几乎无穷多的备选定义：如果你和 LLM 构建技术领域之外的人交谈，仍很可能遇到旅行社式的类比、把智能体当成员工替代品，或者对「自主（autonomous）」一词的兴奋使用。在这些情境下，要澄清对方使用的定义，才能进行有成效的对话。

但从现在起，如果一个技术实现者告诉我他们在构建一个「智能体」，我会假定他们的意思是：把工具接到 LLM 上，用这些工具在一个有界循环中达成目标。

有些人坚持认为智能体必须有记忆。「循环中的工具」模型本身就内置了一种基本形式的记忆：那些工具调用是作为与模型的对话的一部分而构造的，对话中之前的步骤提供了短期记忆，这对达成当前指定目标至关重要。

如果你想要长期记忆，最有希望的实现方式是[再加一组工具](https://simonwillison.net/2025/Sep/12/claude-memory/)！

## 把智能体当作人类替代品，是我最不喜欢的那个定义

如果你和非技术背景的商业人士交谈，可能会遇到一个令人沮丧地常见的备选定义：把智能体当作人类员工的替代品。这通常表现为「客服智能体」的形式，但你也会看到有人认为应该有营销智能体、销售智能体、会计智能体等等。

如果有人调查《财富》500 强企业的「智能体战略」，很可能指的就是这个。不过，想从他们那里得到一个清晰、明确的「什么是智能体？」的回答，祝你好运！

这类智能体仍然属于科幻。如果你的智能体战略是用某个定义模糊的 AI 系统（底层很可能就是一个系统提示词加一组工具）来替代人类员工，那你最终会极度失望。

因为有一个关键特征是人类员工所独有的：**问责能力（accountability）**。人可以为自己的行为负责，并从错误中学习。把一个 AI 智能体放进[绩效改进计划（performance improvement plan）](https://en.m.wikipedia.org/wiki/Performance_improvement#Performance_improvement_plans)毫无意义！

有意思的是，人类还拥有**能动性及自主意志（agency）**。他们能形成自己的目标和意图，并自主采取行动去实现——同时为这些决定承担责任。尽管名字里带着这个词，AI 智能体却完全做不到这些。

这张[传奇般的 1979 年 IBM 培训幻灯片](https://simonwillison.net/2025/Feb/3/a-computer-can-never-be-held-accountable/)把我们需要知道的都说清楚了：

![计算机永远不能被追责](../../.images/simonwillison-agents-2025/fig1-accountability.jpg)

*图：1979 年 IBM 培训幻灯片——「计算机永远不能被追究责任。因此，计算机永远不能承担管理工作。」*

## OpenAI 需要把他们的说法理顺

据我所知，智能体定义混乱的最大单一来源，是 OpenAI 自己。

OpenAI CEO Sam Altman 喜欢把智能体[称为](https://simonwillison.net/2025/Jan/23/introducing-operator/)「能独立为你完成工作的 AI 系统」。

早在 7 月，OpenAI [推出了一项产品功能](https://openai.com/index/introducing-chatgpt-agent/)，叫「ChatGPT agent」，它实际上是一个浏览器自动化系统——在 ChatGPT 中打开该选项，它就能启动一个真实的网络浏览器，直接用它与网页交互。

而 3 月，OpenAI [发布了一个 Agents SDK](https://openai.com/index/new-tools-for-building-agents/)，包含 Python（[openai-agents](https://pypi.org/project/openai-agents/)）和 JavaScript（[@openai/agents](https://www.npmjs.com/package/@openai/agents)）库。这个才更贴合「循环中的工具」的理念。

到这个地步，OpenAI 想统一他们的各种定义可能已经太晚了。我打算无视他们其他那些说法，坚持用「循环中的工具」！

## 这个问题早就有了梗图

Josh Bickett 在 2023 年 11 月[发了这条推文](https://twitter.com/josh_bickett/status/1725556267014595032)：

> What is an AI agent?（什么是 AI 智能体？）

![关于智能体定义的梗图](../../.images/simonwillison-agents-2025/fig2-agent-meme.jpg)

*图：一张正态分布曲线梗图，横轴从「我不知道 AI agent 是什么，也不想知道」到「我知道 AI agent 是什么，并且我当初就知道」。我想我已经从左端一路爬到了右端。*

我想我已经从那条曲线的左边，一路爬到了右边。

---

**发布信息：** 2025 年 9 月 18 日 · 标签：[agents](https://simonwillison.net/tags/agents/)、[ai](https://simonwillison.net/tags/ai/)、[llms](https://simonwillison.net/tags/llms/)、[agent-definitions](https://simonwillison.net/tags/agent-definitions/)

*译注：文中的「agency」与「agent」同源，中文分别译作「能动性/自主意志」与「智能体」，以保留作者关于「AI 智能体名不副实」的论述。原图 1 的英文幻灯片文字见 alt 文本，已译出。*
