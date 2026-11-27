# @escral/lint

Shared ESLint flat config (TypeScript, optional Vue) and Lefthook git hooks.

## Install

```bash
pnpm add -D @escral/lint
```

`eslint` is a peer dependency: pnpm and npm install it automatically, including the `eslint` binary. Editors resolve
`eslint` from the project root, so with pnpm `lint-hooks` (below) adds it to `publicHoistPattern` in
`pnpm-workspace.yaml`; it lands in the root after the next `pnpm install`.

`eslint.config.mjs`:

```js
import config from '@escral/lint'

export default config()
```

`package.json`:

```json
{
    "scripts": {
        "lint": "eslint",
        "prepare": "lint-hooks"
    }
}
```

## Options

```js
export default config({
    semi: 'never',
    indent: 4,
    noConsole: { allow: ['warn', 'error'] },
    importNewlines: { items: 4, maxLen: 120 },
    forceMultilineIfs: true,
})
```

Vue rules are enabled automatically when `vue` resolves from the project. Disable with `vue: false`, or tune them:

```js
export default config({
    vue: {
        indent: 4,
        typescriptLang: 'recommend',
    },
})
```

Extra config blocks go in the second argument and are applied last:

```js
export default config({}, [
    { ignores: ['coverage/**', '**/generated/**'] },
    { rules: { 'no-console': 'error' } },
])
```

`node_modules`, `dist` and dot-directories are ignored by default.

## Git hooks

`lint-hooks` adds a managed `lint` command to `pre-commit` in `lefthook.yml` (creating the file if needed),
then runs `lefthook install`. Lefthook ships with this package. It does nothing when `CI` is set or there is no
`.git` in the current directory.

```yaml
pre-commit:
  commands:
    # @escral/lint: lint begin
    lint:
      glob: "*.{js,mjs,cjs,jsx,ts,mts,cts,tsx,vue}"
      run: pnpm lint --fix --no-warn-ignored {staged_files}
      stage_fixed: true
    # @escral/lint: lint end
```

The `run` command follows the package manager that ran the install (pnpm, yarn, npm or bun).

An existing `lint` command, managed or not, is never touched, so you can edit the block in place (e.g. add
`exclude`). To reset it to the current default:

```bash
pnpm exec lint-hooks --overwrite-hooks
```

`--force` is an alias. Add your own hooks next to the managed block. Skip hooks for one commit with `LEFTHOOK=0`.

With pnpm, lefthook's own postinstall can stay blocked, since `lint-hooks` runs `lefthook install` itself:

```yaml
# pnpm-workspace.yaml
allowBuilds:
  lefthook: false
```
