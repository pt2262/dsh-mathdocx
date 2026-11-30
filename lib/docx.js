// Markdown(带 $...$ / $$...$$) -> .docx，零依赖：自写 ZIP + WordprocessingML。
import { deflateRawSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { latexToOmml, escapeXml } from './latex.js'

// ---------------------------------------------------------------- ZIP

let CRC_TABLE = null
function crcTable() {
  if (!CRC_TABLE) {
    CRC_TABLE = new Int32Array(256)
    for (let n = 0; n < 256; n += 1) {
      let c = n
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      CRC_TABLE[n] = c
    }
  }
  return CRC_TABLE
}

function crc32(buf) {
  const table = crcTable()
  let c = -1
  for (let i = 0; i < buf.length; i += 1) c = (c >>> 8) ^ table[(c ^ buf[i]) & 0xff]
  return (c ^ -1) >>> 0
}

export function zipStore(files) {
  const chunks = []
  const central = []
  let offset = 0
  for (const file of files) {
    const data = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data, 'utf8')
    const comp = deflateRawSync(data, { level: 9 })
    const crc = crc32(data)
    const name = Buffer.from(file.name, 'utf8')

    const lh = Buffer.alloc(30)
    lh.writeUInt32LE(0x04034b50, 0)
    lh.writeUInt16LE(20, 4)
    lh.writeUInt16LE(0x0800, 6)
    lh.writeUInt16LE(8, 8)
    lh.writeUInt16LE(0, 10)
    lh.writeUInt16LE(0, 12)
    lh.writeUInt32LE(crc, 14)
    lh.writeUInt32LE(comp.length, 18)
    lh.writeUInt32LE(data.length, 22)
    lh.writeUInt16LE(name.length, 26)
    lh.writeUInt16LE(0, 28)
    chunks.push(lh, name, comp)

    const cd = Buffer.alloc(46)
    cd.writeUInt32LE(0x02014b50, 0)
    cd.writeUInt16LE(20, 4)
    cd.writeUInt16LE(20, 6)
    cd.writeUInt16LE(0x0800, 8)
    cd.writeUInt16LE(8, 10)
    cd.writeUInt16LE(0, 12)
    cd.writeUInt16LE(0, 14)
    cd.writeUInt32LE(crc, 16)
    cd.writeUInt32LE(comp.length, 20)
    cd.writeUInt32LE(data.length, 24)
    cd.writeUInt16LE(name.length, 28)
    cd.writeUInt16LE(0, 30)
    cd.writeUInt16LE(0, 32)
    cd.writeUInt16LE(0, 34)
    cd.writeUInt16LE(0, 36)
    cd.writeUInt32LE(0, 38)
    cd.writeUInt32LE(offset, 42)
    central.push(cd, name)

    offset += 30 + name.length + comp.length
  }
  const cdSize = central.reduce((sum, chunk) => sum + chunk.length, 0)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(files.length, 8)
  eocd.writeUInt16LE(files.length, 10)
  eocd.writeUInt32LE(cdSize, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)
  return Buffer.concat([...chunks, ...central, eocd])
}

// ---------------------------------------------------------------- package parts

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
  'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" ' +
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'

function contentTypes() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
    '</Types>'
}

function rootRels() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>' +
    '</Relationships>'
}

function docRels() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>'
}

function stylesXml(bodyFont, eastFont) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    `<w:styles ${NS}>` +
    '<w:docDefaults><w:rPrDefault><w:rPr>' +
    `<w:rFonts w:ascii="${escapeXml(bodyFont)}" w:hAnsi="${escapeXml(bodyFont)}" w:eastAsia="${escapeXml(eastFont)}" w:cs="${escapeXml(bodyFont)}"/>` +
    '<w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:spacing w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' +
    '</w:styles>'
}

function coreXml(title) {
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
    'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
    'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
    `<dc:title>${escapeXml(title)}</dc:title><dc:creator>dsh-mathdocx</dc:creator>` +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>` +
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>` +
    '</cp:coreProperties>'
}

function appXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" ' +
    'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' +
    '<Application>dsh-mathdocx</Application></Properties>'
}

// ---------------------------------------------------------------- runs & paragraphs

function runXml(text, opts) {
  const font = opts.mono ? 'Cambria Math' : opts.bodyFont
  const rpr = '<w:rPr>' +
    `<w:rFonts w:ascii="${escapeXml(font)}" w:hAnsi="${escapeXml(font)}" w:eastAsia="${escapeXml(opts.eastFont)}" w:cs="${escapeXml(font)}"/>` +
    (opts.bold ? '<w:b/><w:bCs/>' : '') +
    (opts.italic ? '<w:i/><w:iCs/>' : '') +
    `<w:sz w:val="${Math.round(opts.size * 2)}"/><w:szCs w:val="${Math.round(opts.size * 2)}"/>` +
    '</w:rPr>'
  return `<w:r>${rpr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`
}

// 把一行拆成 文本 / 行内公式（$...$ 与 $$...$$）/ 粗体 片段
function inlineXml(text, opts) {
  const out = []
  const tokens = String(text).split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g)
  for (const token of tokens) {
    if (!token) continue
    if (token.length > 4 && token.startsWith('$$') && token.endsWith('$$')) {
      out.push(latexToOmml(token.slice(2, -2)))
      continue
    }
    if (token.length > 2 && token.startsWith('$') && token.endsWith('$')) {
      out.push(latexToOmml(token.slice(1, -1)))
      continue
    }
    const chunks = token.split('**')
    chunks.forEach((chunk, j) => {
      if (!chunk) return
      out.push(runXml(chunk, { ...opts, bold: opts.bold || j % 2 === 1 }))
    })
  }
  return out.join('')
}

// CT_PPr 子元素有序：keepNext → spacing → ind → jc，顺序错了 Word 会报需要修复。
function pPrXml(opts) {
  const pieces = []
  const before = opts.before ?? 60
  const after = opts.after ?? 60
  if (opts.keepNext) pieces.push('<w:keepNext/>')
  pieces.push(`<w:spacing w:before="${before}" w:after="${after}" w:line="${Math.round((opts.line ?? 1.5) * 240)}" w:lineRule="auto"/>`)
  if (opts.firstLine) pieces.push(`<w:ind w:firstLine="${opts.firstLine}"/>`)
  else if (opts.hanging) pieces.push(`<w:ind w:left="${opts.hanging}" w:hanging="${opts.hanging}"/>`)
  if (opts.align) pieces.push(`<w:jc w:val="${opts.align}"/>`)
  return `<w:pPr>${pieces.join('')}</w:pPr>`
}

function paragraphXml(text, opts) {
  return `<w:p>${pPrXml(opts)}${inlineXml(text, opts)}</w:p>`
}

function displayMathXml(latex, opts) {
  return `<w:p>${pPrXml({ ...opts, align: 'center' })}<m:oMathPara>${latexToOmml(latex)}</m:oMathPara></w:p>`
}

// ---------------------------------------------------------------- markdown -> body

export function buildDocumentXml(markdown, options = {}) {
  const base = {
    bodyFont: options.bodyFont || 'Times New Roman',
    eastFont: options.eastFont || '宋体',
    size: Number(options.size) || 12,
    line: Number(options.lineSpacing) || 1.5,
    bold: false,
    italic: false,
  }
  const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n')
  const body = []
  let paragraphs = 0
  let blockMath = null // 正在收集独占多行的 $$ ... $$ 块

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '')

    if (blockMath !== null) {
      if (line.trim() === '$$') {
        body.push(displayMathXml(blockMath, base))
        paragraphs += 1
        blockMath = null
      } else if (line.trim()) {
        blockMath += ` ${line.trim()}`
      }
      continue
    }
    if (line.trim() === '$$') {
      blockMath = ''
      continue
    }
    if (!line.trim()) continue

    const display = /^\s*\$\$(.+?)\$\$\s*$/.exec(line)
    if (display) {
      body.push(displayMathXml(display[1], base))
      paragraphs += 1
      continue
    }

    const h1 = /^#\s+(.*)$/.exec(line)
    const h2 = /^##\s+(.*)$/.exec(line)
    const h3 = /^###\s+(.*)$/.exec(line)
    if (h1 || h2 || h3) {
      const level = h1 ? 1 : h2 ? 2 : 3
      const text = (h1 || h2 || h3)[1]
      const size = level === 1 ? base.size + 4 : level === 2 ? base.size + 2 : base.size + 1
      body.push(paragraphXml(text, {
        ...base,
        size,
        bold: true,
        before: level === 1 ? 240 : 160,
        after: level === 1 ? 160 : 100,
        align: level === 1 ? 'center' : undefined,
        keepNext: true,
      }))
      paragraphs += 1
      continue
    }

    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line)
    if (bullet) {
      body.push(paragraphXml(`· ${bullet[1]}`, { ...base, hanging: 420 }))
      paragraphs += 1
      continue
    }

    body.push(paragraphXml(line, { ...base, firstLine: Math.round(base.size * 40) }))
    paragraphs += 1
  }
  if (blockMath !== null) {
    // 未闭合的 $$：按居中公式收尾，不丢内容
    body.push(displayMathXml(blockMath, base))
    paragraphs += 1
  }

  const sect = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
    '<w:pgMar w:top="1134" w:right="1247" w:bottom="1134" w:left="1247" w:header="851" w:footer="992" w:gutter="0"/>' +
    '</w:sectPr>'

  const bodyXml = body.join('')
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    `<w:document ${NS}><w:body>${bodyXml}${sect}</w:body></w:document>`

  return { xml, paragraphs, formulas: (bodyXml.match(/<m:oMath>/g) || []).length }
}

export function writeDocx(markdown, outPath, options = {}) {
  const built = buildDocumentXml(markdown, options)
  const firstHeading = (/^#\s+(.*)$/m.exec(String(markdown)) || [])[1] || '公式文档'
  const files = [
    { name: '[Content_Types].xml', data: contentTypes() },
    { name: '_rels/.rels', data: rootRels() },
    { name: 'word/document.xml', data: built.xml },
    { name: 'word/_rels/document.xml.rels', data: docRels() },
    { name: 'word/styles.xml', data: stylesXml(options.bodyFont || 'Times New Roman', options.eastFont || '宋体') },
    { name: 'docProps/core.xml', data: coreXml(firstHeading) },
    { name: 'docProps/app.xml', data: appXml() },
  ]
  const buffer = zipStore(files)
  const target = path.resolve(outPath)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, buffer)
  return { path: target, bytes: buffer.length, paragraphs: built.paragraphs, formulas: built.formulas }
}
