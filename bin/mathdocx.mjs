#!/usr/bin/env node
// mathdocx — 把带 LaTeX 的 Markdown 写成 .docx（公式为 Word 原生 OMML）。
// 给命令行与其它 agent（Codex、Claude Code 等）用：不依赖 DSH，只要 Node >= 20。
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { writeDocx } from '../lib/docx.js'

const USAGE = `mathdocx — Markdown + LaTeX -> .docx（Word 原生公式）

用法:
  mathdocx <input.md> [-o out.docx] [--size 12] [--east 宋体] [--latin "Times New Roman"] [--line 1.5]
  cat input.md | mathdocx - -o out.docx

参数:
  -o, --out <path>     输出 .docx；省略时与输入同名
  --size <pt>          正文字号，默认 12
  --east <font>        中文字体，默认 宋体
  --latin <font>       西文字体，默认 Times New Roman
  --line <n>           行距倍数，默认 1.5
  -h, --help           显示本帮助

公式写法: 行内 $...$，独占行 $$...$$；支持 \\frac \\sqrt \\hat \\nabla \\partial \\int \\oint 等。
`

function parseArgs(argv) {
  const out = { input: null, out: null, size: undefined, east: undefined, latin: undefined, line: undefined }
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]
    const next = () => argv[i + 1]
    if (a === '-h' || a === '--help') return { help: true }
    else if (a === '-o' || a === '--out') { out.out = next(); i += 1 }
    else if (a === '--size') { out.size = Number(next()); i += 1 }
    else if (a === '--east') { out.east = next(); i += 1 }
    else if (a === '--latin') { out.latin = next(); i += 1 }
    else if (a === '--line') { out.line = Number(next()); i += 1 }
    else if (!out.input) out.input = a
    else throw new Error(`多余的参数: ${a}`)
  }
  return out
}

function readStdin() {
  try {
    return readFileSync(0, 'utf8')
  } catch {
    return ''
  }
}

function main() {
  let args
  try {
    args = parseArgs(process.argv.slice(2))
  } catch (error) {
    console.error(`mathdocx: ${error.message}\n\n${USAGE}`)
    process.exit(2)
  }
  if (args.help || (!args.input && process.stdin.isTTY)) {
    console.log(USAGE)
    process.exit(args.help ? 0 : 2)
  }

  const fromStdin = !args.input || args.input === '-'
  let content = ''
  if (fromStdin) content = readStdin()
  else {
    const src = path.resolve(args.input)
    if (!existsSync(src)) {
      console.error(`mathdocx: 找不到输入文件 ${src}`)
      process.exit(2)
    }
    content = readFileSync(src, 'utf8')
  }
  if (!content.trim()) {
    console.error('mathdocx: 输入为空')
    process.exit(2)
  }

  const base = fromStdin ? path.join(process.cwd(), '公式文档') : path.resolve(args.input)
  const out = args.out ? path.resolve(args.out) : base.replace(/\.(md|markdown|txt)$/i, '') + '.docx'

  const info = writeDocx(content, out, {
    size: args.size,
    eastFont: args.east,
    bodyFont: args.latin,
    lineSpacing: args.line,
  })
  console.log(`已生成 ${info.path}（${Math.max(1, Math.round(info.bytes / 1024))} KB，${info.paragraphs} 段，公式 ${info.formulas} 处）`)
}

main()
