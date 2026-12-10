#!/usr/bin/env node
// 檢查 dev-flow repo 的 skill 與文件：格式、路徑引用、產出物清單。exit 0 通過／1 有問題。
import fs from 'node:fs'
import path from 'node:path'

const root = process.argv[2] ?? process.cwd()
const skillsDir = path.join(root, '.agents/skills')
const problems = []
const report = (file, line, msg) => problems.push(`${path.relative(root, file)}${line ? ':' + line : ''}  ${msg}`)

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === '.git' || e.name === 'node_modules') return []
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : []
  })

const mdFiles = [...new Set([...walk(root), ...walk(skillsDir)])]
const skillIds = fs.readdirSync(skillsDir).filter((d) => fs.statSync(path.join(skillsDir, d)).isDirectory())

// 只有簡體才用的常見字（繁簡同形的不列）
const SIMPLIFIED =
  '这个们来时说国会对发过还进现开关问题应该实际认为么样经处让给从动务确检测试码档写读请设计记录审规则续须项杂简单验证环节标调备导输态层级仅无与当种离线异执权责阶术语义围绕创筛选择键错误报显隐删资产库'

for (const file of mdFiles) {
  const lines = fs.readFileSync(file, 'utf8').split('\n')
  let fences = 0
  let prevCols = null
  lines.forEach((line, i) => {
    if (line.trimStart().startsWith('```')) fences++
    if (line.startsWith('|')) {
      const cols = (line.match(/(?<!\\)\|/g) ?? []).length
      if (prevCols !== null && cols !== prevCols) report(file, i + 1, `表格欄數與上一列不同（${cols} vs ${prevCols}）`)
      prevCols = cols
    } else prevCols = null
    const bad = [...line].filter((ch) => SIMPLIFIED.includes(ch))
    if (bad.length) report(file, i + 1, `疑似簡體字：${[...new Set(bad)].join('')}`)
    for (const m of line.matchAll(/\.agents\/skills\/[A-Za-z0-9_\-./]+/g)) {
      const ref = m[0].replace(/[.,/]+$/, '')
      if (!ref.includes('<') && !fs.existsSync(path.join(root, ref))) report(file, i + 1, `路徑不存在：${ref}`)
    }
  })
  if (fences % 2) report(file, 0, 'code fence 沒有成對')
}

for (const id of skillIds) {
  const dir = path.join(skillsDir, id)
  const file = path.join(dir, 'SKILL.md')
  if (!fs.existsSync(file)) {
    report(dir, 0, '缺少 SKILL.md')
    continue
  }
  const text = fs.readFileSync(file, 'utf8')
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!fm) {
    report(file, 1, '缺少 frontmatter')
    continue
  }
  const name = fm[1].match(/^name:\s*["']?([^"'\n]+)["']?\s*$/m)?.[1]
  const desc = fm[1].match(/^description:\s*(.+)$/m)?.[1]
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) report(file, 1, `資料夾名不是 lowercase kebab-case：${id}`)
  if (name !== id) report(file, 1, `frontmatter name（${name ?? '無'}）與資料夾名（${id}）不同`)
  if (!desc || desc.replace(/["']/g, '').trim().length < 10) report(file, 1, 'frontmatter description 缺少或太短')
  // skill 內相對路徑引用（scripts/、references/）
  text.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/`((?:\.\.\/[a-z0-9-]+\/)?(?:scripts|references)\/[A-Za-z0-9_\-./]+)`/g))
      if (!fs.existsSync(path.join(dir, m[1]))) report(file, i + 1, `路徑不存在：${m[1]}`)
  })
}

// 產出物清單：三處一致，且每個檔至少被一個階段 skill 提到
const treeOf = (file) => {
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  const block = text.match(/\.dev-flow\/<TASK-ID>\/\n([\s\S]*?)```/)?.[1] ?? ''
  return [...block.matchAll(/[├└]── ([a-z-]+\.md)/g)].map((m) => m[1]).sort()
}
const treeFiles = ['AGENTS.md', 'README.md', '.agents/skills/dev-flow/SKILL.md'].map((f) => path.join(root, f))
const [base, ...others] = treeFiles.map(treeOf)
if (base.length === 0) report(treeFiles[0], 0, '找不到產出物清單')
others.forEach((t, i) => {
  if (t.join() !== base.join()) report(treeFiles[i + 1], 0, `產出物清單與 AGENTS.md 不同：${t.join(', ')} vs ${base.join(', ')}`)
})
const stageText = skillIds
  .filter((id) => id !== 'dev-flow' && id !== 'skill-authoring')
  .map((id) => fs.readFileSync(path.join(skillsDir, id, 'SKILL.md'), 'utf8'))
  .join('\n')
for (const f of base) if (!stageText.includes(f)) report(treeFiles[0], 0, `產出物 ${f} 沒有任何階段 skill 提到（誰寫它？）`)

if (problems.length) {
  console.log(problems.join('\n'))
  console.log(`\n${problems.length} 個問題`)
  process.exit(1)
}
console.log(`通過：${mdFiles.length} 份文件、${skillIds.length} 個 skill`)
