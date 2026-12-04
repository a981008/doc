import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

// 侧边栏分类结构
const SECTIONS = [
  {
    text: 'Anthropic 工程实践',
    collapsed: false,
    items: [
      { text: '构建高效智能体', link: '/anthropic/engineering/building-effective-agents' },
      {
        text: '面向智能体的有效上下文工程',
        link: '/anthropic/engineering/effective-context-engineering-for-ai-agents',
      },
      { text: '用智能体写工具', link: '/anthropic/engineering/writing-tools-for-agents' },
      {
        text: '上下文编辑与记忆 Cookbook',
        link: '/anthropic/engineering/memory-and-context-editing-cookbook',
      },
      { text: '智能体记忆的组成', link: '/anthropic/engineering/components-of-agent-memory' },
    ],
  },
  {
    text: 'Agent 基础设施',
    collapsed: false,
    items: [
      { text: '扩展 Managed Agents', link: '/anthropic/infra/scaling-managed-agents' },
      {
        text: '长周期智能体的有效运行框架',
        link: '/anthropic/infra/effective-harnesses-for-long-running-agents',
      },
      {
        text: '长周期应用开发的 Harness 设计',
        link: '/anthropic/infra/harness-design-long-running-apps',
      },
    ],
  },
  {
    text: '智能体研究',
    collapsed: false,
    items: [
      { text: '智能体的定义', link: '/research/agents/simonwillison-agents-2025' },
      {
        text: 'LLM 驱动的自主智能体',
        link: '/research/agents/llm-powered-autonomous-agents',
      },
      { text: '递归语言模型', link: '/research/agents/recursive-language-models' },
      { text: '上下文腐蚀', link: '/research/agents/context-rot' },
      { text: 'Grep 就是你所需的一切吗', link: '/research/agents/is-grep-all-you-need' },
      { text: '万物皆为 Ralph 循环', link: '/research/agents/everything-is-a-ralph-loop' },
      { text: '惨痛的教训', link: '/research/agents/the-bitter-lesson' },
      {
        text: '你的野心，才是智能体的瓶颈',
        link: '/research/agents/your-ambition-is-your-agents-bottleneck',
      },
      {
        text: '如何更有野心：给带模型的人',
        link: '/research/agents/how-to-be-more-ambitious',
      },
      {
        text: '把智能体用到“危险地好用”',
        link: '/research/agents/dangerously-good-with-ai-agents',
      },
    ],
  },
  {
    text: '记忆与上下文管理',
    collapsed: false,
    items: [
      { text: 'AI Agent 记忆优化', link: '/research/memory/ai-agent-memory-optimization' },
      {
        text: 'MemGPT：把 LLM 当作操作系统',
        link: '/research/memory/MemGPT-Towards_LLMs_as_Operating_Systems',
      },
      { text: 'Memory OS of AI Agent', link: '/research/memory/memory-os-ai-agent' },
    ],
  },
]

export default withMermaid(
  defineConfig({
    title: 'DHX Blog',
    description: '翻译 AI / Agent 相关技术文章',
    base: '/doc/',
    cleanUrls: true,
    ignoreDeadLinks: true,
    markdown: {
      math: true,
    },
    mermaid: {
      theme: 'default',
    },
    themeConfig: {
      nav: [
        { text: '首页', link: '/' },
        { text: 'Anthropic 工程实践', link: '/anthropic/engineering/building-effective-agents' },
        { text: 'Agent 基础设施', link: '/anthropic/infra/scaling-managed-agents' },
        { text: '智能体研究', link: '/research/agents/recursive-language-models' },
        { text: '记忆管理', link: '/research/memory/memory-os-ai-agent' },
      ],
      sidebar: [
        { text: '译文索引', items: [{ text: '全部文章', link: '/' }] },
        ...SECTIONS,
      ],
      search: {
        provider: 'local',
      },
      outline: { level: [2, 3], label: '本页目录' },
      docFooter: { prev: '上一篇', next: '下一篇' },
      darkModeSwitchLabel: '外观',
      sidebarMenuLabel: '目录',
      returnToTopLabel: '回到顶部',
    },
  })
)
