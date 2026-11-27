import { Ref, ComputedRef } from 'vue'
import { readFileSync } from 'node:fs'

const typed:string='x'
let annotated : number = 1
const unused = 2

const anyValue: any = 1
// @ts-ignore
const ignored: number = 'x'

class Service {
    name = 'service'
    private secret = 1
    constructor(readonly ref: Ref<number>) {}
    run(computed: ComputedRef<number>) {
        return computed.value + this.secret
    }
}

const req = require('node:path')

export { typed, annotated, anyValue, ignored, Service, req, readFileSync }
