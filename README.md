# dsh-mathdocx

> 聊天里公式有 KaTeX，落成 Word 却只剩 Unicode 拼字或截图。这个插件补的就是这一段。

DSH 插件：把带 LaTeX 的 Markdown 直接写成 `.docx`，其中 `$...$` / `$$...$$` 编成 **Word 原生公式对象（OMML）**，在 Word、WPS 里可点开编辑、可缩放、可打印。零运行时依赖，只用 Node 内置模块。

## 安装

**直接下载最新包**（固定地址，永远指向最新 release）：

<https://github.com/pt2262/dsh-mathdocx/releases/latest/download/dsh-mathdocx.tgz>

DSH 里一条命令装它：

```bash
plugin_manager install_bundle  https://github.com/pt2262/dsh-mathdocx/releases/latest/download/dsh-mathdocx.tgz
```

也可以在 **Plugins → Add plugin** 里填同一个 URL。想连源码一起拿，用仓库页的 **Code → Download ZIP** 或 `git clone`。

本地开发时也可以直接指向目录：

```bash
plugin_manager install_bundle  <本目录绝对路径>
```

安装后新开会话即可看到 `docx_math` 工具。npm 包尚未发布，发布后再补 `npm i -g dsh-mathdocx` 一行。

## 用法（DSH 工具）

```text
docx_math(
  content = "# 标题\n\n## 小节\n\n$Z_1=120\\pi$，故\n\n$$R=\\frac{Z_2-Z_1}{Z_2+Z_1}=-\\frac{1}{3}$$\n",
  out     = "复习资料\\示例.docx"
)
```

## 命令行（Codex、Claude Code 或任何 agent）

同一个转换器也有独立 CLI，不依赖 DSH，只要 Node ≥ 20：

```bash
git clone https://github.com/pt2262/dsh-mathdocx.git
node dsh-mathdocx/bin/mathdocx.mjs 复习资料.md -o 复习资料.docx
cat 推导.md | node dsh-mathdocx/bin/mathdocx.mjs - -o 推导.docx
```

参数：`--size` 字号、`--east` 中文字体、`--latin` 西文字体、`--line` 行距。

**Codex 用户**：把 [`codex/SKILL.md`](codex/SKILL.md) 拷到 `~/.codex/skills/mathdocx/SKILL.md`，Codex 在处理"含公式的 Word 文档"时会自动按它调用 CLI。

## 能力

- 标题 `#/##/###`、正文、`- ` 列表、`**粗体**`
- 行内公式 `$...$`、独立居中公式 `$$...$$`
- 分式、根号（含 n 次根）、上下标、`\hat{}`、希腊字母、`\nabla \partial \int \oint \sum \times \cdot \pm \approx \le \ge` 等
- 中文宋体 / 西文 Times New Roman，字号与行距可调

## 限制

- 只写正文：无页眉页脚、目录、编号、表格、图片。
- 不替换 LaTeX 宏包语义，未识别的命令按名字直出。
- 公式最终外观由 Word / WPS 渲染决定。

## 开发

零运行时依赖，只用 Node 内置 `zlib`/`fs`/`path`。

- `lib/latex.js`：LaTeX 子集 → OMML 字符串
- `lib/docx.js`：Markdown → document.xml，自写最小 ZIP 打包
- `lib/index.js`：注册 `docx_math` 工具
- `bin/mathdocx.mjs`：命令行入口（同一套转换器）
- `codex/SKILL.md`：给 Codex 的技能说明

MIT License.
