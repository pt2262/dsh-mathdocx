import { writeDocx } from "../lib/docx.js"
const md = "# 块公式\n\n$$\nR=\\frac{Z_2-Z_1}{Z_2+Z_1}=-\\frac{1}{3}\n$$\n\n收尾一行 $\\mu$。\n"
console.log(JSON.stringify(writeDocx(md, process.argv[2], {})))
