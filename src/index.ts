// @ts-expect-error missing types
import importNewLines from 'eslint-plugin-import-newlines'
import stylistic from '@stylistic/eslint-plugin'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const vueRules = (options: {
    indent?: number,
    scriptIndent?: number,
    maxAttributesPerLine?: number,
    typescriptLang?: 'force' | 'recommend' | 'ignore',
    macroOrder?: string[],
} = {}): object[] => {
    const indent = options.indent ?? 4
    const scriptIndent = options.scriptIndent ?? options.indent ?? 4
    const maxAttributesPerLine = options.maxAttributesPerLine ?? 2
    const typescriptLang = options.typescriptLang ?? 'recommend'
    const macroOrder = options.macroOrder ?? ['defineOptions', 'defineProps', 'defineEmits', 'defineSlots']

    return [
        {
            languageOptions: {
                globals: {
                    computed: 'readonly',
                    defineEmits: 'readonly',
                    defineExpose: 'readonly',
                    defineProps: 'readonly',
                    onMounted: 'readonly',
                    onUnmounted: 'readonly',
                    reactive: 'readonly',
                    ref: 'readonly',
                    shallowReactive: 'readonly',
                    shallowRef: 'readonly',
                    toRef: 'readonly',
                    toRefs: 'readonly',
                    watch: 'readonly',
                    watchEffect: 'readonly',
                },
            },
            rules: {
                'vue/html-indent': ['error', indent],
                'vue/script-indent': ['error', scriptIndent, { 'switchCase': 1 }],
                'vue/multi-word-component-names': 'off',
                'vue/max-attributes-per-line': ['warn', {
                    'singleline': maxAttributesPerLine,
                    'multiline': 1,
                }],
                'vue/padding-line-between-blocks': ['error', 'always'],
                'vue/new-line-between-multi-line-property': ['error', {
                    'minLineOfMultilineProperty': 2,
                }],

                ...(typescriptLang === 'recommend' || typescriptLang === 'force' ? {
                    'vue/block-lang': [typescriptLang === 'force' ? 'error' : 'warn', { 'script': { 'lang': 'ts' } }],
                } : undefined),

                'vue/block-tag-newline': ['error', {
                    'singleline': 'always',
                    'multiline': 'always',
                }],
                'vue/component-name-in-template-casing': ['error'],
                'vue/custom-event-name-casing': ['warn'],
                'vue/define-emits-declaration': ['warn'],
                'vue/define-props-declaration': ['error'],
                'vue/match-component-file-name': ['error', {
                    'extensions': ['vue'],
                    'shouldMatchCase': true,
                }],
                'vue/define-macros-order': ['warn', {
                    'order': macroOrder,
                }],
                'vue/no-duplicate-attr-inheritance': ['error'],
                'vue/no-empty-component-block': ['error'],
                'vue/prefer-separate-static-class': ['warn'],
                'vue/prefer-true-attribute-shorthand': ['warn'],
                'vue/require-macro-variable-name': ['error'],
                'vue/require-typed-object-prop': ['error'],
                'vue/valid-define-options': ['error'],
            },
        },
    ]
}

export type Awaitable<T> = T | Promise<T>

async function interopDefault<T>(m: Awaitable<T>): Promise<T extends {
    default: infer U
} ? U : T> {
    const resolved = await m

    return (resolved as any).default || resolved
}

function isVueInstalled(): boolean {
    try {
        createRequire(join(process.cwd(), 'package.json')).resolve('vue')

        return true
    } catch {
        return false
    }
}

async function typescriptConfig(): Promise<any[]> {
    const tseslint = await interopDefault(import('typescript-eslint'))

    return [
        ...tseslint.configs.recommended,
        {
            languageOptions: {
                parserOptions: {
                    warnOnUnsupportedTypeScriptVersion: false,
                },
            },
        },
    ]
}

async function vueConfig(options: Parameters<typeof vueRules>[0], indent: number): Promise<any[]> {
    const [
        vuePlugin,
        vueTsEslintConfig,
        tseslint,
    ] = await Promise.all([
        interopDefault(import('eslint-plugin-vue')),
        interopDefault(import('@vue/eslint-config-typescript')),
        interopDefault(import('typescript-eslint')),
    ] as const)

    return [
        ...vuePlugin.configs['flat/recommended'],
        // @ts-ignore
        ...vueTsEslintConfig(),
        {
            languageOptions: {
                parserOptions: {
                    warnOnUnsupportedTypeScriptVersion: false,
                },
            },
        },
        {
            // Plain <script> blocks default to espree, which crashes TS rules like consistent-type-imports
            files: ['**/*.vue'],
            languageOptions: {
                parserOptions: {
                    parser: tseslint.parser,
                },
            },
        },
        ...vueRules(Object.assign({
            indent,
        }, options || {})),
    ]
}

const config = async (options: {
    /** Enabled automatically when `vue` is resolvable from the project */
    vue?: false | Parameters<typeof vueRules>[0],
    semi?: 'always' | 'never',
    indent?: number,
    noConsole?: boolean | {
        allow: string[]
    },
    importNewlines?: boolean | {
        items: number,
        maxLen: number
    },
    forceMultilineIfs?: boolean,
} = {}, customRules: any[] = []): Promise<any[]> => {
    const useSemicolonAtEnd = options.semi ?? 'never'
    const indent = options.indent ?? 4
    const noConsole = options.noConsole ?? false
    const importNewlines = (options.importNewlines === true || options.importNewlines === undefined) ? {
        items: 4,
        maxLen: 120,
    } : (options.importNewlines ?? false)
    const useVue = options.vue === false ? false : (options.vue !== undefined || isVueInstalled())
    const forceMultilineIfs = options.forceMultilineIfs ?? true

    return [
        ...(useVue
            ? await vueConfig(typeof options.vue === 'object' ? options.vue : undefined, indent)
            : await typescriptConfig()),
        ...(importNewlines ? [
            {
                'plugins': {
                    'import-newlines': importNewLines,
                },
                rules: {
                    'import-newlines/enforce': ['error', {
                        'items': importNewlines.items,
                        'max-len': importNewlines.maxLen,
                        'semi': useSemicolonAtEnd === 'always',
                    }],
                },
            },
        ] : []),
        ({
            plugins: {
                '@stylistic': stylistic,
            },
            rules: {
                ...(noConsole ? {
                    'no-console': ['warn', typeof noConsole !== 'boolean' ? {
                        allow: noConsole.allow,
                    } : undefined],
                } : {
                    'no-console': 'off',
                }),
                'no-debugger': process.env.NODE_ENV === 'production' ? 'warn' : 'off',

                // Typescript
                '@typescript-eslint/no-explicit-any': 'off',
                '@typescript-eslint/no-var-requires': 'off',
                'no-empty-function': ['warn'],
                '@typescript-eslint/ban-ts-comment': ['off'],
                '@typescript-eslint/explicit-member-accessibility': ['warn'],
                '@typescript-eslint/consistent-type-imports': 'error',
                '@typescript-eslint/no-unused-vars': 'warn',
                '@stylistic/type-annotation-spacing': 'error',

                // General
                '@stylistic/semi': ['error', useSemicolonAtEnd],
                '@stylistic/indent': ['error', indent, { SwitchCase: 0 }],
                ...(forceMultilineIfs ? {
                    'curly': ['error', 'all'],
                } : {}),
                '@stylistic/comma-dangle': ['error', 'always-multiline'],
                '@stylistic/object-curly-spacing': ['warn', 'always', { 'arraysInObjects': false }],
                '@stylistic/keyword-spacing': ['error', {
                    before: true,
                    after: true,
                }],
                '@stylistic/block-spacing': ['error'],
                '@stylistic/arrow-spacing': ['error'],
                '@stylistic/template-curly-spacing': ['error'],
                '@stylistic/computed-property-spacing': ['error', 'never'],
                '@stylistic/key-spacing': ['error'],
                '@stylistic/comma-spacing': ['error', {
                    'before': false,
                    'after': true,
                }],
                '@stylistic/space-infix-ops': ['error'],
                '@stylistic/space-in-parens': ['error', 'never'],
                '@stylistic/padding-line-between-statements': [
                    'error',
                    {
                        'blankLine': 'never',
                        'prev': 'block',
                        'next': '*',
                    },
                    {
                        'blankLine': 'always',
                        'prev': 'function',
                        'next': '*',
                    },
                    {
                        'blankLine': 'never',
                        'prev': 'block',
                        'next': 'if',
                    },
                    {
                        'blankLine': 'always',
                        'prev': '*',
                        'next': 'return',
                    },
                    {
                        'blankLine': 'always',
                        'prev': 'function',
                        'next': 'return',
                    },
                    {
                        'blankLine': 'always',
                        'prev': 'function',
                        'next': 'function',
                    },
                    {
                        'blankLine': 'always',
                        'prev': '*',
                        'next': 'if',
                    },
                    {
                        'blankLine': 'never',
                        'prev': 'return',
                        'next': '*',
                    },
                ],
                '@stylistic/padded-blocks': ['error', 'never'],
                '@stylistic/function-call-spacing': ['error', 'never'],
                '@stylistic/no-multiple-empty-lines': ['error', {
                    'max': 1,
                    'maxEOF': 1,
                }],
                '@stylistic/lines-between-class-members': ['error', 'always', {
                    exceptAfterSingleLine: true,
                }],
                '@stylistic/space-before-function-paren': ['error', {
                    'anonymous': 'never',
                    'named': 'never',
                    'asyncArrow': 'always',
                }],
                '@stylistic/space-before-blocks': ['error', 'always'],
                '@stylistic/quotes': ['warn', 'single', {
                    avoidEscape: true,
                    allowTemplateLiterals: 'always',
                }],
            },
        }),
        {
            ignores: [
                '/node_modules/*',
                'node_modules/*',
                'dist/*',
                '/dist/*',
                '.*/*',
            ],
        },
        ...customRules,
    ]
}

export default config
