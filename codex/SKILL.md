---
name: mathdocx
description: >
  把带 LaTeX 公式的 Markdown 写成 Word 文档（.docx），其中 $...$ / $$...$$ 转成 Word 原生公式对象（OMML），
  可编辑、可缩放、可打印，不是 Unicode 拼字也不是截图。交付 Word 讲义、复习资料、习题解答、完整推导等含数学符号的文档时使用。
  触发词：Word 文档、docx、公式排版、推导导出、讲义、复习资料、习题解答。
---

# mathdocx：Markdown + LaTeX → Word 原生公式

## 定位 CLI

优先用 PATH 里的 `mathdocx`；没有就用仓库里的脚本（Node ≥ 20）：

```bash
node <mathdocx 仓库>/bin/mathdocx.mjs --help
```

仓库：<https://github.com/pt2262/dsh-mathdocx>（`git clone` 后即为 `<mathdocx 仓库>`）。

## 用法

```bash
# 文件输入，输出同名 .docx
node bin/mathdocx.mjs 复习资料.md

# 指定输出与排版
node bin/mathdocx.mjs 复习资料.md -o 复习资料.docx --size 12 --east 宋体 --latin "Times New Roman" --line 1.5

# 从标准输入
cat 推导.md | node bin/mathdocx.mjs - -o 推导.docx
```

参数：`-o/--out` 输出路径；`--size` 正文字号（磅，默认 12）；`--east` 中文字体（默认 宋体）；`--latin` 西文字体（默认 Times New Roman）；`--line` 行距倍数（默认 1.5）。

## 正文写法

- 标题：`# / ## / ###`（一级居中、加粗）
- 行内公式：`$...$`；独占一行的居中公式：`$$...$$`（可跨多行，首尾各一行 `$$`）
- 列表：`- `；粗体：`**...**`
- 转义：正文里的 `$` 会被当作公式边界，需要字面美元符号时避免成对出现

## 公式支持

分式 `\frac{}{}`、根号 `\sqrt{}` `\sqrt[3]{}`、上下标 `^` `_`、`\hat{}` `\vec{}` `\bar{}`、
希腊字母 `\alpha \beta \varepsilon \mu \pi \lambda \omega` 等、
算符 `\nabla \partial \times \cdot \pm \approx \le \ge \to \infty \int \oint \sum`、
直立函数名 `\sin \cos \Re`、`\mathrm{}` / `\mathbf{}`。未识别的命令按名字直出，不会中断。

## 注意

- 只写正文：无页眉页脚、目录、编号、表格、图片。
- 先小样本验证再整篇跑：`head -20 文件.md > /tmp/t.md` 生成一次，确认公式段落正常。
- 生成后报告文件路径、段落数与公式处数（CLI 会打印），不要凭印象说"已完成"。
