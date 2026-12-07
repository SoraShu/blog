# 博客仓库协作指南

本仓库维护 Astro 5 双语博客的页面、组件和构建配置。文章、作者介绍和友链来自独立的 Git 子模块 `content/`。排查页面问题时，先用主仓库记录的内容版本复现。

## 本地开发

在仓库根目录执行以下命令。

```sh
git submodule update --init --recursive
bun install --frozen-lockfile
bun run dev
```

- `git submodule status --recursive` 显示内容版本。首次检出后，`content/` 通常处于 detached HEAD。修改文章时先在内容仓库切换到工作分支。需要发布新内容版本时，先提交内容，再更新主仓库的子模块指针。
- `.env.example` 列出了站名、作者、社交链接、内容路径及评论配置。发布前在 `.env.production` 或构建环境中设置 `SITE_URL`，值为博客的 HTTP(S) 源地址（协议、域名及可选端口）。进程变量优先于环境文件。生产构建会拒绝空值和旧占位域名 `yourdomain.com`。页面 canonical、版权链接、RSS 和 sitemap 共同使用 Astro 的 `site`。
- 启用 Giscus 需要填写 `PUBLIC_GISCUS_REPO`、`PUBLIC_GISCUS_REPO_ID`、`PUBLIC_GISCUS_CATEGORY` 和 `PUBLIC_GISCUS_CATEGORY_ID`。本地关闭评论时将这四项留空。

## 代码入口

| 路径 | 维护内容 |
| --- | --- |
| `src/pages/`、`src/pages/en/` | 中文和英文路由，包括首页、文章、归档、标签、关于、友链和两份 RSS。中文使用根路径，英文使用 `/en/`。 |
| `src/i18n/`、`src/lib/posts.ts` | 前者提供界面译文和语言工具。后者统一选择已发布文章、匹配译本和检测短链接冲突。 |
| `src/layouts/`、`src/components/` | `BaseLayout.astro` 管理全站页头、导航和页脚，`PostLayout.astro` 组装文章页。交互组件使用 React，全局 Tailwind 样式在 `src/styles/global.css`。 |
| `src/content.config.ts`、`src/config/site.config.ts` | 前者定义 `blog` 和 `friends` 集合及字段校验，后者读取站点和内容路径配置。`@/` 指向 `src/`。 |
| `astro.config.mjs`、`wrangler.toml` | 前者配置预渲染、React、数学公式、代码高亮和 sitemap，后者配置 Cloudflare 从 `dist/` 提供静态资源和 404 页面。 |

## 内容和路由

- 文章放在 `content/blog/` 下，支持 Markdown 和 MDX，可以按年月分目录。必填字段是 `title`、`description` 和 `pubDate`。可选字段包括 `slug`、`updatedDate`、`tags`、`draft`、`cover`、`author` 和 `aiGenerated`。公开页面和 RSS 会过滤 `draft: true`。MDX 组件在构建时渲染，RSS 使用经过 HTML 清理的正文。
- 同目录的 `name.md` 和 `name_en.md` 是一对译本，对应 `/posts/name` 和 `/en/posts/name`，两者可以使用不同扩展名。已发布文章的基础名在全站唯一，同目录中英文配对共用一个基础名。构建发现冲突时会列出两个源文件。优先给新文章改文件名，或在其 frontmatter 指定独立的 `slug`，英文译本的 slug 保留 `_en` 后缀。
- AI 翻译使用 `aiGenerated: translate`，AI 撰写使用 `aiGenerated: write`。标签显示原文。生成标签页参数时使用 `src/lib/tags.ts` 的 `getTagSlug`，生成链接时使用 `getTagPath`，以便 `C#` 等标签在两种语言下都能访问。
- 文章详情和列表优先显示当前语言，缺译时显示另一版本。英文 RSS 也会回退，中文 RSS 当前仅收录中文原稿。修改文章筛选或链接生成时，一起核对首页、归档、标签、详情和两份 RSS。
- `content/friends.toml` 的每个 TOML 表是一条友链，表名是唯一 ID，`name` 和 `url` 必填。`about.md` 与 `friends.md` 分别是关于正文和友链交换说明。对应的 `_en.md` 缺失时，英文页面读取默认文件。友链说明固定从 `content/` 读取，`CONTENT_FRIENDS_PATH` 配置的是 TOML 文件。

## 验证改动

```sh
bun run astro check
SITE_URL=http://localhost:8787 bun run build
python3 scripts/check-build.py http://localhost:8787
bun run preview
```

上述命令以本机地址构建，并通过 Wrangler 预览 `dist/`。验证生产配置时直接执行 `bun run build`，把实际域名作为参数传给 `check-build.py`。脚本检查页面 canonical、语言对应的 RSS、订阅条目链接、robots 和 sitemap。改动路由时，在预览中分别打开有译本和只有原文的文章；改动标签时，从标签索引和文章详情各点一次含标点的标签。文章可通过 `cover` 指定分享图片，默认使用 `public/favicon.jpg`。

内容仓库的 `main` 收到推送后，会向主仓库发送 `submodule-update` 事件。主仓库的 `.github/workflows/update-submodule.yml` 响应该事件，也支持手动触发。它拉取 `content` 的最新 `main`，仅在子模块指针变化时提交并推送。
