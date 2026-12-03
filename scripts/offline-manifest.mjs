import {readdir,writeFile} from 'node:fs/promises';
import {join,relative} from 'node:path';
const root=join(process.cwd(),process.argv[2]||'dist');
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});const result=[];for(const e of entries){const p=join(dir,e.name);if(e.isDirectory())result.push(...await walk(p));else result.push(relative(root,p));}return result;}
const files=(await walk(root)).filter(f=>!['sw.js','offline-manifest.json','.nojekyll'].includes(f));
await writeFile(join(root,'offline-manifest.json'),JSON.stringify(files));
await writeFile(join(root,'.nojekyll'),'');
console.log(`Offline manifest: ${files.length} files`);
