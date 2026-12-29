// Node 24; the browser/auth environment is fully mocked. No Firebase access.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { createContext, SourceTextModule, SyntheticModule } from 'node:vm';

const source = stripTypeScriptTypes(readFileSync(new URL('../src/lib/cloudStore.ts', import.meta.url), 'utf8'));
const OWNER = 'legal_advisories_cloud_owner_uid';
const user = uid => ({ uid, getIdToken: async () => `token-${uid}` });
const reply = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });
async function loadStore(fetchHandler = () => reply({value:'',revision:'old'})) {
  const requests = [], events = [], values = new Map([[OWNER, 'alice']]), timers = new Map();
  let sequence = 0;
  const auth = { currentUser: user('alice') };
  const context = createContext({
    console: { warn() {} }, CustomEvent,
    window: { dispatchEvent: e => events.push(e) },
    localStorage: { getItem: key => values.get(key) ?? null, setItem: (key,value) => values.set(key,value), removeItem: key => values.delete(key) },
    setTimeout: callback => { const id = ++sequence; timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id),
    fetch: async (url, options) => { requests.push({url, options}); return fetchHandler(url, options); },
  });
  const authModule = new SyntheticModule(['auth'], function () { this.setExport('auth', auth); }, {context});
  const mod = new SourceTextModule(source, {context});
  await mod.link(specifier => { assert.equal(specifier, './auth'); return authModule; });
  await mod.evaluate();
  return { store: mod.namespace, auth, requests, events, values, timers, async flush() {
    const callbacks = [...timers.values()]; timers.clear(); await Promise.all(callbacks.map(fn => fn()));
  }};
}

test('queued settings and history cannot cross an account switch', async () => {
  const h = await loadStore();
  h.store.pushCloud('settings','private alice');
  h.store.pushChatHistory('workspace-a',[{id:'private alice'}]);
  assert.equal(h.timers.size, 2);
  h.auth.currentUser = user('bob');
  await h.store.claimCloudOwnership('bob');
  await h.flush();
  assert.equal(h.requests.length, 0);
});

test('scope with another account UID cannot enqueue an upload', async () => {
  const h = await loadStore();
  h.store.pushScoped(JSON.stringify(['bob','workspace-a','clients']), 'private bob');
  await h.flush();
  assert.equal(h.requests.length, 0);
});

test('different workspaces do not cancel each other’s history saves', async () => {
  const h = await loadStore((url, options) => options.method === 'PUT' ? reply({revision:'new'}) : reply({items:[],revision:'initial'}));
  h.store.pushChatHistory('workspace-a', [{id:'a'}]);
  h.store.pushChatHistory('workspace-b', [{id:'b'}]);
  await h.flush();
  const writes = h.requests.filter(r => r.options.method === 'PUT').map(r=>JSON.parse(r.options.body));
  assert.deepEqual(writes.map(w=>w.workspace).sort(), ['workspace-a','workspace-b']);
  assert.ok(writes.every(w=>w.revision === 'initial'));
});

test('without a baseline, existing remote data is not overwritten', async () => {
  const h = await loadStore(() => reply({value:'remote',revision:'remote-rev'}));
  h.store.pushCloud('settings','local');
  await h.flush();
  assert.equal(h.requests.filter(r=>r.options.method==='PUT').length,0);
  assert.equal(h.events[0].type, 'cloud-sync-conflict');
});

test('a stale remote revision is reported and local cache remains unchanged', async () => {
  const h = await loadStore((url, options) => options.method === 'PUT' ? reply({error:'conflict'},409) : reply({value:'remote',revision:'old'}));
  await h.store.pullCloud('settings');
  h.values.set('local-test-value','my unsent changes');
  h.store.pushCloud('settings','my unsent changes');
  await h.flush();
  const write = h.requests.find(r=>r.options.method==='PUT');
  assert.equal(JSON.parse(write.options.body).revision,'old');
  assert.equal(h.events[0].detail.status,409);
  assert.equal(h.values.get('local-test-value'),'my unsent changes');
});

test('failed fetch is not treated as an empty record and uploaded over', async () => {
  const h = await loadStore(() => reply({},503));
  const scope = JSON.stringify(['alice','workspace-a','clients']);
  h.values.set(scope,JSON.stringify([{id:'local'}]));
  await h.store.syncScopedList(scope,()=>assert.fail('must not apply unknown remote state'));
  await h.flush();
  assert.equal(h.requests.filter(r=>r.options.method==='PUT').length,0);
  assert.equal(h.values.get(scope),JSON.stringify([{id:'local'}]));
});
