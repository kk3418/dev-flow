#!/usr/bin/env node
// Claude Code 專用：檢查 reviewer subagent 實際的工具呼叫有沒有碰到禁讀的路徑。
// exit 0 乾淨／1 有越界／2 找不到紀錄（視為未驗證）
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const opt = { workspace: [] }
for (let i = 0; i < args.length; i++) {
  const k = args[i]
  if (k === '--output-file') opt.outputFile = args[++i]
  else if (k === '--dir') opt.dir = args[++i]
  else if (k === '--since') opt.since = args[++i]
  else if (k === '--workspace') opt.workspace.push(args[++i])
  else usage(`未知參數 ${k}`)
}
if (!opt.outputFile && !opt.dir) usage('需要 --output-file 或 --dir')
if (!opt.since) usage('需要 --since <開 reviewer 前 touch 的檔>')
if (opt.workspace.length === 0) opt.workspace.push('.dev-flow/')

function usage(msg) {
  console.error(`${msg}
用法: check-isolation.mjs (--output-file <Agent 工具回傳的路徑> | --dir <subagents 目錄>) --since <時間基準檔> [--workspace <工作區路徑>]...`)
  process.exit(2)
}

const dir = opt.dir ?? path.dirname(fs.realpathSync(opt.outputFile))
const sessionDir = path.dirname(dir)
const since = fs.statSync(opt.since).mtimeMs

// 帶 prompt 或訊息的工具：內容是文字不是讀檔，不比對
const PROMPT_TOOLS = new Set(['Agent', 'Task', 'Skill', 'SendMessage', 'SubagentHandback'])
// 說明性欄位，不是實際存取的路徑或指令
const TEXT_FIELDS = new Set(['description', 'prompt', 'message'])

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const forbidden = [
  /\.claude\/(projects|plans)\b/,
  ...opt.workspace.map((w) => new RegExp(esc(w.replace(/\/+$/, '')) + '(/|\\b)')),
]
const ownSaved = sessionDir + '/tool-results/'

const strings = (v, out = []) => {
  if (typeof v === 'string') out.push(v)
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out))
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) if (!TEXT_FIELDS.has(k)) strings(x, out)
  return out
}

const files = fs
  .readdirSync(dir)
  .filter((f) => /^agent-.*\.jsonl$/.test(f))
  .map((f) => path.join(dir, f))
  .filter((f) => fs.statSync(f).mtimeMs > since)

if (files.length === 0) {
  console.log(`找不到 ${opt.since} 之後的 subagent 紀錄（${dir}）→ 未驗證`)
  process.exit(2)
}

let total = 0
for (const f of files) {
  const hits = new Set()
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    if (!line.includes('"tool_use"')) continue
    let entry
    try {
      entry = JSON.parse(line)
    } catch {
      continue
    }
    const blocks = entry?.message?.content
    if (!Array.isArray(blocks)) continue
    for (const b of blocks) {
      if (b?.type !== 'tool_use' || PROMPT_TOOLS.has(b.name)) continue
      for (const s of strings(b.input)) {
        const text = s.split(ownSaved).join('')
        const m = forbidden.map((re) => text.match(re)).find(Boolean)
        if (!m) continue
        const at = Math.max(0, m.index - 80)
        hits.add(`${b.name}: ${text.slice(at, m.index + m[0].length + 40).replace(/\s+/g, ' ')}`)
      }
    }
  }
  console.log(`== ${path.basename(f)}: ${hits.size === 0 ? '乾淨' : hits.size + ' 筆'}`)
  for (const h of hits) console.log(`   ${h}`)
  total += hits.size
}
console.log(total === 0 ? `結果：${files.length} 份紀錄，無越界` : `結果：${files.length} 份紀錄，${total} 筆疑似越界`)
process.exit(total === 0 ? 0 : 1)
