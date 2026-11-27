# @escral/lint

Shared ESLint flat config (TypeScript, optional Vue) and Lefthook git hooks.

## Install

```bash
pnpm add -D @escral/lint
```

`eslint` is a peer dependency: pnpm and npm install it automatically, including the `eslint` binary.

Then set up git hooks once:

```bash
pnpm exec lint-hooks
```

It adds `"prepare": "lint-hooks"` to `package.json` (so hooks are reinstalled on every `pnpm install`), creates
`lefthook.yml` and installs the hooks. See [Git hooks](#git-hooks).

`eslint.config.mjs`:

```js
import config from '@escral/lint'

export default config()
```

and a `lint` script in `package.json`:

```json
{
    "scripts": {
        "lint": "eslint"
    }
}
```

### Migrating from 2.x

1. Remove `yorkie`, `lint-staged` and their config (`gitHooks`, `lint-staged` in `package.json`).
2. `pnpm add -D @escral/lint@^3`, then `pnpm exec lint-hooks`, then `pnpm install`.

Don't add `"prepare": "lint-hooks"` by hand before 3.x is installed: pnpm runs `prepare` during that same install,
while the old version without the `lint-hooks` binary is still in `node_modules`, and the install fails with exit
code 127.

If pnpm then stops with `ERR_PNPM_PUBLIC_HOIST_PATTERN_DIFF`, delete `node_modules` and run `pnpm install` again.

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
adds itself to the `prepare` script, then runs `lefthook install`. With pnpm it also adds `eslint` to
`publicHoistPattern` in `pnpm-workspace.yaml`, since editors resolve `eslint` from the project root; it lands there
after the next `pnpm install`. Lefthook ships with this package. It does nothing when `CI` is set or there is no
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
