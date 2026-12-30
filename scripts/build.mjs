import {cp,mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {shell} from '../web-files.mjs'

const hash=createHash('sha256')
await mkdir('dist',{recursive:true})
for(const file of shell){
  const bytes=await readFile(file)
  hash.update(file).update(bytes)
  await cp(file,'dist/'+file)
}
const worker=await readFile('sw.js','utf8')
const version=hash.update(worker).digest('hex').slice(0,16)
await writeFile('dist/sw.js',worker.replace(/const version = prefix \+ '[^']+';/,
  "const version = prefix + '"+version+"';"))
console.log('PWA',version,shell.length,'dosya')
