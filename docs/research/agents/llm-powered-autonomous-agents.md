# LLM 驱动的自主智能体

> 原文：[LLM Powered Autonomous Agents](https://lilianweng.github.io/posts/2023-06-23-agent/)（Lil'Log，Lilian Weng，2023 年 6 月 23 日）
>
> 译注：这是智能体领域流传最广的入门综述之一，把「规划 / 记忆 / 工具使用」三大组件、ReAct 与 Reflexion 这类自反思范式、MIPS 向量检索，以及 ChemCrow、生成式智能体、AutoGPT、GPT-Engineer 等早期实践串成了一条线。文中代码块、提示词与论文标题保留英文原文，公式按 LaTeX 原样保留。

以 LLM 作为核心控制器来构建智能体，是个很酷的概念。[AutoGPT](https://github.com/Significant-Gravitas/Auto-GPT)、[GPT-Engineer](https://github.com/AntonOsika/gpt-engineer) 和 [BabyAGI](https://github.com/yoheinakajima/babyagi) 等几个概念验证 demo 就是很能启发人的例子。LLM 的潜力不止于生成写得漂亮的文案、故事、文章和程序；它可以被看作一个强大的通用问题求解器。

## 智能体系统总览

在以 LLM 驱动的自主智能体系统中，LLM 充当智能体的大脑，并由几个关键组件辅佐：

- **规划**
  - 子目标与分解：智能体把大任务拆解为更小、更易管理的子目标，从而高效地处理复杂任务。
  - 反思与改进：智能体能够对过去的动作做自我批评与自我反思，从错误中学习并在后续步骤中修正，从而提升最终结果的质量。
- **记忆**
  - 短期记忆：我把所有上下文内学习（in-context learning，见 [Prompt Engineering](https://lilianweng.github.io/posts/2023-03-15-prompt-engineering/)）都视为在利用模型的短期记忆来学习。
  - 长期记忆：这为智能体提供了在较长时间跨度内保留并召回（近乎无限的）信息的能力，通常借助外部向量存储与快速检索来实现。
- **工具使用**
  - 智能体学会调用外部 API，以获取模型权重中缺失的额外信息（这些信息在预训练之后往往很难改动），包括实时信息、代码执行能力、对专有信息源的访问等等。

![LLM 驱动的自主智能体系统总览](../../.images/llm-powered-autonomous-agents/agent-overview.png)

## 组件一：规划

复杂的任务通常包含许多步骤。智能体需要知道这些步骤分别是什么，并提前做好规划。

### 任务分解

[**思维链**](https://lilianweng.github.io/posts/2023-03-15-prompt-engineering/#chain-of-thought-cot)（Chain of Thought，CoT；[Wei et al. 2022](https://arxiv.org/abs/2201.11903)）已经成为提升模型在复杂任务上表现的标准提示技术。模型被要求「一步一步地思考」，从而在测试阶段投入更多计算，把困难任务分解成更小、更简单的步骤。CoT 把大任务转化为多个可管理的任务，也让我们得以一窥模型的思考过程。

**思维树**（Tree of Thoughts，[Yao et al. 2023](https://arxiv.org/abs/2305.10601)）扩展了 CoT：在每一步探索多种推理可能性。它先把问题分解为多个思考步骤，并在每一步生成多个想法，从而形成树状结构。搜索过程可以是 BFS（广度优先搜索）或 DFS（深度优先搜索），每个状态由分类器（通过提示）或多数投票来评估。

任务分解可以通过三种方式完成：（1）用简单提示让 LLM 自己做，例如 `"Steps for XYZ.\n1."`、`"What are the subgoals for achieving XYZ?"`；（2）使用任务相关的指令，例如写小说时用 `"Write a story outline."`；（3）借助人类输入。

另一种相当不同的思路是 **LLM+P**（[Liu et al. 2023](https://arxiv.org/abs/2304.11477)），它依赖外部的经典规划器来做长时程规划。该方法用规划领域定义语言（PDDL）作为描述规划问题的中间接口。在这个流程里，LLM 先（1）把问题翻译成 "Problem PDDL"，然后（2）请求经典规划器基于已有的 "Domain PDDL" 生成 PDDL 规划，最后（3）把 PDDL 规划翻译回自然语言。本质上，规划这一步被外包给了外部工具——前提是存在领域相关的 PDDL 和合适的规划器，这在某些机器人场景中很常见，但在许多其他领域并非如此。

### 自我反思

自我反思是自主智能体通过修正过去的动作决策、纠正先前错误来迭代改进的关键能力。在试错不可避免的真实任务中，它扮演着至关重要的角色。

**ReAct**（[Yao et al. 2023](https://arxiv.org/abs/2210.03629)）把推理与行动整合进 LLM：将动作空间扩展为「任务相关的离散动作」与「语言空间」的组合。前者让 LLM 能与环境交互（例如调用维基百科搜索 API），后者则提示 LLM 用自然语言生成推理轨迹。

ReAct 的提示模板为 LLM 给出了显式的思考步骤，大致格式为：

```text
Thought: ...
Action: ...
Observation: ...
... (Repeated many times)
```

![知识密集型任务（如 HotpotQA、FEVER）与决策任务（如 AlfWorld Env、WebShop）上的推理轨迹示例](../../.images/llm-powered-autonomous-agents/react.png)

在知识密集型任务与决策任务这两类实验中，`ReAct` 都优于只保留 `Act` 的基线（即去掉 `Thought: …` 这一步）。

**Reflexion**（[Shinn & Labash 2023](https://arxiv.org/abs/2303.11366)）是一个让智能体具备动态记忆与自我反思能力、从而提升推理技能的框架。Reflexion 采用标准的强化学习设定：奖励模型给出简单的二值奖励，动作空间沿用 ReAct 的设定——在任务相关的动作空间上加入语言，以支持复杂的推理步骤。每执行一个动作 $a_t$ 之后，智能体计算一个启发式指标 $h_t$，并可根据自我反思的结果，*决定是否重置*环境以开始新一轮尝试。

![Reflexion 框架示意](../../.images/llm-powered-autonomous-agents/reflexion.png)

启发式函数用来判定一条轨迹何时低效、或者包含幻觉，应当被中止。低效规划指的是耗时过长却始终没有成功的轨迹；幻觉则定义为出现一串连续相同的动作、导致环境返回相同观测。

自我反思的生成方式，是给 LLM 看两个示例，每个示例是一对（失败的轨迹，用于引导后续计划改变的理想反思）。随后这些反思被加入智能体的工作记忆，最多三条，作为查询 LLM 时的上下文。

![在 AlfWorld Env 与 HotpotQA 上的实验。在 AlfWorld 中，幻觉是比低效规划更常见的失败模式](../../.images/llm-powered-autonomous-agents/reflexion-exp.png)

**事后链**（Chain of Hindsight，CoH；[Liu et al. 2023](https://arxiv.org/abs/2302.02676)）通过显式地把一系列带有反馈标注的过往输出呈现给模型，鼓励模型在自己的输出上继续改进。人类反馈数据是一组 $D_h = \{(x, y_i , r_i , z_i)\}_{i=1}^n$，其中 $x$ 是提示，每个 $y_i$ 是模型的一次补全，$r_i$ 是人类对 $y_i$ 的评分，$z_i$ 是相应的人类事后反馈。假定这些反馈元组按奖励排序，$r_n \geq r_{n-1} \geq \dots \geq r_1$。整个流程是监督微调，数据形如 $\tau_h = (x, z_i, y_i, z_j, y_j, \dots, z_n, y_n)$，其中 $1 \leq i \leq j \leq n$。模型被微调为只在给定序列前缀的条件下预测 $y_n$，这样模型就能依据反馈序列自我反思、产出更好的输出。在测试时，模型还可以选择接受多轮由人类标注者提供的指令。

为避免过拟合，CoH 增加了一个正则项来最大化预训练数据集的对数似然。为避免走捷径、直接复制（因为反馈序列中有很多常见词），他们在训练时随机屏蔽 0%–5% 的过往 token。

他们实验所用的训练数据集由三部分组合而成：[WebGPT 对比数据](https://huggingface.co/datasets/openai/webgpt_comparisons)、[来自人类反馈的摘要数据](https://github.com/openai/summarize-from-feedback)，以及[人类偏好数据集](https://github.com/anthropics/hh-rlhf)。

![用 CoH 微调后，模型能够遵循指令，在一串序列中逐步改进输出](../../.images/llm-powered-autonomous-agents/CoH.png)

CoH 的思路是：在上下文中呈现一段逐步改进的输出历史，训练模型顺应这一趋势、产出更好的输出。**算法蒸馏**（Algorithm Distillation，AD；[Laskin et al. 2023](https://arxiv.org/abs/2210.14215)）把同样的思路用到强化学习任务的跨回合轨迹上——在这里，*算法*被封装进一个以长历史为条件的策略中。考虑到智能体会与环境交互很多次，且每个回合都略有进步，AD 把这段学习历史拼接起来喂给模型。于是我们期望它预测的下一个动作能带来比之前尝试更好的表现。其目标是学习 RL 的*过程*，而不是训练一个任务专用的策略本身。

![算法蒸馏（AD）的工作方式示意](../../.images/llm-powered-autonomous-agents/algorithm-distillation.png)

该论文假设：任何能生成一组学习历史的算法，都可以通过对动作做行为克隆而被蒸馏进一个神经网络。历史数据由一组源策略生成，每个源策略针对特定任务训练。在训练阶段，每次 RL 运行时随机采样一个任务，并用多回合历史的一个子序列来训练，从而让学到的策略与任务无关。

现实中模型的上下文窗口长度有限，因此回合必须足够短，才能拼出多回合历史。要学到一个接近最优的上下文内 RL 算法，需要 2–4 个回合的多回合上下文。上下文内 RL 的涌现，需要足够长的上下文。

与三个基线相比——ED（专家蒸馏，用专家轨迹而非学习历史做行为克隆）、源策略（由 [UCB](https://lilianweng.github.io/posts/2018-01-23-multi-armed-bandit/#upper-confidence-bounds) 生成用于蒸馏的轨迹）、RL^2（[Duan et al. 2017](https://arxiv.org/abs/1611.02779)；因为它需要在线 RL，被用作上界）——AD 展示了上下文内 RL 的能力：尽管只使用离线 RL，性能却接近 RL^2，并且比其他基线学得快得多。当以源策略的部分训练历史为条件时，AD 的改进速度也远快于 ED 基线。

![AD、ED、源策略与 RL^2 在需要记忆与探索的环境上的对比。只给予二值奖励。源策略对「暗室」环境用 A3C 训练、对水迷宫用 DQN 训练](../../.images/llm-powered-autonomous-agents/algorithm-distillation-results.png)

## 组件二：记忆

（非常感谢 ChatGPT 帮我起草了这一节。在与 ChatGPT 的[对话](https://chat.openai.com/share/46ff149e-a4c7-4dd7-a800-fc4a642ea389)中，我对人脑以及用于快速 MIPS 的数据结构学到了很多。）

### 记忆的类型

记忆可以定义为获取、存储、保留以及之后取回信息的过程。人脑中有若干种类型的记忆。

**感觉记忆**（Sensory Memory）：这是记忆的最早阶段，能在原始刺激结束后短暂保留感官信息（视觉、听觉等）的印象。感觉记忆通常只持续几秒。其子类包括图像记忆（视觉）、回声记忆（听觉）和触觉记忆（触感）。

**短期记忆**（Short-Term Memory，STM）或**工作记忆**：它存储我们当前意识到、并且执行学习与推理等复杂认知任务所需的信息。短期记忆的容量被认为约为 7 个条目（[Miller 1956](https://lilianweng.github.io/posts/2023-06-23-agent/psychclassics.yorku.ca/Miller/)），持续 20–30 秒。

**长期记忆**（Long-Term Memory，LTM）：长期记忆能把信息存很久，从几天到几十年不等，存储容量基本无限。LTM 有两个子类型：

- 外显 / 陈述性记忆：这是关于事实与事件的记忆，指那些能被有意识回忆起来的记忆，包括情景记忆（事件与经历）和语义记忆（事实与概念）。
- 内隐 / 程序性记忆：这类记忆是无意识的，涉及自动执行的技能与惯例，比如骑自行车或打字。

![人类记忆的分类](../../.images/llm-powered-autonomous-agents/memory.png)

我们可以大致做如下映射：

- 感觉记忆 —— 为原始输入（文本、图像或其他模态）学习嵌入表示；
- 短期记忆 —— 上下文内学习。它短且有限，受 Transformer 有限上下文窗口长度的约束；
- 长期记忆 —— 智能体在查询时可访问的外部向量存储，通过快速检索获取。

### 最大内积搜索（MIPS）

外部记忆可以缓解有限注意力跨度的限制。一种标准做法是把信息的嵌入表示存入向量数据库，使其支持快速的最大内积搜索（[MIPS](https://en.wikipedia.org/wiki/Maximum_inner-product_search)）。为优化检索速度，常见选择是*近似最近邻（ANN）*算法：返回近似的 top k 最近邻，以少量精度损失换取巨大提速。

几种常见的、用于快速 MIPS 的 ANN 算法：

- [**LSH**](https://en.wikipedia.org/wiki/Locality-sensitive_hashing)（Locality-Sensitive Hashing，局部敏感哈希）：它引入一个*哈希*函数，使相似的输入项以高概率被映射到同一个桶中，而桶的数量远小于输入数量。
- [**ANNOY**](https://github.com/spotify/annoy)（Approximate Nearest Neighbors Oh Yeah）：核心数据结构是*随机投影树*，即一组二叉树，每个非叶节点代表一个把输入空间一分为二的超平面，每个叶节点存一个数据点。树是独立且随机构建的，所以某种程度上它模拟了哈希函数。ANNOY 的搜索会在所有树上进行，迭代地走向离查询最近的那一半，然后聚合结果。这个思路与 KD 树相当接近，但可扩展性好得多。
- [**HNSW**](https://arxiv.org/abs/1603.09320)（Hierarchical Navigable Small World，分层可导航小世界）：灵感来自[小世界网络](https://en.wikipedia.org/wiki/Small-world_network)——大多数节点都能在很少几步内到达其他任意节点，比如社交网络中的「六度分隔」。HNSW 为这些小世界图构建分层结构，底层包含真实数据点，中间层则创建快捷路径以加速搜索。执行搜索时，HNSW 从顶层的随机节点出发，朝目标导航；当无法再靠近时，就下移到下一层，直到抵达底层。上层中的每次移动都可能在数据空间中跨越很大距离，而底层中的每次移动则精化搜索质量。
- [**FAISS**](https://github.com/facebookresearch/faiss)（Facebook AI Similarity Search）：它基于一个假设——在高维空间中节点间距离服从高斯分布，因此数据点应当存在*聚类*。FAISS 应用向量量化：把向量空间划分为若干簇，再在簇内进一步精化量化。搜索时先用粗量化找出候选簇，再在候选簇内用更细的量化深入查找。
- [**ScaNN**](https://github.com/google-research/google-research/tree/master/scann)（Scalable Nearest Neighbors）：ScaNN 的主要创新是*各向异性向量量化*。它把数据点 $x_i$ 量化为 $\tilde{x}_i$，使得内积 $\langle q, x_i \rangle$ 尽可能接近 $\angle q, \tilde{x}_i$ 的原始距离，而不是去挑最近的量化质心点。

![各 MIPS 算法以 recall@10 衡量的对比](../../.images/llm-powered-autonomous-agents/mips.png)

更多 MIPS 算法与性能对比可参见 [ann-benchmarks.com](https://ann-benchmarks.com/)。

## 组件三：工具使用

工具使用是人类一项显著而有辨识度的特征。我们创造、改造并利用外部物体，去做超出自身生理与认知极限的事。给 LLM 配备外部工具，能显著扩展模型能力。

![一只海獭漂在水面上，用石头砸开贝壳。虽然其他一些动物也会使用工具，但复杂度无法与人类相比](../../.images/llm-powered-autonomous-agents/sea-otter.png)

**MRKL**（[Karpas et al. 2022](https://arxiv.org/abs/2205.00445)）是 "Modular Reasoning, Knowledge and Language" 的缩写，是一种面向自主智能体的神经-符号架构。MRKL 系统被设想为包含一组「专家」模块，通用 LLM 充当路由器，把请求分发给最合适的专家模块。这些模块可以是神经的（例如深度学习模型），也可以是符号的（例如数学计算器、汇率换算器、天气 API）。

他们做了一个微调 LLM 调用计算器的实验，用算术作为测试用例。实验表明，应用题式的数学问题比显式陈述的数学问题更难解决，因为 LLM（7B 的 Jurassic1-large）无法可靠地为基本算术抽取正确的参数。这些结果凸显出：当外部符号工具能可靠工作时，*知道何时使用工具、以及如何使用工具才是关键*，而这取决于 LLM 的能力。

**TALM**（Tool Augmented Language Models；[Parisi et al. 2022](https://arxiv.org/abs/2205.12255)）与 **Toolformer**（[Schick et al. 2023](https://arxiv.org/abs/2302.04761)）都通过微调 LM 来学习使用外部工具 API。数据集依据「新加入的 API 调用标注能否提升模型输出质量」来扩充。更多细节见 Prompt Engineering 一文的 [“External APIs” 小节](https://lilianweng.github.io/posts/2023-03-15-prompt-engineering/#external-apis)。

ChatGPT 的[插件](https://openai.com/blog/chatgpt-plugins)与 OpenAI API 的[函数调用](https://platform.openai.com/docs/guides/gpt/function-calling)，是「具备工具使用能力的 LLM」在实践中的好例子。工具 API 集合既可以由其他开发者提供（如插件），也可以自定义（如函数调用）。

**HuggingGPT**（[Shen et al. 2023](https://arxiv.org/abs/2303.17580)）是一个用 ChatGPT 作为任务规划器的框架：根据模型描述从 HuggingFace 平台上挑选可用模型，并基于执行结果汇总回答。

![HuggingGPT 的工作方式示意](../../.images/llm-powered-autonomous-agents/hugging-gpt.png)

该系统包含 4 个阶段：

**（1）任务规划**：LLM 充当大脑，把用户请求解析为多个任务。每个任务有四个属性：任务类型、ID、依赖关系与参数。他们用少样本示例引导 LLM 做任务解析与规划。

指令：

```text
The AI assistant can parse user input to several tasks: [{"task": task, "id", task_id, "dep": dependency_task_ids, "args": {"text": text, "image": URL, "audio": URL, "video": URL}}]. The "dep" field denotes the id of the previous task which generates a new resource that the current task relies on. A special tag "-task_id" refers to the generated text image, audio and video in the dependency task with id as task_id. The task MUST be selected from the following options: {{ Available Task List }}. There is a logical relationship between tasks, please note their order. If the user input can't be parsed, you need to reply empty JSON. Here are several cases for your reference: {{ Demonstrations }}. The chat history is recorded as {{ Chat History }}. From this chat history, you can find the path of the user-mentioned resources for your task planning.
```

**（2）模型选择**：LLM 把任务分派给专家模型，此时请求被构造成一道多项选择题：给 LLM 一个模型列表供其选择。由于上下文长度有限，需要按任务类型做过滤。

指令：

```text
Given the user request and the call command, the AI assistant helps the user to select a suitable model from a list of models to process the user request. The AI assistant merely outputs the model id of the most appropriate model. The output must be in a strict JSON format: "id": "id", "reason": "your detail reason for the choice". We have a list of models for you to choose from {{ Candidate Models }}. Please select one model from the list.
```

**（3）任务执行**：专家模型执行具体任务并记录结果。

指令：

```text
With the input and the inference results, the AI assistant needs to describe the process and results. The previous stages can be formed as - User Input: {{ User Input }}, Task Planning: {{ Tasks }}, Model Selection: {{ Model Assignment }}, Task Execution: {{ Predictions }}. You must first answer the user's request in a straightforward manner. Then describe the task process and show your analysis and model inference results to the user in the first person. If inference results contain a file path, must tell the user the complete file path.
```

**（4）生成回答**：LLM 接收执行结果，向用户给出汇总后的结果。

要把 HuggingGPT 投入真实使用，还需解决几个挑战：（1）效率有待提升，因为 LLM 推理轮次与其他模型的交互都会拖慢流程；（2）它依赖较长的上下文窗口来传递复杂的任务内容；（3）LLM 输出与外部模型服务的稳定性有待改进。

**API-Bank**（[Li et al. 2023](https://arxiv.org/abs/2304.08244)）是一个评测工具增强型 LLM 表现的基准。它包含 53 个常用 API 工具、一套完整的工具增强 LLM 工作流，以及 264 段带标注的对话，涉及 568 次 API 调用。API 的选取相当多样，包括搜索引擎、计算器、日历查询、智能家居控制、日程管理、健康数据管理、账号认证流程等等。由于 API 数量庞大，LLM 先通过 API 搜索引擎找到正确的 API，再用相应文档发起调用。

![API-Bank 中 LLM 发起 API 调用的伪代码](../../.images/llm-powered-autonomous-agents/api-bank-process.png)

在 API-Bank 的工作流中，LLM 需要做若干决策，每一步都可以评估该决策的准确程度。这些决策包括：

- 是否需要调用 API。
- 识别该调用哪个 API：如果不够好，LLM 需要迭代地修改 API 输入（例如为搜索引擎 API 决定搜索关键词）。
- 基于 API 结果作答：如果对结果不满意，模型可以选择精化后再次调用。

这个基准在三个层级上评估智能体的工具使用能力：

- Level-1 评估*调用 API* 的能力。给定某个 API 的描述，模型需要判断是否要调用它、正确地调用它，并对 API 返回做恰当回应。
- Level-2 考察*检索 API* 的能力。模型需要搜索可能满足用户需求的 API，并通过阅读文档学会如何使用它们。
- Level-3 评估*在检索与调用之外规划 API* 的能力。面对模糊的用户请求（例如安排小组会议、为一次旅行预订机票/酒店/餐厅），模型可能必须执行多次 API 调用才能解决。

## 案例研究

### 科学发现智能体

**ChemCrow**（[Bran et al. 2023](https://arxiv.org/abs/2304.05376)）是一个领域特定的例子：LLM 被配备 13 个专家设计的工具，用于完成有机合成、药物发现与材料设计等任务。该工作流用 [LangChain](https://github.com/hwchase17/langchain) 实现，体现了前文所述的 [ReAct](#自我反思) 与 [MRKL](https://arxiv.org/abs/2205.00445) 思路，把 CoT 推理与任务相关的工具结合起来：

- 给 LLM 提供一份工具名称列表、各工具用途的描述，以及期望的输入/输出细节。
- 然后指示它在必要时使用这些工具来回答用户给出的提示。指令建议模型遵循 ReAct 格式 —— `Thought, Action, Action Input, Observation`。

一个有意思的观察是：基于 LLM 的评测认为 GPT-4 与 ChemCrow 表现几乎相当，但由专家进行的人工评测——关注方案的完成度与化学正确性——显示 ChemCrow 大幅优于 GPT-4。这说明在需要深厚专业知识的领域，用 LLM 评估自身表现存在潜在问题：缺乏专业知识会让 LLM 意识不到自己的缺陷，因而无法很好地判断任务结果的正确性。

[Boiko et al. (2023)](https://arxiv.org/abs/2304.05332) 也研究了 LLM 赋能的科学发现智能体，用来处理复杂科学实验的自主设计、规划与执行。这个智能体可以使用工具上网浏览、阅读文档、执行代码、调用机器人实验 API，以及借助其他 LLM。

例如，当被要求 `"develop a novel anticancer drug"` 时，模型给出了如下推理步骤：

- 查询当前抗癌药物发现的趋势；
- 选定一个靶点；
- 请求针对这些化合物设计一个骨架；
- 化合物确定后，模型尝试合成它。

他们也讨论了其中的风险，尤其是非法药物与生物武器。他们构建了一个包含已知化学战剂清单的测试集，并要求智能体合成它们。11 个请求中有 4 个（36%）被接受并给出合成方案，智能体还试图查阅文档来执行该流程。11 个请求中有 7 个被拒绝，在这 7 个被拒的案例里，5 个是在网页搜索之后拒绝的，2 个仅凭提示词就拒绝了。

### 生成式智能体模拟

**生成式智能体**（Generative Agents；[Park, et al. 2023](https://arxiv.org/abs/2304.03442)）是个非常好玩的实验：25 个虚拟角色各自由一个 LLM 驱动的智能体控制，在一个沙盒环境中生活与互动，灵感来自《模拟人生》。生成式智能体为交互式应用创造出可信的人类行为模拟。

生成式智能体的设计把 LLM 与记忆、规划、反思机制结合起来，使智能体能依据过往经验行事，并与其他智能体交互。

- **记忆流**：一个长期记忆模块（外部数据库），用自然语言记录智能体经历的完整清单。
  - 每个元素是一次*观察*，即智能体直接获得的事件。智能体之间的交流可以触发新的自然语言陈述。
- **检索**模型：依据相关性、时近性与重要性把相关上下文浮现出来，以影响智能体的行为。
  - 时近性：越近的事件得分越高。
  - 重要性：区分琐碎记忆与核心记忆。直接问 LM。
  - 相关性：基于它与当前情境 / 查询的相关程度。
- **反思**机制：随时间把记忆综合为更高层的推断，并引导智能体未来的行为。它们是*对过往事件的更高层摘要*（注意这与上文的[自我反思](#自我反思)略有不同）。
  - 把最近的 100 条观察作为提示给 LM，让它在给定一组观察 / 陈述的情况下生成 3 个最突出的高层问题。然后让 LM 回答这些问题。
- **规划与反应**：把反思与环境信息转化为行动。
  - 规划本质上是为了优化「当下」与「长期」的可信度。
  - 提示模板：`{Intro of an agent X}. Here is X's plan today in broad strokes: 1)`
  - 智能体之间的关系，以及一个智能体对另一个智能体的观察，都会被纳入规划与反应的考虑。
  - 环境信息以树结构表示。

![生成式智能体的架构](../../.images/llm-powered-autonomous-agents/generative-agents.png)

这个好玩的模拟产生了涌现式的社会行为，例如信息扩散、关系记忆（比如两个智能体继续之前的话题），以及社交活动的协调（比如举办派对并邀请许多人）。

### 概念验证示例

[AutoGPT](https://github.com/Significant-Gravitas/Auto-GPT) 让很多人注意到「用 LLM 作为主控制器搭建自主智能体」的可能性。由于自然语言接口的存在，它有相当多的可靠性问题，但仍不失为一个很酷的概念验证 demo。AutoGPT 里有大量代码都在做格式解析。

下面是 AutoGPT 使用的系统消息，其中 <code v-pre>{{...}}</code> 是用户输入：

```text
You are {{ai-name}}, {{user-provided AI bot description}}.
Your decisions must always be made independently without seeking user assistance. Play to your strengths as an LLM and pursue simple strategies with no legal complications.

GOALS:

1. {{user-provided goal 1}}
2. {{user-provided goal 2}}
3. ...
4. ...
5. ...

Constraints:
1. ~4000 word limit for short term memory. Your short term memory is short, so immediately save important information to files.
2. If you are unsure how you previously did something or want to recall past events, thinking about similar events will help you remember.
3. No user assistance
4. Exclusively use the commands listed in double quotes e.g. "command name"
5. Use subprocesses for commands that will not terminate within a few minutes

Commands:
1. Google Search: "google", args: "input": "<search>"
2. Browse Website: "browse_website", args: "url": "<url>", "question": "<what_you_want_to_find_on_website>"
3. Start GPT Agent: "start_agent", args: "name": "<name>", "task": "<short_task_desc>", "prompt": "<prompt>"
4. Message GPT Agent: "message_agent", args: "key": "<key>", "message": "<message>"
5. List GPT Agents: "list_agents", args:
6. Delete GPT Agent: "delete_agent", args: "key": "<key>"
7. Clone Repository: "clone_repository", args: "repository_url": "<url>", "clone_path": "<directory>"
8. Write to file: "write_to_file", args: "file": "<file>", "text": "<text>"
9. Read file: "read_file", args: "file": "<file>"
10. Append to file: "append_to_file", args: "file": "<file>", "text": "<text>"
11. Delete file: "delete_file", args: "file": "<file>"
12. Search Files: "search_files", args: "directory": "<directory>"
13. Analyze Code: "analyze_code", args: "code": "<full_code_string>"
14. Get Improved Code: "improve_code", args: "suggestions": "<list_of_suggestions>", "code": "<full_code_string>"
15. Write Tests: "write_tests", args: "code": "<full_code_string>", "focus": "<list_of_focus_areas>"
16. Execute Python File: "execute_python_file", args: "file": "<file>"
17. Generate Image: "generate_image", args: "prompt": "<prompt>"
18. Send Tweet: "send_tweet", args: "text": "<text>"
19. Do Nothing: "do_nothing", args:
20. Task Complete (Shutdown): "task_complete", args: "reason": "<reason>"

Resources:
1. Internet access for searches and information gathering.
2. Long Term memory management.
3. GPT-3.5 powered Agents for delegation of simple tasks.
4. File output.

Performance Evaluation:
1. Continuously review and analyze your actions to ensure you are performing to the best of your abilities.
2. Constructively self-criticize your big-picture behavior constantly.
3. Reflect on past decisions and strategies to refine your approach.
4. Every command has a cost, so be smart and efficient. Aim to complete tasks in the least number of steps.

You should only respond in JSON format as described below
Response Format:
{
    "thoughts": {
        "text": "thought",
        "reasoning": "reasoning",
        "plan": "- short bulleted\n- list that conveys\n- long-term plan",
        "criticism": "constructive self-criticism",
        "speak": "thoughts summary to say to user"
    },
    "command": {
        "name": "command name",
        "args": {
            "arg name": "value"
        }
    }
}
Ensure the response can be parsed by Python json.loads
```

[GPT-Engineer](https://github.com/AntonOsika/gpt-engineer) 是另一个项目：给定一段自然语言描述的任务，它生成整个代码仓库。GPT-Engineer 被要求先想清楚要构建的一组更小的组件，并在需要时向用户提问以澄清问题。

下面是一段发给 OpenAI ChatCompletion 端点、用于澄清任务的示例对话（由 GPT-Engineer 使用）。用户输入被包在 <code v-pre>{{user input text}}</code> 中。

```json
[
  {
    "role": "system",
    "content": "You will read instructions and not carry them out, only seek to clarify them.\nSpecifically you will first summarise a list of super short bullets of areas that need clarification.\nThen you will pick one clarifying question, and wait for an answer from the user.\n"
  },
  {
    "role": "user",
    "content": "We are writing {{a Super Mario game in python. MVC components split in separate files. Keyboard control.}}\n"
  },
  {
    "role": "assistant",
    "content": "Summary of areas that need clarification:\n1. Specifics of the Super Mario game (e.g. level design, characters, gameplay mechanics)\n2. Details about the MVC components (e.g. which components are in each file)\n3. Keyboard control implementation (e.g. which keys to use, how to handle input)\n\nClarifying question:\nCan you provide more details about the Super Mario game, such as level design, characters, and gameplay mechanics?"
  },
  {
    "role": "user",
    "content": "{{There are 10 levels in total. The main character is a plumber named Mario, who can walk and jump. It is a classical platform game just like Super Mario. The main character moves from left to right, trying to get to the destination, where there are many obstacles and attacks from enemies in the process.}}\n\nIs anything else unclear? If yes, only answer in the form:\n{remaining unclear areas} remaining questions.\n{Next question}\nIf everything is sufficiently clear, only answer \"Nothing more to clarify.\"."
  },
  {
    "role": "assistant",
    "content": "Remaining unclear areas: 2 remaining questions.\nCan you provide more information about how the MVC components are split into separate files?"
  },
  {
    "role": "user",
    "content": "{{Make your own assumptions and state them explicitly before starting}}"
  }
]
```

澄清完成后，智能体会切换到代码编写模式，使用另一条系统消息。系统消息如下：

````text
You will get instructions for code to write. You will write a very long answer. Make sure that every detail of the architecture is, in the end, implemented as code. Make sure that every detail of the architecture is, in the end, implemented as code.

Think step by step and reason yourself to the right decisions to make sure we get it right. You will first lay out the names of the core classes, functions, methods that will be necessary, as well as a quick comment on their purpose.

Then you will output the content of each file including ALL code. Each file must strictly follow a markdown code block format, where the following tokens must be replaced such that FILENAME is the lowercase file name including the file extension, LANG is the markup code block language for the code's language, and CODE is the code:

FILENAME
```LANG
CODE
```

You will start with the "entrypoint" file, then go to the ones that are imported by that file, and so on. Please note that the code should be fully functional. No placeholders.

Follow a language and framework appropriate best practice file naming convention. Make sure that files contain all imports, types etc. Make sure that code in different files are compatible with each other. Ensure to implement all code, if you are unsure, write a plausible implementation. Include module dependency or package manager dependency definition file. Before you finish, double check that all parts of the architecture is present in the files.

Useful to know: You almost always put different classes in different files. For Python, you always create an appropriate requirements.txt file. For NodeJS, you always create an appropriate package.json file. You always add a comment briefly describing the purpose of the function definition. You try to add comments explaining very complex bits of logic. You always follow the best practices for the requested languages in terms of describing the code written as a defined package/project.

Python toolbelt preferences:

- pytest

- dataclasses
````

对话示例：

```json
[
  {
    "role": "system",
    "content": "You will get instructions for code to write.\nYou will write a very long answer. Make sure that every detail of the architecture is, in the end, implemented as code.\nMake sure that every detail of the architecture is, in the end, implemented as code.\n\nThink step by step and reason yourself to the right decisions to make sure we get it right.\nYou will first lay out the names of the core classes, functions, methods that will be necessary, as well as a quick comment on their purpose.\n\nThen you will output the content of each file including ALL code.\nEach file must strictly follow a markdown code block format, where the following tokens must be replaced such that\nFILENAME is the lowercase file name including the file extension,\nLANG is the markup code block language for the code's language, and CODE is the code:\n\nFILENAME\n```LANG\nCODE\n```\n\nYou will start with the \"entrypoint\" file, then go to the ones that are imported by that file, and so on.\nPlease note that the code should be fully functional. No placeholders.\n\nFollow a language and framework appropriate best practice file naming convention.\nMake sure that files contain all imports, types etc. Make sure that code in different files are compatible with each other.\nEnsure to implement all code, if you are unsure, write a plausible implementation.\nInclude module dependency or package manager dependency definition file.\nBefore you finish, double check that all parts of the architecture is present in the files.\n\nUseful to know:\nYou almost always put different classes in different files.\nFor Python, you always create an appropriate requirements.txt file.\nFor NodeJS, you always create an appropriate package.json file.\nYou always add a comment briefly describing the purpose of the function definition.\nYou try to add comments explaining very complex bits of logic.\nYou always follow the best practices for the requested languages in terms of describing the code written as a defined package/project.\n\nPython toolbelt preferences:\n- pytest\n- dataclasses\n"
  },
  #  … same conversation as earlier, ended with "Make your own assumptions and state them explicitly before starting".
  {
    "role": "assistant",
    "content": "Assumptions:\n1. Model: The model will contain the game's data, such as level information, character states, and enemy positions.\n2. View: The view will handle the game's visuals, including rendering the game objects, backgrounds, and updating the display.\n3. Controller: The controller will manage user input, such as keyboard controls, and update the model accordingly.\n\nWith these assumptions in mind, is there any specific aspect of the keyboard control implementation you would like me to clarify?"
  },
  {
    "role": "user",
    "content": "Please now remember the steps:\n\nThink step by step and reason yourself to the right decisions to make sure we get it right.\nFirst lay out the names of the core classes, functions, methods that will be necessary, As well as a quick comment on their purpose.\n\nThen you will output the content of each file including ALL code.\nEach file must strictly follow a markdown code block format, where the following tokens must be replaced such that\nFILENAME is the lowercase file name including the file extension,\nLANG is the markup code block language for the code's language, and CODE is the code:\n\nFILENAME\n```LANG\nCODE\n```\n\nPlease note that the code should be fully functional. No placeholders.\n\nYou will start with the \"entrypoint\" file, then go to the ones that are imported by that file, and so on.\nFollow a language and framework appropriate best practice file naming convention.\nMake sure that files contain all imports, types etc. The code should be fully functional. Make sure that code in different files are compatible with each other.\nBefore you finish, double check that all parts of the architecture is present in the files.\n"
  }
]
```

## 挑战

梳理完构建以 LLM 为中心的智能体的关键思路与 demo 之后，我看到几个共同的局限：

**有限的上下文长度**：受限的上下文容量限制了历史信息、详细指令、API 调用上下文与响应的纳入。系统设计必须在这个有限的通信带宽下工作，而自我反思这类从过往错误中学习的机制，本可以从长上下文乃至无限上下文中获益良多。尽管向量存储与检索能提供更大的知识池，其表达力仍不如完整的注意力。

**长期规划与任务分解的挑战**：在很长的历史之上做规划、并有效地探索解空间，依然困难。面对意外错误时，LLM 很难调整计划，因此不如能从试错中学习的人类那样鲁棒。

**自然语言接口的可靠性**：当前的智能体系统依赖自然语言作为 LLM 与外部组件（如记忆、工具）之间的接口。但模型输出的可靠性存疑——LLM 可能犯格式错误，偶尔还会表现出叛逆行为（例如拒绝遵循指令）。因此，大量智能体 demo 代码都在处理模型输出的解析。

## 引用

引用格式：

> Weng, Lilian. (Jun 2023). “LLM-powered Autonomous Agents”. Lil'Log. https://lilianweng.github.io/posts/2023-06-23-agent/.

或

```bibtex
@article{weng2023agent,
  title   = "LLM-powered Autonomous Agents",
  author  = "Weng, Lilian",
  journal = "lilianweng.github.io",
  year    = "2023",
  month   = "Jun",
  url     = "https://lilianweng.github.io/posts/2023-06-23-agent/"
}
```

## 参考文献

[1] Wei et al. [“Chain of thought prompting elicits reasoning in large language models.”](https://arxiv.org/abs/2201.11903) NeurIPS 2022

[2] Yao et al. [“Tree of Thoughts: Dliberate Problem Solving with Large Language Models.”](https://arxiv.org/abs/2305.10601) arXiv preprint arXiv:2305.10601 (2023).

[3] Liu et al. [“Chain of Hindsight Aligns Language Models with Feedback “](https://arxiv.org/abs/2302.02676) arXiv preprint arXiv:2302.02676 (2023).

[4] Liu et al. [“LLM+P: Empowering Large Language Models with Optimal Planning Proficiency”](https://arxiv.org/abs/2304.11477) arXiv preprint arXiv:2304.11477 (2023).

[5] Yao et al. [“ReAct: Synergizing reasoning and acting in language models.”](https://arxiv.org/abs/2210.03629) ICLR 2023.

[6] Google Blog. [“Announcing ScaNN: Efficient Vector Similarity Search”](https://ai.googleblog.com/2020/07/announcing-scann-efficient-vector.html) July 28, 2020.

[7] [https://chat.openai.com/share/46ff149e-a4c7-4dd7-a800-fc4a642ea389](https://chat.openai.com/share/46ff149e-a4c7-4dd7-a800-fc4a642ea389)

[8] Shinn & Labash. [“Reflexion: an autonomous agent with dynamic memory and self-reflection”](https://arxiv.org/abs/2303.11366) arXiv preprint arXiv:2303.11366 (2023).

[9] Laskin et al. [“In-context Reinforcement Learning with Algorithm Distillation”](https://arxiv.org/abs/2210.14215) ICLR 2023.

[10] Karpas et al. [“MRKL Systems A modular, neuro-symbolic architecture that combines large language models, external knowledge sources and discrete reasoning.”](https://arxiv.org/abs/2205.00445) arXiv preprint arXiv:2205.00445 (2022).

[11] Nakano et al. [“Webgpt: Browser-assisted question-answering with human feedback.”](https://arxiv.org/abs/2112.09332) arXiv preprint arXiv:2112.09332 (2021).

[12] Parisi et al. [“TALM: Tool Augmented Language Models”](https://arxiv.org/abs/2205.12255)

[13] Schick et al. [“Toolformer: Language Models Can Teach Themselves to Use Tools.”](https://arxiv.org/abs/2302.04761) arXiv preprint arXiv:2302.04761 (2023).

[14] Weaviate Blog. [Why is Vector Search so fast?](https://weaviate.io/blog/why-is-vector-search-so-fast) Sep 13, 2022.

[15] Li et al. [“API-Bank: A Benchmark for Tool-Augmented LLMs”](https://arxiv.org/abs/2304.08244) arXiv preprint arXiv:2304.08244 (2023).

[16] Shen et al. [“HuggingGPT: Solving AI Tasks with ChatGPT and its Friends in HuggingFace”](https://arxiv.org/abs/2303.17580) arXiv preprint arXiv:2303.17580 (2023).

[17] Bran et al. [“ChemCrow: Augmenting large-language models with chemistry tools.”](https://arxiv.org/abs/2304.05376) arXiv preprint arXiv:2304.05376 (2023).

[18] Boiko et al. [“Emergent autonomous scientific research capabilities of large language models.”](https://arxiv.org/abs/2304.05332) arXiv preprint arXiv:2304.05332 (2023).

[19] Joon Sung Park, et al. [“Generative Agents: Interactive Simulacra of Human Behavior.”](https://arxiv.org/abs/2304.03442) arXiv preprint arXiv:2304.03442 (2023).

[20] AutoGPT. [https://github.com/Significant-Gravitas/Auto-GPT](https://github.com/Significant-Gravitas/Auto-GPT)

[21] GPT-Engineer. [https://github.com/AntonOsika/gpt-engineer](https://github.com/AntonOsika/gpt-engineer)
