import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base=new URL('../public/lessons/inside-a-cell/audio/',import.meta.url);
test('published voice pack has three distinct recorded characters and complete dialogue assets',async()=>{
 const pack=JSON.parse(await readFile(new URL('manifest.json',base)));
 assert.equal(pack.engine,'kokoro');
 assert.equal(new Set(Object.values(pack.cues).map(c=>c.voice)).size,3);
 for(const ids of Object.values(pack.dialogues))for(const id of ids)assert.ok(pack.cues[id],id);
 for(const cue of Object.values(pack.cues)){
  const bytes=await readFile(new URL(cue.file,base));
  assert.ok(cue.duration>.15);assert.ok(bytes.length>1000);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),cue.sha256);
 }
});
