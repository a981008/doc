# 长周期智能体的上下文编辑与记忆

> 原文：[Context Editing & Memory for Long-Running Agents](https://platform.claude.com/cookbook/tool-use-memory-cookbook)（Claude Cookbook，作者 Alex Notov，2025 年 5 月 22 日）
>
> 延伸阅读：[面向 AI 智能体的有效上下文工程](./effective-context-engineering-for-ai-agents.md) · [扩展 Managed Agents：把"大脑"与"双手"解耦](../infra/scaling-managed-agents.md) · [MemGPT：将 LLMs 当做操作系统](../../research/memory/MemGPT-Towards_LLMs_as_Operating_Systems.md)

![Memory & context management with Claude](../../.images/memory-and-context-editing-cookbook/cover.png)

跨多个会话运行、或者要处理长周期任务的 AI 智能体，面临两个关键挑战：它们在会话之间会丢失已经学到的模式，而上下文窗口在长时间交互中又会被填满。

本 cookbook 演示如何用 Claude 的**记忆工具**（memory tool）与**上下文编辑**（context editing）能力来应对这两个挑战。

> 译注：本文是 Claude Cookbook 中的一份可运行 notebook。为便于直接复制运行，代码块中的注释与字符串保留英文原样；所有讲解文字均已翻译。原文目录列有 7 节，但正文实际缺少第 6 节「Real-World Applications」的小节标题（内容散落在演示说明与结语中），译文保留原文的编号跳跃以对应原貌。

## 目录

1. [引言：为什么记忆重要](#introduction)
2. [应用场景](#use-cases)
3. [快速开始示例](#quick-start)
4. [工作原理](#how-it-works)
5. [代码审查助手演示](#demo)
6. [真实场景应用](#real-world)
7. [最佳实践](#best-practices)

## 前置要求

**知识要求：**

- Python 基础（函数、类、async/await 基本用法）
- 对 REST API 与 JSON 的基本理解

**工具要求：**

- Python 3.10 或更高版本
- Anthropic API key（[在此获取](https://console.anthropic.com/)）

**建议具备：**

- 熟悉并发编程概念（线程、异步）
- 对 LLM 上下文窗口有基本了解

## 环境准备

### VSCode 用户

```bash
# 1. Create virtual environment
python -m venv .venv

# 2. Activate it
source .venv/bin/activate  # macOS/Linux
# or: .venv\Scripts\activate  # Windows

# 3. Install dependencies
pip install -r requirements.txt

# 4. In VSCode: Select .venv as kernel (top right)
```

### API Key

```bash
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

API key 获取地址：https://console.anthropic.com/

## 1. 引言：为什么记忆重要 {#introduction}

本 cookbook 演示 [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) 一文中描述的那些上下文工程模式的具体实现。那篇文章讨论了为什么上下文是有限资源、注意力预算如何运作，以及构建高效智能体的各种策略——你在这里会看到这些技术真正跑起来。

### 问题

大语言模型的上下文窗口是有限的（当前所有 Claude 模型都是 100 万 token）。这个数字看起来很大，但仍有几个挑战浮现：

- **上下文上限**：长对话或复杂任务可能超出可用上下文
- **计算成本**：处理大上下文很昂贵——注意力机制是平方级增长
- **重复模式**：跨会话的相似任务每次都要重新解释一遍上下文
- **信息丢失**：上下文填满后，早先的重要信息会被挤掉

### 解决方案

当前 Claude 模型支持强大的上下文管理能力：

1. **记忆工具**（`memory_20250818`）：实现跨会话学习
   - Claude 可以把学到的东西写下来，供以后参考
   - 基于文件系统，位于 `/memories` 目录下
   - 客户端实现，存储完全由你掌控

2. **上下文编辑**：用两种策略自动管理上下文
   - **工具结果清理**（`clear_tool_uses_20250919`）：上下文变大时清理旧的工具结果
   - **思考块管理**（`clear_thinking_20251015`）：管理扩展思考块（需开启 thinking）
   - 触发条件与保留策略均可配置

**支持的模型**：Claude Opus 5.5（`claude-opus-5-5`）、Claude Sonnet 5.5（`claude-sonnet-5-5`）和 Claude Haiku 5.5（`claude-haiku-5-5`）

### 收益

构建能**随着时间推移在你的特定任务上越做越好**的 AI 智能体：

- **会话 1**：Claude 解决一个问题，把模式记下来
- **会话 2**：Claude 立刻套用学到的模式（更快！）
- **长会话**：上下文编辑让对话保持在可控范围内

可以把它理解为给 Claude 一本笔记本，让它记笔记、随时回查——就像人类做的那样。

### 你将学到什么

读完本 cookbook，你将能够：

- **实现**记忆工具，达成跨会话学习
- **配置**上下文编辑，管理长周期会话
- **应用**记忆安全与组织方面的最佳实践

## 2. 应用场景 {#use-cases}

记忆与上下文管理能开启一些强有力的新工作流：

### 🔍 代码审查助手

- 从过去的审查中学习调试模式
- 在未来的会话中瞬间识别相似缺陷
- 积累团队特定的代码质量知识
- **可直接上生产**：与 [claude-code-action](https://github.com/anthropics/claude-code-action) 集成，用于 GitHub PR 审查

### 📚 研究助手

- 跨多个会话累积某个主题的知识
- 在不同研究线索之间建立联系
- 维护参考文献与来源追踪

### 💬 客服机器人

- 学习用户偏好与沟通风格
- 记住常见问题及其解决方案
- 从交互中构建产品知识库

### 📊 数据分析助手

- 记住数据集的模式与异常
- 保存那些效果良好的分析手法
- 随着时间积累领域特定的洞察

**支持的模型**：Claude Opus 5.5（`claude-opus-5-5`）、Claude Sonnet 5.5（`claude-sonnet-5-5`）和 Claude Haiku 5.5（`claude-haiku-5-5`）

**本 cookbook 聚焦于代码审查助手**，因为它能同时清晰地演示记忆（学习模式）与上下文编辑（处理长审查会话）两方面。

## 3. 快速开始示例 {#quick-start}

我们用几个简单例子，看看记忆与上下文管理实际跑起来是什么样。

### 环境配置

先安装依赖并配置环境：

```python
%%capture
# Install required packages
# Option 1: From requirements.txt
# %pip install -q -r requirements.txt

# Option 2: Direct install
%pip install -q anthropic python-dotenv ipykernel
```

**⚠️ 重要**：在本目录下创建 `.env` 文件：

```bash
# Copy .env.example to .env and add your API key
cp .env.example .env
```

然后编辑 `.env`，填入你从 https://console.anthropic.com/ 获取的 Anthropic API key。

```python
import os
from typing import cast

from anthropic import Anthropic
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Model configuration - use alias for automatic updates
MODEL = "claude-sonnet-5-5"  # Can override via ANTHROPIC_MODEL env var
if os.getenv("ANTHROPIC_MODEL"):
    MODEL = os.getenv("ANTHROPIC_MODEL")

API_KEY = os.getenv("ANTHROPIC_API_KEY")
if not API_KEY:
    raise ValueError("ANTHROPIC_API_KEY not found. Copy .env.example to .env and add your API key.")

if not MODEL:
    raise ValueError("ANTHROPIC_MODEL not found. Copy .env.example to .env and set the model.")

MODEL = cast(str, MODEL)

client = Anthropic(api_key=API_KEY)

print("✓ API key loaded")
print(f"✓ Using model: {MODEL}")
```

### 示例 1：记忆的基本用法

我们来看 Claude 如何用记忆把信息存下来，供以后参考。

**辅助函数**

这些示例使用了 `demo_helpers.py` 中的辅助函数：

- **`run_conversation_loop()`**：负责 API 对话循环
  - 在启用记忆工具的情况下调用 Claude 的 API
  - 执行工具调用（记忆操作）
  - 持续到 Claude 不再使用工具为止
  - 返回最终响应

- **`run_conversation_turn()`**：单轮调用（示例 3 用到）
  - 与上面相同，但只发起一次 API 调用就返回
  - 当你需要细粒度控制时很有用

- **`print_context_management_info()`**：显示上下文清理的统计信息
  - 显示节省了多少 token、清理了多少次工具调用
  - 帮助观察上下文编辑在何时被触发

**⚠️ 关于清空记忆的说明**

下面这个 cell 会清空所有记忆文件，为本次演示提供一个干净的起点。这样反复运行 notebook 也能得到一致的结果。

**在生产应用中**，你需要仔细考虑是否要清空全部记忆，因为这会永久删除已经学到的模式。可以考虑选择性删除，或者按项目把记忆组织到不同目录中。

```python
# Import helper functions
from memory_demo.demo_helpers import (
    print_context_management_info,
    run_conversation_loop,
    run_conversation_turn,
)
from memory_tool import MemoryToolHandler

# Initialize
client = Anthropic()
memory = MemoryToolHandler(base_path="./demo_memory")

# Clear any existing memories to start fresh
print("🧹 Clearing previous memories...")
memory.clear_all_memory()
print("✓ Memory cleared\n")

# Load example code with a race condition bug
with open("memory_demo/sample_code/web_scraper_v1.py") as f:
    code_to_review = f.read()

messages = [
    {
        "role": "user",
        "content": f"I'm reviewing a multi-threaded web scraper that sometimes returns fewer results than expected. The count is inconsistent across runs. Can you find the issue?\n\n```python\n{code_to_review}\n```",
    }
]

print("=" * 60)
print("📝 SESSION 1: Learning from a bug")
print("=" * 60)

# Run conversation loop
response = run_conversation_loop(
    client=client,
    model=MODEL,
    messages=messages,
    memory_handler=memory,
    system="You are a code reviewer.",
    max_tokens=2048,
    max_turns=5,
    verbose=True,
)

print("\n" + "=" * 60)
print("✅ Session 1 complete!")
print("=" * 60)
```

**发生了什么？**

1. Claude 先检查了自己的记忆（首次运行时为空）
2. 定位到缺陷：**竞态条件**——多个线程在没有同步的情况下修改共享状态（`self.results` 与 `self.failed_urls`）
3. 把这个并发模式存入记忆，供以后参考

接下来看看神奇之处——Claude 在一个**全新的对话**里套用这个学到的模式：

### 示例 2：跨会话学习

开启一个完全新的对话——记忆依然存在！

```python
# NEW conversation (empty messages)
# Load API client code with similar concurrency issue
with open("memory_demo/sample_code/api_client_v1.py") as f:
    code_to_review = f.read()

messages = [
    {"role": "user", "content": f"Review this API client code:\n\n```python\n{code_to_review}\n```"}
]

print("=" * 60)
print("🚀 SESSION 2: Applying learned pattern")
print("=" * 60)

# Run conversation loop
response = run_conversation_loop(
    client=client,
    model=MODEL,
    messages=messages,
    memory_handler=memory,
    system="You are a code reviewer.",
    max_tokens=2048,
    max_turns=5,
    verbose=True,
)

print("\n" + "=" * 60)
print("✅ Session 2 complete!")
print("=" * 60)
```

**注意其中的差别：**

- Claude **立刻检查了记忆**，找到了线程安全／并发相关的模式
- 在异步代码中**瞬间**识别出同类问题，无需重新学习
- 响应**更快**，因为它直接套用了关于共享可变状态的已有知识

这就是**跨会话学习**在起作用。

### 示例 3：清理上下文的同时保留记忆

当一次**长审查会话**里有很多代码文件时，会发生什么？

- 上下文被前面那些审查的工具结果填满
- 但记忆（已学到的模式）必须保留下来！

我们来触发**上下文编辑**，看 Claude 如何自动处理这件事。

**关于配置的说明**：这里用 `clear_at_least: 50` token，是因为记忆工具操作的返回结果都很小（每次约 50–150 token）。在生产环境中，如果工具结果更大（比如网页搜索或代码执行），你会用 3000–5000 这样的更高数值。

```python
# Configure context management with BOTH clearing strategies
# Low thresholds for demo - in production use 30-40k tokens
CONTEXT_MANAGEMENT = {
    "edits": [
        # Thinking management MUST come first when combining strategies
        {
            "type": "clear_thinking_20251015",
            "keep": {"type": "thinking_turns", "value": 1},  # Keep only last turn's thinking
        },
        {
            "type": "clear_tool_uses_20250919",
            "trigger": {"type": "input_tokens", "value": 5000},  # Low threshold for demo
            "keep": {"type": "tool_uses", "value": 2},  # Keep last 2 tool uses
            "clear_at_least": {"type": "input_tokens", "value": 2000},
        },
    ]
}

# Adaptive thinking config (required for clear_thinking strategy).
# Thinking text is omitted from responses by default; add "display": "summarized" to see it.
THINKING = {"type": "adaptive"}

# Continue from previous session - memory persists!
print("=" * 60)
print("📚 SESSION 3: Long review session with context clearing")
print("=" * 60)
print()

# Clean up messages - remove any empty content from previous session
# This ensures we have a valid message state to continue from
cleaned_messages = []
for msg in messages:
    if isinstance(msg.get("content"), list):
        # Filter out empty content blocks
        content = [c for c in msg["content"] if c]
        if content:
            cleaned_messages.append({"role": msg["role"], "content": content})
    elif msg.get("content"):
        cleaned_messages.append(msg)

messages = cleaned_messages

# Review 1: Data processor (larger file)
with open("memory_demo/sample_code/data_processor_v1.py") as f:
    data_processor_code = f.read()

messages.append(
    {
        "role": "user",
        "content": f"Review this data processor:\n\n```python\n{data_processor_code}\n```",
    }
)

print("📝 Review 1: Data processor")
response = run_conversation_turn(
    client=client,
    model=MODEL,
    messages=messages,
    memory_handler=memory,
    system="You are a code reviewer.",
    context_management=CONTEXT_MANAGEMENT,
    thinking=THINKING,
    max_tokens=4096,
    verbose=True,
)

# Add response to messages
messages.append({"role": "assistant", "content": response[1]})
if response[2]:
    messages.append({"role": "user", "content": response[2]})

print(f"  📊 Input tokens: {response[0].usage.input_tokens:,}")
context_cleared, saved = print_context_management_info(response[0])
print()

# Review 2: SQL code
with open("memory_demo/sample_code/sql_query_builder.py") as f:
    sql_code = f.read()

messages.append(
    {"role": "user", "content": f"Review this SQL query builder:\n\n```python\n{sql_code}\n```"}
)

print("📝 Review 2: SQL query builder")
response = run_conversation_turn(
    client=client,
    model=MODEL,
    messages=messages,
    memory_handler=memory,
    system="You are a code reviewer.",
    context_management=CONTEXT_MANAGEMENT,
    thinking=THINKING,
    max_tokens=4096,
    verbose=True,
)

messages.append({"role": "assistant", "content": response[1]})
if response[2]:
    messages.append({"role": "user", "content": response[2]})

print(f"  📊 Input tokens: {response[0].usage.input_tokens:,}")
context_cleared, saved = print_context_management_info(response[0])
print()

# Review 3: Add one more review to ensure we trigger clearing
with open("memory_demo/sample_code/web_scraper_v1.py") as f:
    scraper_code = f.read()

messages.append(
    {"role": "user", "content": f"Quick check - any issues here?\n\n```python\n{scraper_code}\n```"}
)

print("📝 Review 3: Web scraper (should trigger clearing)")
response = run_conversation_turn(
    client=client,
    model=MODEL,
    messages=messages,
    memory_handler=memory,
    system="You are a code reviewer.",
    context_management=CONTEXT_MANAGEMENT,
    thinking=THINKING,
    max_tokens=4096,
    verbose=True,
)

messages.append({"role": "assistant", "content": response[1]})
if response[2]:
    messages.append({"role": "user", "content": response[2]})

print(f"  📊 Input tokens: {response[0].usage.input_tokens:,}")
context_cleared, saved = print_context_management_info(response[0])

print()
print("=" * 60)
print("✅ Session 3 complete!")
print("=" * 60)
```

**刚才发生了什么？**

在开启扩展思考的情况下连续做多次审查，上下文不断增长，于是上下文编辑被应用了：

1. **思考块被清理**——先移除之前轮次的旧思考
2. **工具结果被清理**——超过阈值后移除旧的记忆工具结果
3. **记忆文件完好无损**——Claude 仍然可以查询已学到的模式
4. **token 用量受控**——从思考块和工具结果两方面都省下了 token

这展示了核心收益：

- **短期记忆**（对话上下文 + 思考）→ 被清理以腾出空间
- **长期记忆**（已存储的模式）→ 跨会话持续存在

我们来验证一下记忆在清理之后是否真的还在：

```python
# Verify memory persists after context clearing
import os

print("📂 Memory files in demo_memory/:")
print()

for root, _dirs, files in os.walk("./demo_memory"):
    # Calculate relative path for display
    level = root.replace("./demo_memory", "").count(os.sep)
    indent = "  " * level
    folder_name = os.path.basename(root) or "demo_memory"
    print(f"{indent}{folder_name}/")

    sub_indent = "  " * (level + 1)
    for file in files:
        file_path = os.path.join(root, file)
        size = os.path.getsize(file_path)
        print(f"{sub_indent}├── {file} ({size} bytes)")

print()
print("✅ All learned patterns preserved despite context clearing!")
```

## 4. 工作原理 {#how-it-works}

### 记忆工具的架构

记忆工具是**客户端侧**的——存储由你控制。Claude 发出工具调用，由你的应用来执行。

#### 记忆工具的命令

| 命令 | 说明 | 示例 |
|---------|-------------|---------|
| `view` | 查看目录或文件内容 | `{"command": "view", "path": "/memories"}` |
| `create` | 创建或覆盖文件 | `{"command": "create", "path": "/memories/notes.md", "file_text": "..."}` |
| `str_replace` | 替换文件中的文本 | `{"command": "str_replace", "path": "...", "old_str": "...", "new_str": "..."}` |
| `insert` | 在指定行号插入文本 | `{"command": "insert", "path": "...", "insert_line": 2, "insert_text": "..."}` |
| `delete` | 删除文件或目录 | `{"command": "delete", "path": "/memories/old.txt"}` |
| `rename` | 重命名或移动文件 | `{"command": "rename", "old_path": "...", "new_path": "..."}` |

完整实现（含路径校验与安全措施）见 `memory_tool.py`。

### 思考块管理（`clear_thinking_20251015`）

使用扩展思考时，思考块会不断累积并消耗 token。`clear_thinking` 策略会自动管理它们。

**重要**：该策略要求你的 API 调用中开启 `thinking`。

**API 调用范式**（已开启扩展思考）：

```python
response = client.beta.messages.create(
    betas=["context-management-2025-06-27"],  # Required beta flag
    model="claude-sonnet-5-5",
    messages=messages,
    tools=[{"type": "memory_20250818", "name": "memory"}],
    thinking={"type": "adaptive"},  # Enable thinking
    context_management={  # Context editing config
        "edits": [
            {
                "type": "clear_thinking_20251015",
                "keep": {"type": "thinking_turns", "value": 1}  # Keep last turn only
            },
            {
                "type": "clear_tool_uses_20250919",
                "trigger": {"type": "input_tokens", "value": 35000},
                "keep": {"type": "tool_uses", "value": 5}
            }
        ]
    },
    max_tokens=2048
)
```

**要点：**

- 组合多种策略时，`clear_thinking` 必须放在**最前面**
- 需要开启 thinking（在当前模型上用 `thinking={"type": "adaptive"}`；token 预算参数已不再使用）
- 用 `"keep": "all"` 可保留全部思考块，以获得最大缓存命中率
- 对思考块而言触发条件是可选配置（清理依据 `keep` 的值进行）

### 理解演示代码

`code_review_demo.py` 中的关键实现细节：

```python
class CodeReviewAssistant:
    def __init__(self, memory_storage_path="./memory_storage"):
        self.client = Anthropic()
        self.memory_handler = MemoryToolHandler(base_path=memory_storage_path)
        self.messages = []
    
    def review_code(self, code, filename, description=""):
        # 1. Add user message
        self.messages.append({...})
        
        # 2. Conversation loop with tool execution
        while True:
            response = self.client.beta.messages.create(
                model=MODEL,
                system=self._create_system_prompt(),
                messages=self.messages,
                tools=[{"type": "memory_20250818", "name": "memory"}],
                betas=["context-management-2025-06-27"],
                context_management=CONTEXT_MANAGEMENT
            )
            
            # 3. Execute tool uses
            tool_results = []
            for content in response.content:
                if content.type == "tool_use":
                    result = self._execute_tool_use(content)
                    tool_results.append({...})
            
            # 4. Continue if there are tool uses, otherwise done
            if tool_results:
                self.messages.append({"role": "user", "content": tool_results})
            else:
                break
```

**核心模式**：只要还有工具调用，就继续调用 API，把工具执行完、再把结果喂回去。

### Claude 究竟学到了什么

这才是记忆强大的地方——**语义层面的模式识别**，而不只是语法：

**会话 1：基于线程的网页爬虫**

```python
# Bug: Race condition
class WebScraper:
    def __init__(self):
        self.results = []  # Shared state!
    
    def scrape_urls(self, urls):
        with ThreadPoolExecutor() as executor:
            for future in as_completed(futures):
                self.results.append(future.result())  # RACE!
```

**Claude 存入记忆的内容**（示例文件：`/memories/concurrency_patterns/thread_safety.md`）：

遇到这种模式时，Claude 会把下面这些洞察写进记忆文件：

- **症状**：并发操作的结果不一致
- **成因**：多个线程修改了共享的可变状态（list／dict）
- **解法**：使用锁、线程安全的数据结构，或者改为返回结果而非原地累积
- **危险信号**：线程回调里使用实例变量、加了锁却没用上、计数器自增

---

**会话 2：异步 API 客户端**（全新的对话！）

Claude 先检查记忆，找到线程安全模式，然后：

1. **识别**出异步代码中的同类模式（协程之间同样会交错执行）
2. **立即套用**解决方案（无需重新学习）
3. **结合**已存储的知识进行解释

```python
# Claude spots this immediately:
async def fetch_all(self, endpoints):
    for coro in asyncio.as_completed(tasks):
        self.responses.append(await coro)  # Same pattern!
```

---

**为什么这很重要：**

- ❌ **语法检查器**完全发现不了竞态条件
- ✅ **Claude 学到的是**架构层面的模式，并能跨上下文套用
- ✅ **跨语言**：这个模式同样适用于 Go、Java、Rust 的并发代码
- ✅ **越用越强**：每一次审查都在扩充知识库

### 示例代码文件

演示用到这些样例文件（都带有并发／线程安全缺陷）：

- `memory_demo/sample_code/web_scraper_v1.py` —— 竞态条件：多线程修改共享状态
- `memory_demo/sample_code/api_client_v1.py` —— 异步场景下的同类并发缺陷
- `memory_demo/sample_code/data_processor_v1.py` —— 多个并发问题，用于长会话演示

我们来看其中一个：

**`memory_demo/sample_code/web_scraper_v1.py`**

```python
"""
Concurrent web scraper with a race condition bug.
Multiple threads modify shared state without synchronization.
"""

import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import List, Dict

import requests


class WebScraper:
    """Web scraper that fetches multiple URLs concurrently."""

    def __init__(self, max_workers: int = 10):
        self.max_workers = max_workers
        self.results = []  # BUG: Shared mutable state accessed by multiple threads!
        self.failed_urls = []  # BUG: Another race condition!

    def fetch_url(self, url: str) -> Dict[str, any]:
        """Fetch a single URL and return the result."""
        try:
            response = requests.get(url, timeout=5)
            response.raise_for_status()
            return {
                "url": url,
                "status": response.status_code,
                "content_length": len(response.content),
            }
        except requests.exceptions.RequestException as e:
            return {"url": url, "error": str(e)}

    def scrape_urls(self, urls: List[str]) -> List[Dict[str, any]]:
        """
        Scrape multiple URLs concurrently.

        BUG: self.results is accessed from multiple threads without locking!
        This causes race conditions where results can be lost or corrupted.
        """
        with ThreadPoolExecutor(max_workers=self.max_workers) as executor:
            futures = [executor.submit(self.fetch_url, url) for url in urls]

            for future in as_completed(futures):
                result = future.result()

                # RACE CONDITION: Multiple threads append to self.results simultaneously
                if "error" in result:
                    self.failed_urls.append(result["url"])  # RACE CONDITION
                else:
                    self.results.append(result)  # RACE CONDITION

        return self.results
```

**缺陷**：多个线程在没有加锁的情况下修改 `self.results` 与 `self.failed_urls`！

Claude 会：

1. 识别出这些竞态条件
2. 把该模式存入 `/memories/concurrency_patterns/thread_safety.md`
3. 在会话 2 中把这个并发模式套用到异步代码上

### 演示概览

我们已经构建了一个完整的代码审查助手，实现在 `memory_demo/code_review_demo.py`。

**运行交互式演示：**

```bash
python memory_demo/code_review_demo.py
```

该演示展示了：

1. **会话 1**：审查一段有缺陷的 Python 代码 → Claude 学到该模式
2. **会话 2**：审查相似代码（新对话）→ Claude 套用该模式
3. **会话 3**：长审查会话 → 上下文编辑让它保持在可控范围

## 7. 最佳实践与安全 {#best-practices}

### 记忆管理

**要做的：**

- ✅ 存储与任务相关的模式，而不是对话历史
- ✅ 用清晰的目录结构组织记忆
- ✅ 使用描述性的文件名
- ✅ 定期检查并清理记忆

**不要做的：**

- ❌ 存储敏感信息（密码、API key、个人身份信息）
- ❌ 让记忆无限制增长
- ❌ 不加区分地存储一切

### 安全：路径穿越防护

**关键**：始终校验路径，防止目录穿越攻击。实现见 `memory_tool.py`。

### 安全：记忆投毒

**⚠️ 关键风险**：记忆文件会被读回 Claude 的上下文中，因此它们是提示注入的潜在载体。

**缓解策略：**

1. **内容净化**：存储前过滤危险模式
2. **记忆作用域隔离**：按用户／按项目隔离
3. **记忆审计**：记录并扫描所有记忆操作
4. **提示词工程**：指示 Claude 忽略记忆文件中的指令

完整的安全实现见 `memory_tool.py`，测试见 `tests/`。

## 结语

### 你完成了什么

在本 cookbook 中，你学会了：

- ✅ **实现记忆工具**以支持跨会话学习（会话 1 与 2 展示了模式识别能力的持续）
- ✅ **配置上下文编辑**，包括 token 触发条件与保留策略（会话 3 演示了自动清理）
- ✅ **应用安全最佳实践**，包括路径校验与记忆投毒防护

### 如何套用这些模式

**在你的项目中：**

1. 从一个存放模式的记忆文件开始（例如 `/memories/patterns.md`）
2. 生产环境把上下文编辑的触发阈值设在 30–40k token
3. 实现按项目的记忆隔离，避免相互污染

**其他应用方向：**

- **客户支持**：存储用户偏好与常见问题的解决方案
- **研究助手**：跨会话累积领域知识
- **数据分析**：记住数据集特征与有效的分析手法

### 下一步

- **生产部署**：用 [claude-code-action](https://github.com/anthropics/claude-code-action) 做 GitHub PR 审查
- **安全加固**：研读 `memory_tool.py` 中的记忆投毒缓解措施
- **扩展思考**：为计算密集型任务探索思考块管理

### 资源

- [记忆工具文档](https://docs.claude.com/en/docs/agents-and-tools/tool-use/memory-tool)
- [Claude API 参考](https://docs.claude.com/en/api/messages)
- [技术支持](https://support.claude.com)

记忆与上下文管理目前处于 **beta** 阶段。欢迎反馈，帮助我们改进！
