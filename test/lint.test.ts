import { ESLint, type Linter } from 'eslint'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import config from '../src/index'

// Snapshots record what the shared config does to real code: fixed output, leftover problems and the resolved rule
// set. Dependency upgrades must keep them stable or the diff shows exactly which style changed.

const root = join(import.meta.dirname, '..')
const fixturesDir = join(import.meta.dirname, 'fixtures')
const snapshotsDir = join(import.meta.dirname, '__snapshots__')
const fixtures = readdirSync(fixturesDir).sort()

const variants: Record<string, { options: Parameters<typeof config>[0], files: string[] }> = {
    default: {
        options: {},
        files: fixtures,
    },
    custom: {
        options: {
            semi: 'always',
            indent: 2,
            forceMultilineIfs: false,
            noConsole: { allow: ['warn']},
            importNewlines: false,
            vue: {
                maxAttributesPerLine: 1,
                typescriptLang: 'force',
            },
        },
        files: fixtures,
    },
    'no-vue': {
        options: { vue: false },
        files: fixtures.filter(file => !file.endsWith('.vue')),
    },
}

const severity = ['off', 'warn', 'error']

function normalizeRules(rules: Linter.RulesRecord = {}) {
    return Object.fromEntries(
        Object.entries(rules)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, entry]) => {
                const [level, ...options] = Array.isArray(entry) ? entry : [entry]

                return [name, [typeof level === 'number' ? severity[level] : level, ...options]]
            }),
    )
}

function formatMessages(messages: Linter.LintMessage[]) {
    return messages
        .map(message => `${message.line}:${message.column} ${severity[message.severity]} ${message.ruleId ?? 'fatal'}: ${message.message}`)
        .join('\n') + '\n'
}

for (const [variant, { options, files }] of Object.entries(variants)) {
    describe(variant, async () => {
        const eslint = new ESLint({
            cwd: root,
            overrideConfigFile: true,
            overrideConfig: await config(options),
            fix: true,
        })

        it.each(files)('%s', async file => {
            const [result] = await eslint.lintFiles([join(fixturesDir, file)])
            const dir = join(snapshotsDir, variant)

            await expect(result.output ?? result.source).toMatchFileSnapshot(join(dir, `${file}.fixed`))
            await expect(formatMessages(result.messages)).toMatchFileSnapshot(join(dir, `${file}.messages.txt`))
        })

        it.each(['ts', 'vue'].filter(ext => files.some(file => file.endsWith(`.${ext}`))))('rules for .%s', async ext => {
            const resolved = await eslint.calculateConfigForFile(join(fixturesDir, `any.${ext}`))

            await expect(JSON.stringify(normalizeRules(resolved.rules), null, 2) + '\n')
                .toMatchFileSnapshot(join(snapshotsDir, variant, `rules.${ext}.json`))
        })
    })
}
