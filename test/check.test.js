import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { check, snapshot } from '../index.js';

const codes = (...args) => check(...args).map(x => x.code);
const cli = (...args) => spawnSync(process.execPath, ['bin/locale-drift.js', ...args], {encoding:'utf8'});
test('accepts reordered named fields', () => {
  assert.deepEqual(check({x:'{{a}} {b} %(c)s'}, {x:'%(c)s {b} {{ a }}'}), []);
});
test('retains occurrence counts and syntax', () => {
  for (const target of ['{a}', '{{a}} {{a}}', '{a} {b}']) {
    assert.deepEqual(codes({x:'{a} {a}'}, {x:target}), ['placeholders']);
  }
});
test('orders nested failures and extras', () => {
  assert.deepEqual(codes({z:'Z', a:{b:'B'}}, {a:{b:'  '}, c:'C'}), ['empty','missing','extra']);
});
test('does not conflate dotted keys or slashes with nesting', () => {
  const keys = {'a/b':'1', a:{b:'2'}, 'a.b':'3', '~':'4'};
  assert.deepEqual(Object.keys(snapshot(keys)), ['/a/b','/a.b','/a~1b','/~0']);
});
test('treats reserved property names as data', () => {
  const data = JSON.parse('{"__proto__":"Hello","constructor":"Hello"}');
  assert.equal(check(data, {}).length, 2);
  assert.deepEqual(check(data, data, {baseline:snapshot(data)}), []);
});
test('source changes require a fresh review, even when keys match', () => {
  const baseline = snapshot({greet:'Hi'});
  const src = {greet:'Hello', exit:'Exit'};
  assert.deepEqual(codes(src, {greet:'Cześć', exit:'Wyjdź'}, {baseline}), ['unreviewed','stale']);
  assert.deepEqual(check(src, src, {baseline:snapshot(src)}), []);
});
test('invalid input fails explicitly', () => {
  for (const x of [null, [], 1, {}, {a:null}, {a:' '}, {a:{}}, {a:[]}]) assert.throws(()=>check(x,{}));
  assert.throws(()=>check({x:'ok'}, {}, {baseline:{'/x':'bad'}}));
  assert.throws(()=>check({x:'ok'}, {x:true}));
});
test('findings never echo the translated text', () => {
  assert.ok(!JSON.stringify(check({a:'{email}'}, {a:'sample copy'})).includes('sample copy'));
});
test('CLI demo passes and snapshot round trips', () => {
  assert.equal(cli('check','example/source.json','example/fr.json','--baseline','example/baseline.json').status, 0);
  assert.equal(Object.keys(JSON.parse(cli('snapshot','example/source.json').stdout)).length, 3);
});
test('CLI distinguishes findings from invalid calls and unreadable input', () => {
  const r = cli('check','example/source.json','example/broken.json');
  assert.equal(r.status, 1);
  assert.equal(JSON.parse(r.stdout).length, 4);
  assert.equal(cli('check','example/source.json','unknown.json').status, 2);
  assert.equal(cli('check').status, 2);
  assert.equal(cli('snapshot','index.js').status, 2);
});
