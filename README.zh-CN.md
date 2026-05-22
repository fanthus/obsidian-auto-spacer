[English](README.md) | 中文

# Auto Spacer

Obsidian 中英混排格式化插件。自动在中英文交界处补空格，并将英文片段用反引号包裹为行内代码。

## 功能

- 识别中文（含日文假名、汉字）与英文混排片段
- 在中文与英文之间自动插入空格
- 将英文片段包裹为 `` `inline code` ``
- 跳过已有反引号、链接、标签等 Markdown 结构
- 支持选中内容格式化，或未选中时格式化当前整行
- 可选在编辑器顶部动作栏显示快捷按钮

## 使用方法

### 命令

在命令面板中搜索 **「中英混排：反引号包裹并补空格」** 执行格式化。

默认快捷键：`Cmd + Shift + S`（macOS）/ `Ctrl + Shift + S`（Windows / Linux）。

### 设置

在 **设置 → 社区插件 → Auto Spacer** 中可配置：

- **显示顶部按钮**：是否在编辑区顶部动作栏显示「中英混排格式化」按钮

## 安装

### 从 GitHub Release 手动安装

1. 从 [Releases](https://github.com/fanthus/obsidian-auto-spacer/releases) 下载 `main.js`、`manifest.json`、`styles.css`
2. 复制到你的库目录：

```
你的库/.obsidian/plugins/auto-spacer/
```

3. 在 Obsidian 中启用插件：**设置 → 社区插件**

> 注意：仅复制源码无法运行，必须先构建生成 `main.js`，或从 Release 下载编译产物。

## 开发

### 环境要求

- [Node.js](https://nodejs.org/) 16 或更高版本（建议 18+）

### 本地开发

```bash
git clone https://github.com/fanthus/obsidian-auto-spacer.git
cd obsidian-auto-spacer
npm install
npm run dev
```

`npm run dev` 会以监听模式编译，将 `src/main.ts` 输出为 `main.js`。修改源码后重载 Obsidian 即可测试。

生产构建：

```bash
npm run build
```

### 代码检查

项目已配置 ESLint，可运行：

```bash
npm run lint
```

也可配合 Obsidian 专用规则插件 [eslint-plugin-obsidianmd](https://github.com/obsidianmd/eslint-plugin) 使用。仓库已配置 GitHub Action，会在各分支提交时自动执行 lint。

## 发布流程

本项目使用 `release.mjs` 自动构建并创建 GitHub Release。Obsidian 会从 Release 中下载 `main.js`、`manifest.json` 和 `styles.css`。

仓库地址：[https://github.com/fanthus/obsidian-auto-spacer](https://github.com/fanthus/obsidian-auto-spacer)

### 前置条件

1. 安装 [Node.js](https://nodejs.org/)（建议 18+）
2. 安装 [GitHub CLI](https://cli.github.com/) 并完成登录：

```bash
gh auth login
```

3. 安装依赖：

```bash
npm install
```

### 第一次发布

确保 `manifest.json` 中的 `version` 已是目标版本（例如 `1.0.0`），然后执行：

```bash
npm run release -- --push
```

脚本会自动：

1. 运行 `npm run build` 生成 `main.js`
2. 创建与版本号同名的 git tag（例如 `1.0.0`，不要加 `v` 前缀）
3. 推送分支和 tag 到 GitHub
4. 创建 GitHub Release，并上传 `main.js`、`manifest.json`、`styles.css`

### 后续版本发布

根据改动类型选择版本号递增方式：

| 命令 | 版本变化 | 适用场景 |
|------|----------|----------|
| `npm run release:patch` | `1.0.0` → `1.0.1` | 修复 bug、小改动 |
| `npm run release:minor` | `1.0.0` → `1.1.0` | 新增功能，向后兼容 |
| `npm run release:major` | `1.0.0` → `2.0.0` | 不兼容的大改动 |

这些命令会自动升版本、同步 `manifest.json` 和 `versions.json`、构建、发布并推送到远端。

若需要变更 Obsidian 最低版本要求，请先在 `manifest.json` 中更新 `minAppVersion`，再执行发布命令。

### 常用选项

预览将要执行的步骤，不实际发布：

```bash
npm run release -- --dry-run
```

自定义 Release 说明：

```bash
npm run release -- --bump patch --push --notes "修复中英文空格问题。"
```

从文件读取 Release 说明：

```bash
npm run release -- --bump patch --push --notes-file CHANGELOG.md
```

覆盖已有 Release（例如发布失败后重试）：

```bash
npm run release -- --push --force
```

查看全部参数：

```bash
node release.mjs --help
```

### 手动发布（可选）

如果不使用脚本，也可以手动完成：

1. 更新 `manifest.json` 中的 `version`
2. 在 `versions.json` 中添加 `"新版本": "最低 Obsidian 版本"`
3. 运行 `npm run build`
4. 在 GitHub 创建 Release，tag 必须与 `version` 完全一致（例如 `1.0.0`）
5. 上传 `main.js`、`manifest.json`、`styles.css` 作为附件

### 提交到 Obsidian 社区插件

完成 GitHub Release 后，可在 [community.obsidian.md](https://community.obsidian.md) 提交插件，填写仓库 URL 即可。详见 [提交插件](https://docs.obsidian.md/Plugins/Releasing/Submit+your+plugin)。

## 赞助链接

可在 `manifest.json` 中设置 `fundingUrl`，方便用户赞助：

```json
{
	"fundingUrl": "https://buymeacoffee.com"
}
```

多个链接可写成对象：

```json
{
	"fundingUrl": {
		"Buy Me a Coffee": "https://buymeacoffee.com",
		"GitHub Sponsor": "https://github.com/sponsors",
		"Patreon": "https://www.patreon.com/"
	}
}
```

## API 文档

Obsidian 插件开发文档：<https://docs.obsidian.md>
