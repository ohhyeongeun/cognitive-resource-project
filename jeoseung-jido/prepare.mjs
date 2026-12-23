import {mkdir,copyFile} from 'node:fs/promises';
const from=new URL('./node_modules/three/',import.meta.url), to=new URL('./site/vendor/',import.meta.url);
await mkdir(to,{recursive:true});
for (const name of ['three.module.js','three.core.js','LICENSE']) {
 const rel=name==='LICENSE'?name:'build/'+name;
 await copyFile(new URL(rel,from),new URL(name==='LICENSE'?'THREE-LICENSE.txt':name,to));
}
console.log('3D assets prepared in site/vendor');
