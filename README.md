<div align="center">
  <img src="assets/icon-180.png" width="112" height="112" alt="GPT 模型同步图标">
  <h1>GPT 模型同步</h1>
  <p><strong>让 DSH 里的 ChatGPT Link 自动跟上本机 Codex 的模型列表。<br>打开 DSH 自动提示，你确认后才更新。</strong></p>
  <p>
    <img alt="DSH" src="https://img.shields.io/badge/DSH-0.3.0--rc.2%2B-5b5bd6">
    <img alt="Version" src="https://img.shields.io/badge/version-0.2.0-2f8a6d">
    <img alt="License" src="https://img.shields.io/badge/license-MIT-3b82f6">
  </p>
</div>

ChatGPT Link 默认只放行 7 个写死的 GPT 模型；Codex 客户端更新了模型列表，DSH 里不一定马上能选到。这个插件读取本机 Codex 自己的模型缓存，把它的可见模型同步到 ChatGPT Link 的 `openai-codex` 路由。

- 打开 DSH 时自动检查一次，有变化才在右上角提示
- 先看预览，点 **确认同步** 才会写入；点 **稍后** 就本次不打扰
- 设置 → **GPT 模型同步** 里也可以随时手动检查、预览和确认
- 不联网、不读凭据；没有定时轮询、没有后台常驻任务、没有计划任务

## 界面

打开 DSH 时，若有更新会提示：

<p align="center"><img src="assets/screenshot-update-prompt.webp" width="505" alt="打开 DSH 时显示的 GPT 模型有更新提示"></p>

在 **设置 → GPT 模型同步** 可以查看 Codex 当前可见模型并确认同步：

<p align="center"><img src="assets/screenshot-update-preview.webp" width="520" alt="GPT 模型同步设置页：发现可用更新，显示模型列表与确认同步按钮"></p>

同步完成后会热重载，通常不需要重启 DSH：

<p align="center"><img src="assets/screenshot-synced.webp" width="520" alt="同步完成后显示已同步到 DSH"></p>

## 安装

需要 **DSH Desktop 0.3.0-rc.2 或兼容的 0.3.x**（已在 0.3.0-rc.2 上验证），以及已安装并登录的 [ChatGPT Link](https://github.com/Clukay-Fun/dsh-gpt-link)（`dsh-gpt-link` 0.2.0）。

- **插件市场**：在 DSH 插件市场搜索 **GPT 模型同步** 或 **dsh-codex-model-sync**，点击安装。
- **命令行**：

  ```sh
  dsh plugin add github:WayneChan404/dsh-codex-model-sync
  ```

装好后打开 **设置 → GPT 模型同步**，确认导航里出现新的入口即可。

## 使用

1. **打开 DSH**：页面加载后会自动读取一次本机 Codex 模型缓存。如果它和 DSH 当前模型列表不同，右上角会弹出「GPT 模型有更新」。
2. 点 **确认同步** 才写入 DSH；点 **稍后** 关闭本次提示，不写任何东西。同步成功后提示会变成「已同步到 DSH」，几秒后自动消失。
3. 也可以随时打开 **设置 → GPT 模型同步**，点 **检查 Codex 最新模型** 手动检查。检查只读取缓存并显示预览，不改配置；确认预览后点 **确认同步**。
4. 没有变化时不会弹启动提示，设置页会显示「已是最新」。

## 同步什么

只同步 Codex 当前真正向用户展示、且可用的模型：

| Codex 模型缓存字段 | 写入 DSH 的内容 |
| --- | --- |
| `visibility = list` 且 `supported_in_api = true` | 是否收录 |
| `slug` | 模型 ID |
| `display_name` | 模型显示名 |
| `context_window` | `contextWindow` |
| `input_modalities` | `input`（只保留 DSH 支持的 `text` / `image`） |
| `supported_reasoning_levels` | `reasoningEfforts`（只保留 DSH 支持的 `low`、`medium`、`high`、`xhigh`、`max`） |
| `priority` | 列表顺序（仅在发生真实更新并写入时重新排序） |

- 隐藏模型、旧版隐藏模型、内部审核模型不会同步进 DSH。
- 仅有模型顺序变化不算更新，不会误报或重写配置。
- Codex 的 `ultra`、`persistent` 推理档位超出 DSH 当前内置 `pi-ai` 的表示范围，会被忽略；`max` 已支持。
- DSH 内置 `pi-ai` 目录尚未认识的新模型（例如 GPT-6.3 Astra 在旧版内置目录里）会带上从 Codex 缓存生成的完整元数据。

## 数据来源与写入安全

- 读取本机：
  - `~/.codex/models_cache.json`（Codex CLI / 应用）
  - `~/.codex/models_cache.codex_work_desktop.json`（Codex 桌面版）
  - 取 `fetched_at` 最新的一份；插件不会调用或升级 Codex CLI。
- 写入位置：当前 DSH profile 的 `cordis.patch.yml`，只改 `# >>> dsh-codex-model-sync >>>` 到 `# <<< dsh-codex-model-sync <<<` 之间的 `llm-pi-ai` 配置块。
- 写入前自动备份到 `~/.dsh/backups/codex-model-sync/`（保留最近 30 份）。
- 先写同目录临时文件、原子替换，写完再校验；只有内容真的变化才写文件。
- 若 profile 里已有手写的 `llm-pi-ai` 条目但没有同步标记，插件会拒绝覆盖并报错。
- Host 路由 `/api/codex-model-sync` 只供已登录的 DSH 页面同源调用；插件不访问网络，不读写 ChatGPT 凭据。

## 让 Codex 缓存保持最新

插件只是读取 Codex 本地已有的模型缓存，不会替你升级 Codex。建议：

```sh
codex update
# 或
npm install -g @openai/codex@latest
```

更新后打开或使用一次 Codex，让它刷新本地模型缓存。Codex 桌面端也会刷新自己的缓存。之后打开 DSH，插件会用最新缓存来比较；没有新模型时不会打扰你。

## 已知限制

- 需要已安装并登录 ChatGPT Link；它负责 ChatGPT OAuth 登录与额度，本插件负责模型列表同步。
- `engines.dsh` 当前声明为 `^0.3.0-rc.2`；未验证更早的 DSH 版本。
- 同步依赖 Codex 自己刷新缓存；如果刚发布的新模型还没有进入 Codex 客户端，插件也看不到。
- 卸载插件不会自动删除 `cordis.patch.yml` 里的 `llm-pi-ai` 配置块；不需要时可以从备份恢复或手工删除该标记块。

## 开发与文件

- `index.js`：Host 半，注册同源受保护的 `/api/codex-model-sync`。
- `client.js`：Client 半，注册设置页、导航图标和 `shell.overlay` 启动提示。
- `lib/sync-core.js`：读取 Codex 缓存、生成并原子写入配置块（零依赖）。
- `locale/`、`icon.svg`、`assets/`：插件列表用的标题、描述、图标与市场截图。

快速语法检查：

```sh
node --check index.js
node --check client.js
node --check lib/sync-core.js
```

## English summary

GPT model sync keeps ChatGPT Link's `openai-codex` model list in DSH aligned with the models the local Codex client currently shows. When DSH opens, it checks once and shows an update prompt if the visible lists differ; nothing is written until you press **Confirm sync**. A settings page also offers manual checks with a preview. It reads Codex's local model cache only, never uses the network, and makes a timestamped backup before each atomic write.

## License

[MIT](LICENSE) © 2026 WayneChan404
