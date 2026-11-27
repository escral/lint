import { describe, expect, it } from 'vitest'
import { withEslint } from './hoist'

describe('withEslint', () => {
    it('adds eslint to missing or unrelated patterns', () => {
        expect(withEslint(null)).toEqual(['eslint'])
        expect(withEslint(['*prettier*'])).toEqual(['*prettier*', 'eslint'])
    })

    it('keeps patterns that already cover eslint', () => {
        expect(withEslint(['eslint'])).toBeNull()
        expect(withEslint(['*eslint*'])).toBeNull()
        expect(withEslint(['*'])).toBeNull()
    })

    it('does not count negated patterns', () => {
        expect(withEslint(['!eslint'])).toEqual(['!eslint', 'eslint'])
    })
})
