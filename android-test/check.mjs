import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:"msedge"})
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
p.setDefaultTimeout(6000)
await p.route('**/*',async route=>{
const url=new URL(route.request().url())
assert.equal(url.origin,'https://localhost')
const f=url.pathname==='/'?'/index.html':url.pathname
await route.fulfill({body:await readFile(path.join(process.env.STAGED,f)),contentType:({'.js':'application/javascript','.css':'text/css','.png':'image/png','.html':'text/html'})[path.extname(f)]})
})
await p.goto('https://localhost/index.html')
await p.getByText(/开始挑战/).tap()
await p.getByText('小熊猫',{exact:true}).tap()
const cells=p.locator('.cell')
await cells.nth(56).tap();await cells.nth(49).tap()
await p.getByText(/第 2 回合/).waitFor()
await p.reload();await p.getByText('继续对局').tap()
await p.getByText(/第 2 回合/).waitFor()
console.log("APK assets load, AI and restore OK")
}finally{await b.close()}

