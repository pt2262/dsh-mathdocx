// 边界样本：嵌套分式、n 次根、多字符上下标、\\left..\\right、函数名、帽子
import { writeDocx } from '../lib/docx.js'

const md = `# 边界样本

嵌套：$$S_c=\\frac{1}{2}\\mathrm{Re}\\left[\\frac{E_m^2}{Z}\\right]=\\frac{E_m^{2}}{2Z}$$

三次根 $\\sqrt[3]{\\frac{\\mu}{\\varepsilon}}$，多重下标 $\\varepsilon_{r1}=4$，$\\mu_{r}=1$。

帽子与矢量：$\\hat{x}\\times\\hat{y}=\\hat{z}$，$\\bar{E}$，$\\vec{v}$。

函数：$\\sin(\\omega t-kz+\\varphi_x)$，$\\arctan\\frac{E_y}{E_x}$。

积分：$\\oint_l H^*\\cdot dl=\\int_S\\left(J^*+\\frac{\\partial D^*}{\\partial t}\\right)\\cdot dS$

长式：$$H^*_1=\\hat{y}\\frac{10}{120\\pi}\\left(e^{-j2\\pi z}+\\frac{1}{3}e^{j2\\pi z}\\right)\\ \\mathrm{A/m}$$

未知宏：$\\foo{bar}$ 按名字直出。
`

const info = writeDocx(md, process.argv[2] || 'edge.docx', {})
console.log(JSON.stringify(info))
