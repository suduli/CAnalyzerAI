// Run with: node tests/test-openrouter.test.js  (no network, no real key)
const assert = require('assert');
const path = require('path');
const { testOpenRouterAPI, MODELS } = require(path.join(__dirname, '..', 'test-openrouter.js'));

const quiet = () => {};
const ok = (content) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) });
const httpError = (status, message) => ({ ok: false, status, json: async () => ({ error: { message } }) });

(async () => {
    // Missing key fails closed and never calls the API.
    let calls = 0;
    assert.strictEqual(await testOpenRouterAPI({ apiKey: '', fetchImpl: () => { calls++; }, log: quiet }), false);
    assert.strictEqual(calls, 0);

    // All models answer.
    assert.strictEqual(await testOpenRouterAPI({ apiKey: 'k', fetchImpl: async () => ok('hi'), log: quiet }), true);

    // An HTTP error on any model fails the run.
    let n = 0;
    assert.strictEqual(await testOpenRouterAPI({
        apiKey: 'k', fetchImpl: async () => (n++ === 1 ? httpError(401, 'bad key') : ok('hi')), log: quiet
    }), false);

    // A network error fails the run.
    assert.strictEqual(await testOpenRouterAPI({
        apiKey: 'k', fetchImpl: async () => { throw new Error('offline'); }, log: quiet
    }), false);

    // The key never appears in the output.
    const lines = [];
    await testOpenRouterAPI({ apiKey: 'secret-key-123', fetchImpl: async () => ok('hi'), log: (l) => lines.push(l) });
    assert.ok(!lines.join('\n').includes('secret-key-123'));

    assert.strictEqual(MODELS.length, 3);
    console.log('test-openrouter.test.js: all checks passed');
})().catch((e) => { console.error(e); process.exitCode = 1; });
