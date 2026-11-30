// LaTeX 子集 -> OMML（Word 原生公式）。零依赖。
// 覆盖电磁场/物理习题常见符号：分式、根号、上下标、hat、希腊字母、nabla/partial/积分。

const GREEK = {
  alpha: 'α', beta: 'β', gamma: 'γ', Gamma: 'Γ', delta: 'δ', Delta: 'Δ',
  varepsilon: 'ε', epsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', Theta: 'Θ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ',
  tau: 'τ', phi: 'φ', varphi: 'φ', Phi: 'Φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Omega: 'Ω', kappa: 'κ',
}

const SYM = {
  nabla: '∇', partial: '∂', times: '×', cdot: '·', pm: '±', mp: '∓',
  approx: '≈', le: '≤', ge: '≥', ll: '≪', gg: '≫', to: '→', rightarrow: '→',
  Rightarrow: '⇒', infty: '∞', int: '∫', oint: '∮', sum: '∑', propto: '∝',
  neq: '≠', equiv: '≡', sim: '∼', langle: '⟨', rangle: '⟩', left: '', right: '',
  quad: '\u2003', qquad: '\u2003\u2003', ',': '\u2009', ';': '\u2009', ':': '\u2009',
  '!': '', ' ': ' ', '{': '{', '}': '}', '%': '%', '&': '&', '#': '#', _: '_',
}

const FUNCS = new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'ln', 'log', 'exp', 'arctan', 'arcsin',
  'Re', 'Im', 'max', 'min', 'det', 'sh', 'ch', 'arg', 'sgn',
])

const ACCENTS = { hat: '\u0302', vec: '\u20d7', bar: '\u0305', tilde: '\u0303' }
const TEXTUAL = new Set(['mathrm', 'mathbf', 'mathit', 'operatorname', 'text', 'textrm'])

export function escapeXml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

class Parser {
  constructor(src) {
    this.s = String(src)
    this.i = 0
  }

  parse() {
    return this.seq()
  }

  seq() {
    const nodes = []
    while (this.i < this.s.length) {
      const c = this.s[this.i]
      if (c === '}') break
      if (c === ' ' || c === '\t' || c === '\n') { this.i += 1; continue }
      nodes.push(this.item())
    }
    return nodes
  }

  item() {
    const base = this.atom()
    let sub = null
    let sup = null
    while (this.i < this.s.length && (this.s[this.i] === '^' || this.s[this.i] === '_')) {
      const op = this.s[this.i]
      this.i += 1
      const arg = this.group()
      if (op === '^') sup = arg
      else sub = arg
    }
    if (sub && sup) return { k: 'subsup', b: base, u: sub, e: sup }
    if (sup) return { k: 'sup', b: base, e: sup }
    if (sub) return { k: 'sub', b: base, u: sub }
    return base
  }

  group() {
    if (this.i < this.s.length && this.s[this.i] === '{') {
      this.i += 1
      const nodes = this.seq()
      if (this.i < this.s.length && this.s[this.i] === '}') this.i += 1
      return { k: 'seq', c: nodes }
    }
    return this.atom()
  }

  atom() {
    if (this.i >= this.s.length) return { k: 'sym', t: '' }
    const c = this.s[this.i]
    if (c === '{') return this.group()
    if (c === '\\') return this.cmd()
    this.i += 1
    return { k: 'sym', t: c }
  }

  cmd() {
    const s = this.s
    this.i += 1
    if (this.i >= s.length) return { k: 'sym', t: '\\' }
    if (!/[A-Za-z]/.test(s[this.i])) {
      const ch = s[this.i]
      this.i += 1
      return { k: 'sym', t: Object.prototype.hasOwnProperty.call(SYM, ch) ? SYM[ch] : ch }
    }
    const m = /^[A-Za-z]+/.exec(s.slice(this.i))
    const name = m[0]
    this.i += name.length

    if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
      const n = this.group()
      const d = this.group()
      return { k: 'frac', n, d }
    }
    if (name === 'sqrt') {
      let deg = null
      if (this.i < s.length && s[this.i] === '[') {
        const j = s.indexOf(']', this.i)
        const inner = j >= 0 ? s.slice(this.i + 1, j) : ''
        deg = { k: 'seq', c: new Parser(inner).parse() }
        this.i = j >= 0 ? j + 1 : this.i + 1
      }
      const body = this.group()
      return { k: 'rad', deg, b: body }
    }
    if (ACCENTS[name]) {
      const body = this.group()
      return { k: 'acc', ch: ACCENTS[name], b: body }
    }
    if (TEXTUAL.has(name)) {
      const body = this.group()
      return { k: name === 'mathbf' ? 'bold' : 'text', t: flatten(body) }
    }
    if (FUNCS.has(name)) return { k: 'text', t: name }
    if (GREEK[name]) return { k: 'sym', t: GREEK[name] }
    if (Object.prototype.hasOwnProperty.call(SYM, name)) return { k: 'sym', t: SYM[name] }
    return { k: 'text', t: name }
  }
}

function flatten(node) {
  switch (node.k) {
    case 'sym':
    case 'text':
    case 'bold':
      return node.t
    case 'seq':
      return node.c.map(flatten).join('')
    case 'sup':
      return flatten(node.b) + '^' + flatten(node.e)
    case 'sub':
      return flatten(node.b) + '_' + flatten(node.u)
    case 'subsup':
      return flatten(node.b) + '_' + flatten(node.u) + '^' + flatten(node.e)
    case 'frac':
      return flatten(node.n) + '/' + flatten(node.d)
    case 'rad':
      return '√' + (node.deg ? flatten(node.deg) : '') + flatten(node.b)
    case 'acc':
      return flatten(node.b)
    default:
      return ''
  }
}

function mRun(text, upright, bold) {
  const style = bold ? 'b' : upright ? 'p' : ''
  const pr = style ? `<m:rPr><m:sty m:val="${style}"/></m:rPr>` : ''
  return `<m:r>${pr}<m:t xml:space="preserve">${escapeXml(text)}</m:t></m:r>`
}

function emit(node) {
  switch (node.k) {
    case 'sym':
      return node.t ? mRun(node.t, false, false) : ''
    case 'text':
      return node.t ? mRun(node.t, true, false) : ''
    case 'bold':
      return node.t ? mRun(node.t, true, true) : ''
    case 'seq':
      return node.c.map(emit).join('')
    case 'frac':
      return `<m:f><m:num>${emit(node.n)}</m:num><m:den>${emit(node.d)}</m:den></m:f>`
    case 'sup':
      return `<m:sSup><m:e>${emit(node.b)}</m:e><m:sup>${emit(node.e)}</m:sup></m:sSup>`
    case 'sub':
      return `<m:sSub><m:e>${emit(node.b)}</m:e><m:sub>${emit(node.u)}</m:sub></m:sSub>`
    case 'subsup':
      return `<m:sSubSup><m:e>${emit(node.b)}</m:e><m:sub>${emit(node.u)}</m:sub><m:sup>${emit(node.e)}</m:sup></m:sSubSup>`
    case 'rad': {
      if (node.deg) {
        return `<m:rad><m:deg>${emit(node.deg)}</m:deg><m:e>${emit(node.b)}</m:e></m:rad>`
      }
      return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${emit(node.b)}</m:e></m:rad>`
    }
    case 'acc':
      return `<m:acc><m:accPr><m:chr m:val="${node.ch}"/></m:accPr><m:e>${emit(node.b)}</m:e></m:acc>`
    default:
      return ''
  }
}

export function latexToOmml(src) {
  const nodes = new Parser(src).parse()
  return `<m:oMath>${nodes.map(emit).join('')}</m:oMath>`
}
