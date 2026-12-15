window.__ModuleLoader__.load({
  id: 'dsh-codex-model-sync',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-codex-model-sync'
    const ROUTE = '/api/codex-model-sync'
    const syncResolvedListeners = new Set()

    function notifySyncResolved() {
      for (const listener of syncResolvedListeners) {
        try { listener() } catch { /* a listener never breaks the sync */ }
      }
    }

    const copy = {
      zh: {
        nav: 'GPT 模型同步',
        title: 'GPT 模型同步',
        intro: '在 DSH 里把 ChatGPT Link 的 GPT 模型列表同步到本机 Codex 的最新列表。打开 DSH 会自动检查一次，只有你确认后才会写入。',
        idleTitle: '检查更新',
        idleText: '打开 DSH 时已自动检查过一次。也可以在这里随时手动重新检查；先看预览，确认后才会写入 DSH。',
        check: '检查 Codex 最新模型',
        checking: '正在检查…',
        checkingTitle: '正在检查 Codex 模型',
        checkingText: '正在读取本机 Codex 的模型缓存，不会修改 DSH 配置。',
        recheck: '重新检查',
        apply: '确认同步',
        applying: '正在同步…',
        applyingTitle: '正在写入 DSH 配置',
        applyingText: '正在更新 ChatGPT Link 的模型列表。',
        uptodateTitle: '已是最新',
        uptodateText: 'DSH 的 GPT 模型列表与 Codex 当前可见模型一致。',
        outdatedTitle: '发现可用更新',
        outdatedText: '确认后会把下面的 Codex 可见模型写入 DSH 的 ChatGPT Link 路由。',
        appliedTitle: '已同步到 DSH',
        appliedText: '模型列表已写入。DSH 会热重载，通常无需重启即可在模型选择器里看到。',
        alreadyTitle: '已是最新',
        alreadyText: 'DSH 配置没有变化，无需写入。',
        errorTitle: '同步失败',
        errorText: '出错了：{message}',
        retry: '重试',
        addedLine: '将新增：{names}',
        removedLine: '将移除：{names}',
        metadataLine: '已有模型的名称、上下文窗口或推理档位有更新。',
        sourceLine: '来源：Codex {version} · 缓存获取于 {time}',
        staleLine: '这份 Codex 缓存已约 {hours} 小时未刷新。先打开或使用一次 Codex，再回来检查。',
        codexTitle: 'Codex 当前可见模型',
        modelsCount: '{n} 个模型',
        badgeNew: '新增',
        toastTitle: 'GPT 模型有更新',
        toastText: 'Codex 的模型列表有变化。确认后才会写入 DSH；不确认不会改动。',
        toastLater: '稍后',
        toastClose: '关闭',
        toastApplyingTitle: '正在同步 GPT 模型…',
        toastApplyingText: '正在写入 ChatGPT Link 的模型列表。',
        toastAppliedTitle: '已同步到 DSH',
        toastAppliedText: 'GPT 模型列表已更新，无需重启。',
        toastErrorTitle: '同步失败',
        toastErrorText: '出错了：{message}',
      },
      en: {
        nav: 'GPT model sync',
        title: 'GPT model sync',
        intro: 'Sync ChatGPT Link\'s GPT model list in DSH with the models the local Codex client currently shows. DSH checks once when it opens; nothing is written until you confirm.',
        idleTitle: 'Check for updates',
        idleText: 'DSH checked once when it opened. You can check again here at any time; review the preview and only confirm to write to DSH.',
        check: 'Check latest Codex models',
        checking: 'Checking…',
        checkingTitle: 'Checking Codex models',
        checkingText: 'Reading the local Codex model cache; DSH configuration is not being changed.',
        recheck: 'Check again',
        apply: 'Confirm sync',
        applying: 'Syncing…',
        applyingTitle: 'Writing DSH configuration',
        applyingText: 'Updating the model list for ChatGPT Link.',
        uptodateTitle: 'Up to date',
        uptodateText: 'DSH\'s GPT model list matches the models Codex currently shows.',
        outdatedTitle: 'Update available',
        outdatedText: 'Confirm to write the Codex-visible models below into DSH\'s ChatGPT Link route.',
        appliedTitle: 'Synced to DSH',
        appliedText: 'The model list was written. DSH hot-reloads it, so it is normally visible in the model picker without a restart.',
        alreadyTitle: 'Already up to date',
        alreadyText: 'The DSH configuration did not change; nothing needed to be written.',
        errorTitle: 'Sync failed',
        errorText: 'Something went wrong: {message}',
        retry: 'Try again',
        addedLine: 'To add: {names}',
        removedLine: 'To remove: {names}',
        metadataLine: 'Existing models also have updated names, context windows, or reasoning levels.',
        sourceLine: 'Source: Codex {version} · cache fetched {time}',
        staleLine: 'This Codex cache has not refreshed for about {hours} hours. Open or use Codex once, then check again.',
        codexTitle: 'Models Codex currently shows',
        modelsCount: '{n} models',
        badgeNew: 'New',
        toastTitle: 'GPT model update available',
        toastText: 'Codex\'s model list changed. Nothing is written to DSH until you confirm.',
        toastLater: 'Later',
        toastClose: 'Close',
        toastApplyingTitle: 'Syncing GPT models…',
        toastApplyingText: 'Writing the model list to ChatGPT Link.',
        toastAppliedTitle: 'Synced to DSH',
        toastAppliedText: 'The GPT model list was updated. No restart needed.',
        toastErrorTitle: 'Sync failed',
        toastErrorText: 'Something went wrong: {message}',
      },
    }

    const css = `
.cxms{width:100%;max-width:760px;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:14px;font-size:14px;line-height:22px}
.cxms *{box-sizing:border-box}
.cxms-heading{margin:0;font-size:18px;font-weight:600;line-height:26px}
.cxms-intro{margin:-6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px}
.cxms-card{border:.5px solid var(--dsw-alias-settings-card-stroke);border-radius:var(--dsw-radius-xl);background:var(--dsw-alias-settings-card-fill);display:flex;flex-direction:column;min-width:0;overflow:hidden}
.cxms-row{display:flex;align-items:center;gap:12px;padding:14px;min-width:0}
.cxms-dot{width:8px;height:8px;border-radius:50%;flex:none;background:var(--dsw-alias-label-tertiary)}
.cxms-dot[data-tone="ok"]{background:var(--dsw-alias-state-success-primary)}
.cxms-dot[data-tone="warn"]{background:var(--dsw-alias-state-warn-primary)}
.cxms-dot[data-tone="busy"]{background:var(--dsw-alias-state-business-primary);animation:cxms-pulse 1.2s ease-in-out infinite}
.cxms-dot[data-tone="error"]{background:var(--dsw-alias-state-error-primary)}
@keyframes cxms-pulse{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.cxms-dot[data-tone="busy"]{animation:none}}
.cxms-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.cxms-title{font-size:14px;font-weight:500;line-height:20px;min-width:0}
.cxms-desc{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.cxms-end{flex:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.cxms-btn{height:32px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l3);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;padding:0 12px;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
.cxms-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.cxms-btn:disabled{opacity:.5;cursor:default}
.cxms-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color);outline-offset:2px}
.cxms-btn[data-kind="primary"]{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);border-color:transparent;font-weight:500}
.cxms-btn[data-kind="primary"]:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-button-primary-fill))}
.cxms-sub{border-top:.5px solid var(--dsw-alias-border-l2);padding:12px 14px;display:flex;flex-direction:column;gap:10px;min-width:0}
.cxms-meta{margin:0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.cxms-note{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.cxms-note[data-tone="warn"]{border-radius:var(--dsw-radius-md);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);color:var(--dsw-alias-state-warn-primary);padding:8px 10px}
.cxms-note[data-tone="error"]{border-radius:var(--dsw-radius-md);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent);color:var(--dsw-alias-state-error-primary);padding:8px 10px}
.cxms-list-head{display:flex;align-items:baseline;gap:8px;min-width:0}
.cxms-list-title{font-size:13px;font-weight:500;line-height:20px}
.cxms-list-count{margin-left:auto;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;white-space:nowrap}
.cxms-list{list-style:none;margin:0;padding:0;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;overflow:hidden}
.cxms-item{display:flex;align-items:center;gap:8px;min-width:0;padding:8px 10px}
.cxms-item+.cxms-item{border-top:.5px solid var(--dsw-alias-border-l2)}
.cxms-item-name{font-size:13px;font-weight:500;line-height:20px;white-space:nowrap}
.cxms-item-id{color:var(--dsw-alias-label-tertiary);font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;line-height:18px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cxms-chip{margin-left:auto;flex:none;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);padding:0 6px;font-size:12px;line-height:18px}
.cxms-chip[data-tone="ok"]{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);color:var(--dsw-alias-state-success-primary)}
.cxms-prompt{position:fixed;top:calc(var(--dsh-frame-overlay-top,32px) + 12px);right:24px;z-index:30;pointer-events:auto;width:min(400px,calc(100vw - 32px));box-sizing:border-box;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.cxms-prompt-card{border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-overlay);box-shadow:var(--dsw-shadow-lv3);padding:14px;display:flex;flex-direction:column;gap:10px}
.cxms-prompt-head{display:flex;align-items:flex-start;gap:10px}
.cxms-prompt-icon{flex:none;margin-top:3px;color:var(--dsw-alias-state-warn-primary);display:inline-flex}
.cxms-prompt-icon[data-tone="ok"]{color:var(--dsw-alias-state-success-primary)}
.cxms-prompt-icon[data-tone="busy"]{color:var(--dsw-alias-state-business-primary);animation:cxms-pulse 1.2s ease-in-out infinite}
.cxms-prompt-icon[data-tone="error"]{color:var(--dsw-alias-state-error-primary)}
.cxms-prompt-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.cxms-prompt-title{font-size:14px;font-weight:600;line-height:20px}
.cxms-prompt-desc{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.cxms-prompt-notes{display:flex;flex-direction:column;gap:4px;margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.cxms-prompt-notes p{margin:0}
.cxms-prompt-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}
@media (prefers-reduced-motion:reduce){.cxms-prompt-icon[data-tone="busy"]{animation:none}}
`

    function text(t, key, vars) {
      let value = t(key)
      if (vars) {
        for (const name of Object.keys(vars)) value = value.split(`{${name}}`).join(vars[name])
      }
      return value
    }

    function formatTime(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms)) return ''
      return new Date(ms).toLocaleString(undefined, { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    }

    async function requestJson(method, body) {
      const headers = { accept: 'application/json' }
      const init = { method, cache: 'no-store', credentials: 'same-origin', headers }
      if (body !== undefined) {
        headers['content-type'] = 'application/json'
        init.body = JSON.stringify(body)
      }
      let response
      try {
        response = await fetch(ROUTE, init)
      } catch (error) {
        throw new Error(error instanceof Error ? error.message : String(error))
      }
      let payload = null
      try { payload = await response.json() } catch { /* the fallback below reports the status */ }
      if (!payload || typeof payload !== 'object') throw new Error(`HTTP ${response.status}`)
      if (!response.ok || payload.ok === false) throw new Error(payload.error || `HTTP ${response.status}`)
      return payload
    }

    const RefreshGlyph = h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
      h('path', { d: 'M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }))

    function ModelSyncSection({ t }) {
      const [phase, setPhase] = React.useState('idle')
      const [data, setData] = React.useState(null)
      const [error, setError] = React.useState('')

      const check = React.useCallback(async () => {
        setPhase('checking')
        setError('')
        setData(null)
        try {
          const next = await requestJson('GET')
          setData(next)
          setPhase('checked')
          if (!next.changed) notifySyncResolved()
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
          setPhase('error')
        }
      }, [])

      const apply = React.useCallback(async () => {
        setPhase('applying')
        setError('')
        try {
          const next = await requestJson('POST', { action: 'apply' })
          setData(next)
          setPhase('applied')
          notifySyncResolved()
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
          setPhase('error')
        }
      }, [])

      let title
      let desc
      let tone
      if (phase === 'idle') {
        title = text(t, 'idleTitle')
        desc = text(t, 'idleText')
      } else if (phase === 'checking') {
        title = text(t, 'checkingTitle')
        desc = text(t, 'checkingText')
        tone = 'busy'
      } else if (phase === 'applying') {
        title = text(t, 'applyingTitle')
        desc = text(t, 'applyingText')
        tone = 'busy'
      } else if (phase === 'error') {
        title = text(t, 'errorTitle')
        desc = text(t, 'errorText', { message: error || 'Unknown error' })
        tone = 'error'
      } else if (phase === 'applied') {
        if (data && data.applied === false) {
          title = text(t, 'alreadyTitle')
          desc = text(t, 'alreadyText')
        } else {
          title = text(t, 'appliedTitle')
          desc = text(t, 'appliedText')
        }
        tone = 'ok'
      } else if (data && data.changed) {
        title = text(t, 'outdatedTitle')
        desc = text(t, 'outdatedText')
        tone = 'warn'
      } else {
        title = text(t, 'uptodateTitle')
        desc = text(t, 'uptodateText')
        tone = 'ok'
      }

      const busy = phase === 'checking' || phase === 'applying'
      const buttons = []
      if (busy) {
        buttons.push(h('button', { key: 'busy', type: 'button', className: 'cxms-btn', disabled: true },
          RefreshGlyph, text(t, phase === 'checking' ? 'checking' : 'applying')))
      } else if (phase === 'checked' && data && data.changed) {
        buttons.push(h('button', {
          key: 'apply', type: 'button', className: 'cxms-btn', 'data-kind': 'primary',
          onClick: () => { void apply() },
        }, text(t, 'apply')))
        buttons.push(h('button', {
          key: 'recheck', type: 'button', className: 'cxms-btn',
          onClick: () => { void check() },
        }, text(t, 'recheck')))
      } else if (phase === 'idle' || phase === 'error') {
        buttons.push(h('button', {
          key: 'check', type: 'button', className: 'cxms-btn', 'data-kind': 'primary',
          onClick: () => { void check() },
        }, RefreshGlyph, text(t, phase === 'error' ? 'retry' : 'check')))
      } else {
        buttons.push(h('button', {
          key: 'recheck', type: 'button', className: 'cxms-btn',
          onClick: () => { void check() },
        }, RefreshGlyph, text(t, 'recheck')))
      }

      const subchildren = []
      if (data && (phase === 'checked' || phase === 'applied')) {
        if (phase === 'checked' && data.changed) {
          if (Array.isArray(data.added) && data.added.length > 0) {
            subchildren.push(h('p', { key: 'added', className: 'cxms-note' }, text(t, 'addedLine', { names: data.added.join('、') })))
          }
          if (Array.isArray(data.removed) && data.removed.length > 0) {
            subchildren.push(h('p', { key: 'removed', className: 'cxms-note' }, text(t, 'removedLine', { names: data.removed.join('、') })))
          }
          if (data.metadataOnly) {
            subchildren.push(h('p', { key: 'metadata', className: 'cxms-note' }, text(t, 'metadataLine')))
          }
        }
        subchildren.push(h('p', { key: 'source', className: 'cxms-meta' },
          text(t, 'sourceLine', { version: data.cache.clientVersion, time: formatTime(data.cache.fetchedAt) })))
        if (data.cache.stale) {
          subchildren.push(h('p', { key: 'stale', className: 'cxms-note', 'data-tone': 'warn' },
            text(t, 'staleLine', { hours: String(Math.round(data.cache.ageHours)) })))
        }
        if (Array.isArray(data.models)) {
          const addedSet = new Set(Array.isArray(data.added) ? data.added : [])
          subchildren.push(h('div', { key: 'list-head', className: 'cxms-list-head' },
            h('span', { className: 'cxms-list-title' }, text(t, 'codexTitle')),
            h('span', { className: 'cxms-list-count' }, text(t, 'modelsCount', { n: String(data.models.length) }))))
          subchildren.push(h('ul', { key: 'models', className: 'cxms-list' }, data.models.map(model => h('li', {
            key: model.id, className: 'cxms-item',
          },
            h('span', { className: 'cxms-item-name' }, model.name),
            h('span', { className: 'cxms-item-id' }, model.id),
            phase === 'checked' && addedSet.has(model.id)
              ? h('span', { className: 'cxms-chip', 'data-tone': 'ok' }, text(t, 'badgeNew'))
              : null,
          ))))
        }
      }

      return h('div', { className: 'cxms' },
        h('style', null, css),
        h('h2', { className: 'cxms-heading' }, text(t, 'title')),
        h('p', { className: 'cxms-intro' }, text(t, 'intro')),
        h('section', { className: 'cxms-card', 'aria-label': text(t, 'title'), 'aria-live': 'polite' },
          h('div', { className: 'cxms-row' },
            h('span', { className: 'cxms-dot', 'data-tone': tone, 'aria-hidden': true }),
            h('div', { className: 'cxms-main' },
              h('div', { className: 'cxms-title' }, title),
              h('div', { className: 'cxms-desc' }, desc)),
            h('div', { className: 'cxms-end' }, buttons)),
          subchildren.length > 0 ? h('div', { className: 'cxms-sub' }, subchildren) : null))
    }

    /**
     * One read-only check when this page opens. A difference shows a small prompt
     * until the user either confirms (write) or postpones (no write). Nothing here
     * polls, and no write happens without the confirm button.
     */
    function AutoUpdatePrompt({ t }) {
      const [phase, setPhase] = React.useState('idle')
      const [data, setData] = React.useState(null)
      const [error, setError] = React.useState('')

      React.useEffect(() => {
        let cancelled = false
        let timer
        const attempt = async (retriesLeft) => {
          try {
            const next = await requestJson('GET')
            if (cancelled) return
            if (next.changed) {
              setData(next)
              setPhase('available')
            }
          } catch (err) {
            if (!cancelled && retriesLeft > 0) {
              timer = setTimeout(() => { void attempt(retriesLeft - 1) }, 2500)
            }
          }
        }
        timer = setTimeout(() => { void attempt(1) }, 900)
        return () => {
          cancelled = true
          if (timer) clearTimeout(timer)
        }
      }, [])

      React.useEffect(() => {
        const onResolved = () => {
          setPhase((current) => (current === 'available' || current === 'error') ? 'dismissed' : current)
        }
        syncResolvedListeners.add(onResolved)
        return () => { syncResolvedListeners.delete(onResolved) }
      }, [])

      React.useEffect(() => {
        if (phase !== 'applied') return undefined
        const timer = setTimeout(() => setPhase('dismissed'), 4500)
        return () => clearTimeout(timer)
      }, [phase])

      const confirm = React.useCallback(async () => {
        setPhase('applying')
        setError('')
        try {
          const next = await requestJson('POST', { action: 'apply' })
          setData(next)
          setPhase('applied')
          notifySyncResolved()
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err))
          setPhase('error')
        }
      }, [])

      if (phase === 'idle' || phase === 'dismissed') return null

      let title
      let desc
      let tone
      if (phase === 'available') {
        title = text(t, 'toastTitle')
        desc = text(t, 'toastText')
        tone = 'warn'
      } else if (phase === 'applying') {
        title = text(t, 'toastApplyingTitle')
        desc = text(t, 'toastApplyingText')
        tone = 'busy'
      } else if (phase === 'applied') {
        title = text(t, 'toastAppliedTitle')
        desc = text(t, 'toastAppliedText')
        tone = 'ok'
      } else {
        title = text(t, 'toastErrorTitle')
        desc = text(t, 'toastErrorText', { message: error || 'Unknown error' })
        tone = 'error'
      }

      const notes = []
      if (phase === 'available' && data) {
        const byId = new Map((Array.isArray(data.models) ? data.models : []).map(model => [model.id, model.name]))
        const label = id => byId.get(id) || id
        if (Array.isArray(data.added) && data.added.length > 0) {
          notes.push(h('p', { key: 'added' }, text(t, 'addedLine', { names: data.added.map(label).join('、') })))
        }
        if (Array.isArray(data.removed) && data.removed.length > 0) {
          notes.push(h('p', { key: 'removed' }, text(t, 'removedLine', { names: data.removed.map(label).join('、') })))
        }
        if (data.metadataOnly) {
          notes.push(h('p', { key: 'metadata' }, text(t, 'metadataLine')))
        }
      }

      const buttons = []
      if (phase === 'available' || phase === 'error') {
        buttons.push(h('button', {
          key: 'later', type: 'button', className: 'cxms-btn',
          onClick: () => setPhase('dismissed'),
        }, text(t, phase === 'error' ? 'toastClose' : 'toastLater')))
        buttons.push(h('button', {
          key: 'confirm', type: 'button', className: 'cxms-btn', 'data-kind': 'primary',
          onClick: () => { void confirm() },
        }, text(t, phase === 'error' ? 'retry' : 'apply')))
      } else if (phase === 'applying') {
        buttons.push(h('button', { key: 'busy', type: 'button', className: 'cxms-btn', disabled: true },
          RefreshGlyph, text(t, 'applying')))
      }

      return h('div', { className: 'cxms-prompt', 'aria-live': 'polite' },
        h('style', null, css),
        h('div', { className: 'cxms-prompt-card' },
          h('div', { className: 'cxms-prompt-head' },
            h('span', { className: 'cxms-prompt-icon', 'data-tone': tone, 'aria-hidden': true }, RefreshGlyph),
            h('div', { className: 'cxms-prompt-main' },
              h('div', { className: 'cxms-prompt-title' }, title),
              h('div', { className: 'cxms-prompt-desc' }, desc))),
          notes.length > 0 ? h('div', { className: 'cxms-prompt-notes' }, notes) : null,
          buttons.length > 0 ? h('div', { className: 'cxms-prompt-actions' }, buttons) : null))
    }

    function NavGlyph({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3',
          stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, copy), 'dsh-codex-model-sync: locale')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'codex-model-sync',
          order: 41,
          label: () => t('nav'),
          locale: NS,
        }, function CodexModelSyncSettings() {
          return h(ModelSyncSection, { t })
        }))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'codex-model-sync',
          order: 41,
          label: () => t('nav'),
        }, function CodexModelSyncNavIcon(owner) {
          return h(NavGlyph, { size: owner && owner.size ? owner.size : 16 })
        }))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'codex-model-sync.notice',
          order: 50,
          locale: NS,
        }, function CodexModelSyncNotice() {
          return h(AutoUpdatePrompt, { t })
        }))
      },
    }
  },
})
