// dsh-mathdocx: Markdown + LaTeX -> .docx，公式写成 Word 原生 Office Math（可编辑）。
import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { writeDocx } from './docx.js'

export const name = 'dsh-mathdocx'

export const inject = ['tools']

function textResult(lines) {
  return [{ type: 'text', text: lines.filter(Boolean).join('\n') }]
}

function sessionCwd(exec) {
  return exec?.agent?.session?.header?.cwd || process.cwd()
}

function stamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
}

const MAX_CHARS = 300000

export function docxMathTool() {
  return {
    name: 'docx_math',
    description:
      '把带 LaTeX 公式的 Markdown 写成 Word 文档（.docx），其中 $...$（行内）与 $$...$$（独立成行）会转成 Word 原生 Office Math 公式对象，打开即可编辑、缩放、打印，不是 Unicode 拼字也不是图片。' +
      '支持 #/##/### 标题、- 列表、**粗体**；正文中文用宋体、西文 Times New Roman。适合把推导、习题解答、复习资料整理成 docx。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        content: {
          type: 'string',
          description:
            'Markdown 正文。公式用 LaTeX 写：$\\frac{\\mu}{\\varepsilon}$、$\\nabla\\times H^*$、$$Z=\\sqrt{\\frac{\\mu}{\\varepsilon}}$$（单独一行表示居中公式）。支持的分式/根号/上下标/hat/希腊字母/∇/∂/∫ 等已覆盖物理与电磁场教材常用符号。',
        },
        out: { type: 'string', description: '输出 .docx 路径，相对当前工作目录；省略则用「公式文档-时间戳.docx」。' },
        size: { type: 'number', description: '正文字号（磅），默认 12。' },
        bodyFont: { type: 'string', description: '西文字体，默认 Times New Roman。' },
        eastFont: { type: 'string', description: '中文字体，默认 宋体。' },
        lineSpacing: { type: 'number', description: '行距倍数，默认 1.5。' },
      },
      required: ['content'],
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        required: ['ok', 'path'],
        properties: {
          ok: { type: 'boolean' },
          path: { type: 'string' },
          paragraphs: { type: 'integer' },
          formulas: { type: 'integer' },
          message: { type: 'string' },
        },
      },
      render: (_args, value) => textResult([String(value?.message || '')]),
    },
    async execute(args, exec) {
      const content = String(args?.content || '')
      if (!content.trim()) throw new Error('content 为空：没有可写入的正文。')
      if (content.length > MAX_CHARS) throw new Error(`content 过长（${content.length} 字符），上限 ${MAX_CHARS}。`)

      const cwd = sessionCwd(exec)
      const out = args?.out
        ? path.resolve(cwd, String(args.out))
        : path.join(cwd, `公式文档-${stamp()}.docx`)

      const result = writeDocx(content, out, {
        size: args?.size,
        bodyFont: args?.bodyFont,
        eastFont: args?.eastFont,
        lineSpacing: args?.lineSpacing,
      })

      const kb = Math.max(1, Math.round(statSync(result.path).size / 1024))
      return {
        ok: existsSync(result.path),
        path: result.path,
        paragraphs: result.paragraphs,
        formulas: result.formulas,
        message: `已生成 ${result.path}（${kb} KB，${result.paragraphs} 段，公式 ${result.formulas} 处）。`,
      }
    },
  }
}

export function apply(ctx) {
  ctx.effect(() => ctx.tools.register(docxMathTool()), 'dsh-mathdocx: docx_math')
}
