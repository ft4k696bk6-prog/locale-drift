#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { check, snapshot } from '../index.js';

function read(file) {
  try { return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }
  catch { throw new Error('Cannot read JSON input: ' + JSON.stringify(file)); }
}
function run([command, source, ...rest]) {
  if (command === 'snapshot' && source && !rest.length) {
    console.log(JSON.stringify(snapshot(read(source)), null, 2));
    return;
  }
  if (command !== 'check' || !source || !(rest.length === 1 ||
      (rest.length === 3 && rest[1] === '--baseline' && rest[2]))) {
    throw new Error('Usage: locale-drift snapshot SOURCE | check SOURCE TARGET [--baseline FILE]');
  }
  const results = check(read(source), read(rest[0]), {
    baseline: rest[2] ? read(rest[2]) : undefined
  });
  console.log(JSON.stringify(results, null, 2));
  if (results.length) process.exitCode = 1;
}
try { run(process.argv.slice(2)); }
catch (error) {
  console.error(JSON.stringify({ error: error.message }));
  process.exitCode = 2;
}
