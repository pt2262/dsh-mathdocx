// 冒烟测试：不经过 Host，直接调库生成一份 docx。
import { writeDocx } from '../lib/docx.js'

const md = `# 电磁场与电磁波 复习资料（测试）

## 6.23 垂直投射

$Z_1=120\\pi\\ \\Omega$，$Z_2=\\frac{120\\pi}{\\sqrt{4}}=60\\pi$，故

$$R=\\frac{Z_2-Z_1}{Z_2+Z_1}=-\\frac{1}{3},\\quad T=\\frac{2Z_2}{Z_1+Z_2}=\\frac{2}{3}$$

- 节点 $l_{min}=n\\lambda_1/2=0.5n$ m
- 腹点 $l_{max}=\\lambda_1/4+n\\lambda_1/2$

由 $\\nabla\\times H^*=J^*+\\frac{\\partial D^*}{\\partial t}$ 与 $\\oint_S B^*\\cdot dS=0$ 可得
$\\hat{x},\\hat{y},\\hat{z}$ 与 $E^*=\\hat{z}10e^{-j\\sqrt{2}\\pi y}$，**粗体**测试。
`

const out = process.argv[2] || 'test-out.docx'
const info = writeDocx(md, out, { size: 12 })
console.log(JSON.stringify(info))
