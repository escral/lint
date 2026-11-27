import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export type PackageManager = 'pnpm' | 'yarn' | 'npm' | 'bun'

export interface ManagedHook {
    section: string,
    name: string,
    block: string,
}

const CONFIG_NAMES = ['lefthook.yml', 'lefthook.yaml']
const LINT_GLOB = '*.{js,mjs,cjs,jsx,ts,mts,cts,tsx,vue}'

const lintCommand: Record<PackageManager, string> = {
    pnpm: 'pnpm lint --fix --no-warn-ignored {staged_files}',
    yarn: 'yarn lint --fix --no-warn-ignored {staged_files}',
    bun: 'bun run lint --fix --no-warn-ignored {staged_files}',
    npm: 'npm run lint -- --fix --no-warn-ignored {staged_files}',
}

export function managedHooks(packageManager: PackageManager): ManagedHook[] {
    return [
        {
            section: 'pre-commit',
            name: 'lint',
            block: [
                '    lint:',
                `      glob: "${LINT_GLOB}"`,
                `      run: ${lintCommand[packageManager]}`,
                '      stage_fixed: true',
            ].join('\n'),
        },
    ]
}

export function detectPackageManager(cwd: string, userAgent = process.env.npm_config_user_agent): PackageManager {
    const fromAgent = userAgent?.split('/')[0]

    if (fromAgent === 'pnpm' || fromAgent === 'yarn' || fromAgent === 'npm' || fromAgent === 'bun') {
        return fromAgent
    }

    if (existsSync(join(cwd, 'pnpm-lock.yaml'))) {
        return 'pnpm'
    }

    if (existsSync(join(cwd, 'yarn.lock'))) {
        return 'yarn'
    }

    if (existsSync(join(cwd, 'bun.lock')) || existsSync(join(cwd, 'bun.lockb'))) {
        return 'bun'
    }

    return 'npm'
}

const beginMarker = (name: string) => `# @escral/lint: ${name} begin`
const endMarker = (name: string) => `# @escral/lint: ${name} end`

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function wrap(hook: ManagedHook): string {
    return `    ${beginMarker(hook.name)}\n${hook.block}\n    ${endMarker(hook.name)}`
}

function markedBlockPattern(name: string): RegExp {
    return new RegExp(`    ${escapeRegex(beginMarker(name))}\\n([\\s\\S]*?)\\n?    ${escapeRegex(endMarker(name))}`, 'm')
}

function hasUnmanagedCommand(content: string, hook: ManagedHook): boolean {
    return new RegExp(`^${escapeRegex(hook.section)}:\\n(?:[ \\t].*\\n|\\n)*?    ${escapeRegex(hook.name)}:`, 'm').test(content)
}

function replaceUnmanagedCommand(content: string, hook: ManagedHook): string {
    const sectionStart = content.search(new RegExp(`^${escapeRegex(hook.section)}:`, 'm'))
    const head = content.slice(0, sectionStart)
    const tail = content.slice(sectionStart)

    return head + tail.replace(new RegExp(`^    ${escapeRegex(hook.name)}:\\n(?:      .*\\n)*`, 'm'), `${wrap(hook)}\n`)
}

function insertIntoSection(content: string, hook: ManagedHook): string {
    const lines = content.split('\n')
    const sectionIndex = lines.findIndex(line => line === `${hook.section}:`)

    if (sectionIndex === -1) {
        return `${content.trimEnd()}\n\n${hook.section}:\n  commands:\n${wrap(hook)}\n`
    }

    let commandsIndex = -1
    let sectionEnd = lines.length

    for (let index = sectionIndex + 1; index < lines.length; index++) {
        if (/^\S/.test(lines[index])) {
            sectionEnd = index

            break
        }

        if (lines[index] === '  commands:') {
            commandsIndex = index
        }
    }

    if (commandsIndex === -1) {
        lines.splice(sectionIndex + 1, 0, '  commands:', ...wrap(hook).split('\n'))

        return lines.join('\n')
    }

    let insertAt = sectionEnd

    while (insertAt > commandsIndex + 1 && lines[insertAt - 1].trim() === '') {
        insertAt--
    }

    lines.splice(insertAt, 0, ...wrap(hook).split('\n'))

    return lines.join('\n')
}

export function createConfig(hooks: ManagedHook[]): string {
    const sections = new Map<string, string[]>()

    for (const hook of hooks) {
        sections.set(hook.section, [...(sections.get(hook.section) ?? []), wrap(hook)])
    }

    return [...sections].map(([section, blocks]) => `${section}:\n  commands:\n${blocks.join('\n')}\n`).join('\n')
}

export function ensureManagedHooks(content: string, hooks: ManagedHook[], overwrite: boolean): string {
    let result = content

    for (const hook of hooks) {
        const marked = result.match(markedBlockPattern(hook.name))

        if (marked) {
            if (overwrite && marked[1].trimEnd() !== hook.block) {
                result = result.replace(markedBlockPattern(hook.name), wrap(hook))
            }

            continue
        }

        if (hasUnmanagedCommand(result, hook)) {
            if (overwrite) {
                result = replaceUnmanagedCommand(result, hook)
            }

            continue
        }

        result = insertIntoSection(result, hook)
    }

    return result
}

export function prepareLefthookConfig(cwd: string, hooks: ManagedHook[], overwrite: boolean) {
    const existing = CONFIG_NAMES.map(name => join(cwd, name)).find(path => existsSync(path))
    const configPath = existing ?? join(cwd, CONFIG_NAMES[0])
    const previous = existing ? readFileSync(configPath, 'utf8') : ''
    const next = existing ? ensureManagedHooks(previous, hooks, overwrite) : createConfig(hooks)

    if (next !== previous) {
        writeFileSync(configPath, next, 'utf8')
    }

    return {
        configPath,
        created: !existing,
        updated: Boolean(existing) && next !== previous,
    }
}
