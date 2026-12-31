import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const url='https://github.com/we-used-to-be/Fireworks-Simulator';
test('offline settings provide a safe external project repository link',()=>{
 for(const path of ['../src/index.html']){
  const html=readFileSync(new URL(path,import.meta.url),'utf8');
  const settings=html.match(/<dialog id="panel"[\s\S]*?<\/dialog>/)?.[0];
  assert.ok(settings,path);
  const links=[...settings.matchAll(/<a\b[^>]*class="project-repository-link"[^>]*>[\s\S]*?<\/a>/g)];
  assert.equal(links.length,1,path);const link=links[0][0];
  assert.ok(link.includes(`href="${url}"`));assert.match(link,/target="_blank"/);assert.match(link,/rel="noopener noreferrer"/);assert.match(link,/项目仓库/);assert.match(link,/aria-hidden="true"/);assert.doesNotMatch(link,/开源代码/);
 }
});
