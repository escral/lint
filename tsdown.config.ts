import { defineConfig } from 'tsdown'

export default defineConfig({
    entry: {
        index: 'src/index.ts',
        hooks: 'src/hooks/cli.ts',
    },
    format: 'esm',
    dts: true,
    fixedExtension: false,
})
