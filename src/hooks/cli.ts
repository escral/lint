#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { ensureEslintHoisted } from './hoist'
import { detectPackageManager, managedHooks, prepareLefthookConfig } from './lefthook'
import { ensurePrepareScript } from './prepare-script'

const NAME = 'lint-hooks'

function main(): number {
    const cwd = process.cwd()

    if (process.env.CI || !existsSync('.git')) {
        return 0
    }

    const overwrite = process.argv.includes('--overwrite-hooks') || process.argv.includes('--force')
    const packageManager = detectPackageManager(cwd)

    try {
        if (ensurePrepareScript(cwd)) {
            console.log(`${NAME}: added \`${NAME}\` to the prepare script in package.json`)
        }
    } catch (error) {
        console.warn(`${NAME}: could not update package.json: ${error instanceof Error ? error.message : String(error)}`)
    }

    if (packageManager === 'pnpm') {
        try {
            if (ensureEslintHoisted(cwd)) {
                console.log(`${NAME}: added eslint to publicHoistPattern, run \`pnpm install\` to apply it`)
            }
        } catch (error) {
            console.warn(`${NAME}: could not hoist eslint: ${error instanceof Error ? error.message : String(error)}`)
        }
    }

    try {
        const result = prepareLefthookConfig(cwd, managedHooks(packageManager), overwrite)

        if (result.created) {
            console.log(`${NAME}: created ${result.configPath}`)
        } else if (result.updated) {
            console.log(`${NAME}: updated ${result.configPath}`)
        }
    } catch (error) {
        console.error(`${NAME}: ${error instanceof Error ? error.message : String(error)}`)

        return 1
    }

    // Resolved from this package so consumers don't need lefthook in their own dependencies
    const lefthookBin = createRequire(import.meta.url).resolve('lefthook/bin/index.js')

    return spawnSync(process.execPath, [lefthookBin, 'install'], {
        stdio: 'inherit',
        cwd,
    }).status ?? 1
}

process.exit(main())
