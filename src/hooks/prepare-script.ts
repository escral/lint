import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const COMMAND = 'lint-hooks'

export function withPrepareScript(source: string): string | null {
    const manifest = JSON.parse(source)
    const prepare: unknown = manifest.scripts?.prepare

    if (manifest.name === '@escral/lint') {
        return null
    }

    if (typeof prepare === 'string' && /(^|[\s;&|])lint-hooks([\s;&|]|$)/.test(prepare)) {
        return null
    }

    manifest.scripts = {
        ...manifest.scripts,
        prepare: typeof prepare === 'string' && prepare.trim() ? `${prepare} && ${COMMAND}` : COMMAND,
    }

    const indent = source.match(/^[ \t]+(?=")/m)?.[0] ?? '  '
    const eol = source.includes('\r\n') ? '\r\n' : '\n'
    const json = JSON.stringify(manifest, null, indent).replace(/\n/g, eol)

    return /\r?\n$/.test(source) ? json + eol : json
}

// Writing prepare by hand before 3.x is installed breaks the install: pnpm runs it while the bin is still missing
export function ensurePrepareScript(cwd: string): boolean {
    const path = join(cwd, 'package.json')
    const next = withPrepareScript(readFileSync(path, 'utf8'))

    if (next === null) {
        return false
    }

    writeFileSync(path, next, 'utf8')

    return true
}
