# DHX Blog

本项目主要翻译 AI / Agent 相关技术文章，基于 VitePress 构建。

## 开始使用

```bash
npm install
npm run dev      # 开发服务器
npm run build    # 构建生产版本
npm run preview  # 预览构建结果
```

## 目录结构

```
.
├── README.md
├── package.json
├── lab/
│   └── *.ipynb
└── docs/
    ├── index.md                     # 分类索引首页
    ├── .images/<slug>/              # 各文章配图
    ├── .vitepress/config.js         # 导航与侧边栏配置
    ├── anthropic/
    │   ├── engineering/             # 智能体构建、上下文工程、工具设计
    │   └── infra/                   # Managed Agents、Harness、长周期任务
    └── research/
        ├── agents/                  # 智能体定义、RLM、上下文腐蚀、检索、循环
        └── memory/                  # MemGPT、Memory OS、记忆优化
```

## 添加文章

1. 在对应分类子目录下新建 `.md` 文件，路由为 `/anthropic/engineering/filename` 这样的形式。
2. 在 `docs/.vitepress/config.js` 的 `SECTIONS` 中加一行，文章即出现在侧边栏。
3. 图片放到 `docs/.images/<slug>/`，正文用 `../../.images/<slug>/xxx.png` 引用；文章互链用相对路径，如 `../engineering/xxx.md`。

## 部署

推送到 `main` 分支后会自动部署到 GitHub Pages：
https://a981008.github.io/doc/
