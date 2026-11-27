import config from './dist/index.js'

export default config({}, [
    { ignores: ['test/fixtures/**', 'test/__snapshots__/**']},
])
