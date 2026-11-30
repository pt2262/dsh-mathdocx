# 公式文档（Word 原生公式）

把带 LaTeX 的 Markdown 直接写成 `.docx`，**公式是 Word 原生公式对象（OMML）**：打开后能点进去编辑、能缩放、能打印，不是 Unicode 拼字，也不是贴图。

## 工具

`docx_math(content, out?, size?, bodyFont?, eastFont?, lineSpacing?)`

| 参数 | 说明 |
| --- | --- |
| `content` | Markdown 正文。行内公式 `$...$`，独立居中公式 `$$...$$` 单独成行；支持 `#/##/###` 标题、`- ` 列表、`**粗体**` |
| `out` | 输出路径（相对当前工作目录）。省略则写 `公式文档-时间戳.docx` |
| `size` | 正文字号（磅），默认 12 |
| `bodyFont` / `eastFont` | 西文 / 中文字体，默认 `Times New Roman`、`宋体` |
| `lineSpacing` | 行距倍数，默认 1.5 |

返回生成路径、段落数与公式处数。

## 写法示例

```markdown
# 电磁场与电磁波 复习资料

## 6.23 垂直投射

$Z_1=120\pi$，$Z_2=60\pi$，故

$$R=\frac{Z_2-Z_1}{Z_2+Z_1}=-\frac{1}{3}$$

电场节点满足 $e^{j4\pi z}=1$，即 $l_{min}=n\lambda_1/2$。
```

## 公式支持范围

- 分式 `\frac{}{}`、根号 `\sqrt{}` `\sqrt[3]{}`、上下标 `^` `_`、帽子 `\hat{}` `\vec{}` `\bar{}`
- 希腊字母：`\alpha \beta \varepsilon \mu \pi \lambda \omega \Omega \Phi` 等
- 常用算符：`\nabla \partial \times \cdot \pm \approx \le \ge \to \Rightarrow \infty \int \oint \sum`
- 直立函数名：`\sin \cos \Re \ln` 等；`\mathrm{}` 与 `\mathbf{}` 按直立文本输出

不支持的宏按命令名直出，不会中断生成。

## 约定与限制

- 复数形式请照你课本写，插件不替你做符号习惯上的转换；矢量标记由正文自行给定（如 `E^*`）。
- 生成的是最小可用的 docx 包（document/styles/core/app），没有页眉页脚、目录、编号与表格。
- 公式排版由 Word / WPS 渲染，最终的字体与间距以打开它的软件为准。
