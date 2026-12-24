import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NomadEngine } from '../src/index.ts';

function recorder() {
  const posted: string[] = [];
  const fetchImpl = async (_url: string, init?: RequestInit) => {
    if (init?.method === 'POST') { posted.push(String(init.body)); return new Response('{"EvalID":"e"}'); }
    return new Response('', { status: 404 });
  };
  return { posted, fetchImpl: fetchImpl as typeof fetch };
}

const good = { path: 'web', kind: 'formula', fn: '(ctx) => ({ Job: { TaskGroups: [{ Name: "web", Count: 1, Tasks: [] }] } })' };

for (const [name, fn] of [
  ['throws', '(ctx) => ({ TaskGroups: ctx.missing.field })'],
  ['returns no job', '(ctx) => ctx.never ? { TaskGroups: [] } : null'],
] as const) {
  test(`apply registers nothing when a formula ${name}`, async () => {
    const { posted, fetchImpl } = recorder();
    const engine = new NomadEngine({ config: { address: 'http://nomad:4646' }, fetchImpl });
    await assert.rejects(engine.apply({ name: 's', cells: [good, { path: 'db', kind: 'formula', fn }] }));
    assert.deepEqual(posted, []);
  });
}
