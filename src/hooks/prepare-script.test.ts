import { describe, expect, it } from 'vitest'
import { withPrepareScript } from './prepare-script'

describe('withPrepareScript', () => {
    it('adds prepare and keeps formatting', () => {
        const source = '{\n    "name": "x",\n    "scripts": {\n        "lint": "eslint"\n    }\n}\n'

        expect(withPrepareScript(source)).toBe(
            '{\n    "name": "x",\n    "scripts": {\n        "lint": "eslint",\n        "prepare": "lint-hooks"\n    }\n}\n',
        )
    })

    it('creates scripts when missing', () => {
        expect(withPrepareScript('{\n  "name": "x"\n}')).toBe('{\n  "name": "x",\n  "scripts": {\n    "prepare": "lint-hooks"\n  }\n}')
    })

    it('appends to an existing prepare script', () => {
        expect(JSON.parse(withPrepareScript('{"scripts":{"prepare":"pnpm build"}}')!).scripts.prepare)
            .toBe('pnpm build && lint-hooks')
    })

    it('leaves prepare that already runs lint-hooks', () => {
        expect(withPrepareScript('{"scripts":{"prepare":"lint-hooks"}}')).toBeNull()
        expect(withPrepareScript('{"scripts":{"prepare":"pnpm build && lint-hooks --force"}}')).toBeNull()
    })
})
