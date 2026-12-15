/**
 * Manual Codex -> DSH GPT model sync.
 *
 * Reads the local Codex client's own model cache, keeps the models Codex shows in its
 * picker, and materializes a DSH `llm-pi-ai` profile block for `openai-codex`.
 * Nothing here runs on a timer or at startup: callers explicitly inspect or apply.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'

export const MARKER_START = '# >>> dsh-codex-model-sync >>>'
export const MARKER_END = '# <<< dsh-codex-model-sync <<<'

const ALLOWED_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
const PROFILE_ID = 'llm-pi-ai'
const PROVIDER_ID = 'openai-codex'

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeNewlines(text) {
  return text.replace(/\r\n/g, '\n')
}

function canonicalBlock(text) {
  return normalizeNewlines(text).replace(/\s+$/, '')
}

/**
 * Model entries in a managed block, normalized into order-independent chunks.
 * Codex's two clients sometimes assign slightly different priority orders to the
 * same visible set; that is presentation, not a model update. Comparing the
 * model chunks this way keeps a pure reorder from being reported as outdated.
 */
function modelChunks(text) {
  const chunks = []
  let current = null
  for (const rawLine of normalizeNewlines(text).split('\n')) {
    const line = rawLine.replace(/\s+$/, '')
    if (/^ {10}- id: /.test(line)) {
      if (current !== null) chunks.push(current.join('\n'))
      current = [line]
      continue
    }
    if (current === null) continue
    if (/^ {12}\S/.test(line)) {
      current.push(line)
    } else if (line.trim() !== '') {
      chunks.push(current.join('\n'))
      current = null
    }
  }
  if (current !== null) chunks.push(current.join('\n'))
  return chunks.sort()
}

function sameModels(left, right) {
  const a = modelChunks(left)
  const b = modelChunks(right)
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function homeDir(env = process.env) {
  return env.USERPROFILE || env.HOME || os.homedir()
}

/**
 * The desktop profile's patch file for the running DSH. DSH_PROFILE_DIR is set by a
 * profile-launched Host; the fallback mirrors DSH's default desktop location.
 */
export function defaultProfilePatchPath(env = process.env) {
  if (env.DSH_PROFILE_DIR) return path.join(env.DSH_PROFILE_DIR, 'cordis.patch.yml')
  const dshHome = env.DSH_HOME || path.join(homeDir(env), '.dsh')
  return path.join(dshHome, 'profiles', env.DSH_PROFILE || 'desktop', 'cordis.patch.yml')
}

function field(object, names) {
  if (object === null || typeof object !== 'object') return undefined
  for (const name of names) {
    if (Object.prototype.hasOwnProperty.call(object, name) && object[name] !== null && object[name] !== undefined) {
      return object[name]
    }
  }
  return undefined
}

function positiveInteger(value) {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return value
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value)
    if (Number.isSafeInteger(parsed) && parsed > 0) return parsed
  }
  return undefined
}

function quoteYaml(value) {
  const escaped = String(value)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
  return `"${escaped}"`
}

/**
 * Read the freshest readable Codex model cache. Codex writes a CLI cache
 * (`models_cache.json`) and a desktop cache (`models_cache.codex_work_desktop.json`);
 * both carry the same visible model set in practice. Choosing the newest fetched_at
 * means whichever Codex client refreshed last is the source for the picker preview.
 */
export function readCodexCache(env = process.env) {
  const codexHome = env.CODEX_HOME || path.join(homeDir(env), '.codex')
  const candidates = [
    path.join(codexHome, 'models_cache.json'),
    path.join(codexHome, 'models_cache.codex_work_desktop.json'),
  ]
  let best
  const problems = []
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue
    try {
      const data = JSON.parse(fs.readFileSync(file, 'utf8'))
      const models = Array.isArray(data?.models) ? data.models : []
      if (models.length === 0) continue
      const rawFetched = field(data, ['fetched_at', 'fetchedAt'])
      let fetchedAt = typeof rawFetched === 'string' ? Date.parse(rawFetched) : NaN
      if (!Number.isFinite(fetchedAt)) fetchedAt = fs.statSync(file).mtimeMs
      if (!best || fetchedAt > best.fetchedAt) {
        best = {
          file,
          data,
          models,
          fetchedAt,
          clientVersion: String(field(data, ['client_version', 'clientVersion']) ?? 'unknown'),
        }
      }
    } catch (error) {
      problems.push(`${path.basename(file)}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  if (!best) {
    const suffix = problems.length > 0 ? ` (${problems.join('; ')})` : ''
    throw new Error(`找不到可读取的 Codex 模型缓存。请先打开一次 Codex（CLI 或桌面版），让它刷新模型列表后再试。${suffix}`)
  }
  return best
}

function normalizeCodexModels(cache) {
  const rows = []
  let index = 0
  for (const raw of cache.models) {
    index += 1
    if (!raw || typeof raw !== 'object') continue

    const visibility = field(raw, ['visibility'])
    if (typeof visibility === 'string' && visibility.length > 0 && visibility !== 'list') continue
    const supported = field(raw, ['supported_in_api', 'supportedInApi'])
    if (supported === false) continue

    const id = String(field(raw, ['slug', 'id', 'model']) ?? '').trim()
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) continue

    const name = String(field(raw, ['display_name', 'displayName', 'title', 'name']) ?? id).trim() || id
    const contextWindow = positiveInteger(field(raw, ['context_window', 'contextWindow']))
    const maxTokens = positiveInteger(field(raw, ['max_output_tokens', 'maxOutputTokens']))

    const inputRaw = field(raw, ['input_modalities', 'inputModalities'])
    const haveInput = new Set()
    for (const value of Array.isArray(inputRaw) ? inputRaw : []) {
      const normalized = String(value).trim().toLowerCase()
      if (normalized === 'text' || normalized === 'image') haveInput.add(normalized)
    }
    const input = []
    if (haveInput.has('text')) input.push('text')
    if (haveInput.has('image')) input.push('image')

    const levelsRaw = field(raw, ['supported_reasoning_levels', 'supportedReasoningLevels', 'reasoning_levels', 'reasoningLevels'])
    const haveEffort = new Set()
    for (const level of Array.isArray(levelsRaw) ? levelsRaw : []) {
      let effort
      if (typeof level === 'string') effort = level
      else effort = field(level, ['effort', 'level', 'id'])
      if (typeof effort === 'string' && effort.trim().length > 0) haveEffort.add(effort.trim().toLowerCase())
    }
    const efforts = ALLOWED_EFFORTS.filter(level => haveEffort.has(level))

    const priorityRaw = field(raw, ['priority'])
    const priority = Number.isFinite(Number(priorityRaw)) ? Number(priorityRaw) : Number.MAX_SAFE_INTEGER

    rows.push({ index, priority, id, name, contextWindow, maxTokens, input, efforts })
  }

  rows.sort((a, b) => (a.priority - b.priority) || (a.index - b.index))
  return rows.map(({ index: _index, priority: _priority, ...model }) => model)
}

/**
 * Materialize the marked YAML block for the current Codex visible model list.
 * Returns both the text to write and client-facing model metadata.
 */
export function generateSyncBlock(cache) {
  const models = normalizeCodexModels(cache)
  if (models.length === 0) {
    throw new Error('Codex 缓存里没有找到 visibility=list 且受支持的模型，未改动 DSH 配置。')
  }

  const lines = [
    MARKER_START,
    '# Managed by the local DSH plugin dsh-codex-model-sync.',
    '# Settings → GPT 模型同步 → 检查 Codex 最新模型 → 确认同步.',
    '# Manual refresh only: no scheduled task, no startup entry, no background polling.',
    '# This profile-layer override takes over the list of ChatGPT Link (dsh-gpt-link 0.2.0),',
    '# which ships only 7 hard-coded models. Source: Codex model cache, visibility=list',
    '# and supported_in_api=true. Do not edit inside this block: the plugin regenerates it.',
    `- id: ${PROFILE_ID}`,
    '  name: "@deepseek-ai/dsh-llm-pi-ai"',
    '  config:',
    '    providers:',
    `      ${PROVIDER_ID}:`,
    '        reasoning: low',
    '        models:',
  ]

  for (const model of models) {
    lines.push(`          - id: ${model.id}`)
    lines.push(`            name: ${quoteYaml(model.name)}`)
    if (model.contextWindow !== undefined) lines.push(`            contextWindow: ${model.contextWindow}`)
    if (model.maxTokens !== undefined) lines.push(`            maxTokens: ${model.maxTokens}`)
    if (model.input.length > 0) lines.push(`            input: [${model.input.join(', ')}]`)
    if (model.efforts.length > 0) {
      const pairs = model.efforts.map(level => `${level}: ${level}`).join(', ')
      lines.push(`            reasoningEfforts: { ${pairs} }`)
    }
  }
  lines.push(MARKER_END)

  const text = lines.join('\n') + '\n'
  const idCount = (text.match(/^          - id: /gm) ?? []).length
  if (idCount !== models.length) throw new Error('内部校验失败：生成模型数量与条目数量不一致，未改动 DSH 配置。')
  return { text, models }
}

/**
 * Locate the plugin-managed block between its markers. Returns null when the block has
 * not been written yet; throws when markers are duplicated or incomplete.
 */
export function extractSyncBlock(text) {
  const lines = text.split(/\r?\n/)
  const startIndexes = []
  const endIndexes = []
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === MARKER_START) startIndexes.push(i)
    if (lines[i] === MARKER_END) endIndexes.push(i)
  }
  if (startIndexes.length === 0 && endIndexes.length === 0) return null
  if (startIndexes.length !== 1 || endIndexes.length !== 1 || startIndexes[0] > endIndexes[0]) {
    throw new Error('DSH 配置中的同步标记重复、不成对或顺序错误，为安全起见未修改配置。')
  }

  const startLine = startIndexes[0]
  const endLine = endIndexes[0]
  const pattern = new RegExp(`^${escapeRegExp(MARKER_START)}\\r?\\n[\\s\\S]*?^${escapeRegExp(MARKER_END)}\\r?(?:\\n|$)`, 'm')
  const normalized = normalizeNewlines(text)
  const match = pattern.exec(normalized)
  if (!match) throw new Error('DSH 配置中的同步区块无法定位，未修改配置。')

  const blockText = match[0]
  const ids = []
  const idPattern = /^\s+- id:\s*([A-Za-z0-9][A-Za-z0-9._-]*)\s*$/gm
  let found
  while ((found = idPattern.exec(blockText)) !== null) {
    if (!ids.includes(found[1])) ids.push(found[1])
  }
  return { start: match.index, end: match.index + blockText.length, text: blockText, ids, startLine, endLine }
}

function readProfile(profilePatch) {
  if (!fs.existsSync(profilePatch)) throw new Error(`找不到 DSH profile 配置：${profilePatch}`)
  return fs.readFileSync(profilePatch, 'utf8')
}

function backupDirFor(profilePatch) {
  return path.resolve(path.dirname(profilePatch), '..', '..', 'backups', 'codex-model-sync')
}

function writeLog(profilePatch, message) {
  try {
    const dir = backupDirFor(profilePatch)
    fs.mkdirSync(dir, { recursive: true })
    fs.appendFileSync(path.join(dir, 'sync.log'), `[${new Date().toISOString()}] ${message}\n`, 'utf8')
  } catch { /* logging never blocks the action */ }
}

function stateFrom(profilePatch, cache, generated, oldText) {
  const block = extractSyncBlock(oldText)
  const current = block ? block.ids : []
  const nextIds = generated.models.map(model => model.id)
  const currentSet = new Set(current)
  const nextSet = new Set(nextIds)
  const added = nextIds.filter(id => !currentSet.has(id))
  const removed = current.filter(id => !nextSet.has(id))
  const changed = block === null
    ? true
    : !sameModels(block.text, generated.text)
  const ageHours = Math.max(0, (Date.now() - cache.fetchedAt) / 3_600_000)

  return {
    ok: true,
    changed,
    status: changed ? 'outdated' : 'up-to-date',
    metadataOnly: changed && added.length === 0 && removed.length === 0,
    current,
    added,
    removed,
    models: generated.models,
    cache: {
      file: path.basename(cache.file),
      clientVersion: cache.clientVersion,
      fetchedAt: cache.fetchedAt,
      ageHours,
      stale: ageHours > 24,
    },
    profilePatch,
    checkedAt: Date.now(),
  }
}

/** Read-only check: compares Codex's current visible models with the DSH profile block. */
export function inspectSync(options = {}) {
  const env = options.env ?? process.env
  const profilePatch = options.profilePatch ?? defaultProfilePatchPath(env)
  const cache = readCodexCache(env)
  const generated = generateSyncBlock(cache)
  const oldText = readProfile(profilePatch)
  return stateFrom(profilePatch, cache, generated, oldText)
}

/**
 * Apply the Codex visible models to the DSH profile patch. Writes only when the managed
 * block actually changes; makes a timestamped backup and writes atomically through a
 * sibling temp file. The caller is the user's explicit confirmation in the settings UI.
 */
export function applySync(options = {}) {
  const env = options.env ?? process.env
  const profilePatch = options.profilePatch ?? defaultProfilePatchPath(env)
  const cache = readCodexCache(env)
  const generated = generateSyncBlock(cache)
  const oldText = normalizeNewlines(readProfile(profilePatch))
  const block = extractSyncBlock(oldText)

  let nextText
  if (block !== null) {
    nextText = oldText.slice(0, block.start) + generated.text + oldText.slice(block.end)
  } else {
    if (/^\s*-\s+id:\s*llm-pi-ai\s*$/m.test(oldText)) {
      throw new Error('DSH 配置里已有 llm-pi-ai 条目但没有同步标记；为避免覆盖手写配置，本次未改动。')
    }
    nextText = oldText.replace(/\s+$/, '') + '\n\n' + generated.text
  }

  if (block !== null && sameModels(block.text, generated.text)) {
    return { ...stateFrom(profilePatch, cache, generated, oldText), applied: false, changedBefore: false }
  }

  const backupDir = backupDirFor(profilePatch)
  fs.mkdirSync(backupDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[-:.]/g, '')
  const backupPath = path.join(backupDir, `cordis.patch.yml.${stamp}.bak`)
  fs.copyFileSync(profilePatch, backupPath)

  const tempPath = path.join(
    path.dirname(profilePatch),
    `.cordis.patch.yml.sync-${process.pid}-${randomBytes(6).toString('hex')}.tmp`,
  )
  try {
    fs.writeFileSync(tempPath, nextText, 'utf8')
    try {
      fs.renameSync(tempPath, profilePatch)
    } catch (error) {
      try { fs.unlinkSync(tempPath) } catch { /* already gone */ }
      throw error
    }
  } catch (error) {
    try { fs.unlinkSync(tempPath) } catch { /* not created */ }
    throw new Error(`写入 DSH 配置失败：${error instanceof Error ? error.message : String(error)}。原配置备份在 ${backupPath}`)
  }

  const check = fs.readFileSync(profilePatch, 'utf8')
  if (canonicalBlock(check) !== canonicalBlock(nextText)) {
    throw new Error(`写入后校验失败；原配置备份在 ${backupPath}`)
  }

  try {
    const backups = fs.readdirSync(backupDir)
      .filter(name => /^cordis\.patch\.yml\..+\.bak$/.test(name))
      .map(name => ({ name, mtime: fs.statSync(path.join(backupDir, name)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime)
    for (const old of backups.slice(30)) {
      try { fs.unlinkSync(path.join(backupDir, old.name)) } catch { /* best effort */ }
    }
  } catch { /* retention is best effort */ }

  writeLog(profilePatch, `OK models=${generated.models.length} source=${cache.file} client=${cache.clientVersion}`)
  const state = stateFrom(profilePatch, cache, generated, check)
  return { ...state, applied: true, changedBefore: true }
}
