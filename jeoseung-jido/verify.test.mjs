import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {allRead,historyCards,archiveNote} from './site/history.mjs';
import {E,endings} from './site/modern-story.mjs';
test('all distinct registry cards are necessary',()=>{
 const ids=historyCards.map(x=>x.id);
 assert.equal(new Set(ids).size,3);
 for(const key of ids) assert.equal(allRead(ids.filter(x=>x!==key)),false);
 assert.equal(allRead(ids),true);
 assert.match(archiveNote,/입증하지 않는다/);
});
test('six clues and three endings',()=>{
 assert.equal(Object.keys(E).length,6);
 assert.equal(Object.keys(endings).length,3);
});
test('module syntax and local asset references',async()=>{
 const files=['game','history','models','modern-models','modern-story','people','software'];
 for(const f of files)execFileSync(process.execPath,['--check','site/'+f+'.mjs']);
 for(const f of ['index.html','classic.html','references.html','vendor/three.module.js','vendor/three.core.js','vendor/THREE-LICENSE.txt'])assert.ok((await readFile(new URL('site/'+f,import.meta.url))).byteLength);
});
