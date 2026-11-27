const single = "double quotes";
const tpl = `template ${ single }`
const obj = {a:1,b : 2, arr: [ 1, 2 ], nested: {c: 3}}
const list = [
    1,
    2
]

function named (a: number,b: number) {
  return a+b
}
const anon = function () {
    return 1
}
const arrow = async() => {}
const arrow2 = (x: number)=>x * 2

if(single){
    named(1, 2)
}
else{
    anon()
}
if (tpl) named(1, 2)

for (const item of list) { if (item) { console.log(item) } }

function padded() {

    const x = obj [ 'a' ]
    if (x) {
        return x
    }
    const y = named ( 1, 2 )
    return y

}



function noBlankBefore() {
    return 1
}
function another() {
    const z = 1
    if (z) {
        debugger
    }
    return z
}

function empty() {}

switch (single) {
case 'a':
    break
    default:
        break
}

class Foo {
    public a = 1
    public b = 2
    public method() {
        return 1
    }
    public other() {
        return 2
    }
}

const space = {  key:  1  }
const inParens = ( 1 + 2 )

export { arrow, arrow2, padded, noBlankBefore, another, empty, Foo, space, inParens }
