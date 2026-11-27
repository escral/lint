import { spawnSync } from 'node:child_process'

function matches(pattern: string, name: string): boolean {
    const regex = pattern.split('*').map(part => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')

    return new RegExp(`^${regex}$`).test(name)
}

export function withEslint(patterns: unknown): string[] | null {
    const current = Array.isArray(patterns) ? patterns.map(String) : []

    if (current.some(pattern => !pattern.startsWith('!') && matches(pattern, 'eslint'))) {
        return null
    }

    return [...current, 'eslint']
}

function pnpm(cwd: string, args: string[]) {
    const result = spawnSync('pnpm', ['config', ...args, '--location', 'project', '--json'], {
        cwd,
        encoding: 'utf8',
    })

    if (result.status !== 0) {
        throw new Error(result.stderr || result.error?.message || `pnpm config ${args[0]} failed`)
    }

    return result.stdout
}

// Editors resolve `eslint` from the project root, but pnpm keeps peers of dependencies out of it
export function ensureEslintHoisted(cwd: string): boolean {
    const next = withEslint(JSON.parse(pnpm(cwd, ['get', 'publicHoistPattern']) || 'null'))

    if (!next) {
        return false
    }

    pnpm(cwd, ['set', 'publicHoistPattern', JSON.stringify(next)])

    return true
}
