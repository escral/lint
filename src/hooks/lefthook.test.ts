import { describe, expect, it } from 'vitest'
import { createConfig, detectPackageManager, ensureManagedHooks, managedHooks } from './lefthook'

const hooks = managedHooks('pnpm')
const managedLint = createConfig(hooks)

describe('createConfig', () => {
    it('wraps managed hooks in markers', () => {
        expect(managedLint).toBe([
            'pre-commit:',
            '  commands:',
            '    # @escral/lint: lint begin',
            '    lint:',
            '      glob: "*.{js,mjs,cjs,jsx,ts,mts,cts,tsx,vue}"',
            '      run: pnpm lint --fix --no-warn-ignored {staged_files}',
            '      stage_fixed: true',
            '    # @escral/lint: lint end',
            '',
        ].join('\n'))
    })
})

describe('ensureManagedHooks', () => {
    it('is a no-op on its own output', () => {
        expect(ensureManagedHooks(managedLint, hooks, false)).toBe(managedLint)
        expect(ensureManagedHooks(managedLint, hooks, true)).toBe(managedLint)
    })

    it('appends a missing section', () => {
        const content = 'commit-msg:\n  commands:\n    foo:\n      run: echo\n'

        expect(ensureManagedHooks(content, hooks, false)).toBe(`${content}\n${managedLint}`)
    })

    it('adds the command to an existing section after other commands', () => {
        const content = [
            'pre-commit:',
            '  parallel: true',
            '  commands:',
            '    typecheck:',
            '      run: pnpm typecheck',
            '',
            'post-merge:',
            '  commands:',
            '    install:',
            '      run: pnpm i',
            '',
        ].join('\n')

        const result = ensureManagedHooks(content, hooks, false)

        expect(result).toContain('      run: pnpm typecheck\n    # @escral/lint: lint begin\n')
        expect(result).toContain('    # @escral/lint: lint end\n\npost-merge:')
    })

    it('keeps a user-defined lint command unless overwriting', () => {
        const content = [
            'pre-commit:',
            '  commands:',
            '    lint:',
            '      run: eslint .',
            '    typecheck:',
            '      run: tsc',
            '',
        ].join('\n')

        expect(ensureManagedHooks(content, hooks, false)).toBe(content)

        const overwritten = ensureManagedHooks(content, hooks, true)

        expect(overwritten).not.toContain('eslint .')
        expect(overwritten).toContain('    # @escral/lint: lint end\n    typecheck:\n      run: tsc\n')
    })

    it('leaves edited managed blocks alone unless overwriting', () => {
        const edited = managedLint.replace('      stage_fixed: true\n', '      stage_fixed: true\n      exclude:\n        - "**/gen/**"\n')

        expect(ensureManagedHooks(edited, hooks, false)).toBe(edited)
        expect(ensureManagedHooks(edited, hooks, true)).toBe(managedLint)
    })

    it('does not mistake a lint command in another section', () => {
        const content = 'pre-push:\n  commands:\n    lint:\n      run: eslint .\n'

        expect(ensureManagedHooks(content, hooks, false)).toBe(`${content}\n${managedLint}`)
    })
})

describe('detectPackageManager', () => {
    it('prefers the user agent', () => {
        expect(detectPackageManager('/nonexistent', 'yarn/4.0.0 npm/? node/v22')).toBe('yarn')
        expect(detectPackageManager('/nonexistent', '')).toBe('npm')
    })
})
