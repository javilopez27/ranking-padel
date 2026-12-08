import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseLeagueData } from '../src/services/leagueSchema';
import { readJson } from '../src/services/readJson';

const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = () => JSON.parse(readFileSync(join(root, 'public/league.json'), 'utf8'));

test('security: rejects remote, executable and traversing image URLs', () => {
  for (const url of ['https://tracker.example/photo.png', '//tracker.example/a.png', 'javascript:alert(1)', 'data:image/svg+xml,<svg/>', './fotos_ranking/../a.png', './fotos_ranking/%2e%2e/a.png']) {
    const data = fixture();
    data.players[0].imageUrl = url;
    assert.throws(() => parseLeagueData(data));
  }
  assert.doesNotThrow(() => parseLeagueData(fixture()));
});

test('security: bounds streamed JSON before parsing and rejects non-JSON responses', async () => {
  const headers = { 'content-type': 'application/json' };
  assert.deepEqual(await readJson(new Response('{"ok":true}', { headers })), { ok: true });
  await assert.rejects(readJson(new Response('<html/>')));
  await assert.rejects(readJson(new Response('{}', { status: 500, headers })));
  await assert.rejects(readJson(new Response('invalid', { headers })));
  await assert.rejects(readJson(new Response('{}', { headers: { ...headers, 'content-length': '99999' } }), 16));
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) { controller.enqueue(new Uint8Array(10)); },
    cancel() { cancelled = true; },
  });
  await assert.rejects(readJson(new Response(stream, { headers }), 16));
  assert.equal(cancelled, true);
});

test('security: CSV injection, oversized inputs and duplicate rows fail without changing published data', () => {
  const parent = join(root, 'artifacts');
  mkdirSync(parent, { recursive: true });
  const dir = mkdtempSync(join(parent, 'security-'));
  try {
    for (const path of ['scripts', 'src', 'data', 'public/league.json', 'package.json']) {
      const target = join(dir, path);
      if (path === 'public/league.json') mkdirSync(join(dir, 'public'));
      cpSync(join(root, path), target, { recursive: true });
    }
    const csvPath = join(dir, 'data/resultados.csv');
    const original = readFileSync(csvPath, 'utf8');
    const run = (script: string, inputs = {}) => spawnSync(process.execPath, ['--import', 'tsx', `scripts/${script}.ts`], {
      cwd: dir, encoding: 'utf8', env: { ...process.env, INPUT_MATCH_ID: 'm_4_1', INPUT_STATUS: 'postponed', INPUT_WINNER_TEAM: '', INPUT_SETS: '', INPUT_PLAYED_DATE: '', INPUT_COURT: '', INPUT_POSTPONED_NOTE: '', ...inputs },
    });
    for (const note of ['nota\nm_1_1,completed,1,6-0 6-0,,,', 'x'.repeat(201), 'nota\u0000']) {
      // NUL cannot be passed to a process environment; exercise it in the schema instead.
      if (note.includes('\u0000')) {
        const data = fixture(); data.players[0].name = note;
        assert.throws(() => parseLeagueData(data));
        continue;
      }
      assert.notEqual(run('set-result', { INPUT_POSTPONED_NOTE: note }).status, 0);
      assert.equal(readFileSync(csvPath, 'utf8'), original);
    }
    const published = readFileSync(join(dir, 'public/league.json'), 'utf8');
    writeFileSync(csvPath, original.trimEnd() + '\n' + original.split('\n')[1] + '\n');
    const duplicate = run('apply-results');
    assert.notEqual(duplicate.status, 0);
    assert.match(duplicate.stderr, /duplicados/);
    assert.equal(readFileSync(join(dir, 'public/league.json'), 'utf8'), published);
    for (const invalidCsv of ['', original.replace('id,status', 'status,id'), original + '"unterminated\n']) {
      writeFileSync(csvPath, invalidCsv);
      assert.notEqual(run('apply-results').status, 0);
      assert.equal(readFileSync(join(dir, 'public/league.json'), 'utf8'), published);
    }
    writeFileSync(csvPath, original);
    assert.equal(run('set-result', { INPUT_POSTPONED_NOTE: 'Pendiente, "pista nueva"' }).status, 0);
    assert.equal(run('apply-results').status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
