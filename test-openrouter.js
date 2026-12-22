#!/usr/bin/env node

/**
 * Quick OpenRouter API Test Script (Node.js 18 or newer)
 *
 * Usage:
 *   OPENROUTER_API_KEY=... node test-openrouter.js
 *
 * The key is read only from the OPENROUTER_API_KEY environment variable and
 * is never printed. The script exits with code 1 if the key is missing or
 * any model check fails. For a browser check, use openrouter-diagnostic.html.
 */

const MODELS = [
    'google/gemini-2.0-flash-exp:free',
    'google/gemini-2.5-flash:free',
    'meta-llama/llama-3.1-8b-instruct:free'
];

async function testOpenRouterAPI({ apiKey = process.env.OPENROUTER_API_KEY, fetchImpl = globalThis.fetch, log = console.log } = {}) {
    log('🔍 OpenRouter API Quick Test\n');

    if (!apiKey) {
        log('❌ OPENROUTER_API_KEY is not set. Set it in your environment and run again.');
        return false;
    }
    if (typeof fetchImpl !== 'function') {
        log('❌ This script needs Node.js 18 or newer (built-in fetch).');
        return false;
    }

    let allPassed = true;
    for (const model of MODELS) {
        log(`\n🧪 Testing model: ${model}`);
        try {
            const response = await fetchImpl('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://localhost:3000',
                    'X-Title': 'API Test Script'
                },
                body: JSON.stringify({
                    model,
                    messages: [{ role: 'user', content: 'Hello! Please respond with "API test successful"' }],
                    temperature: 0.1,
                    max_tokens: 100
                })
            });

            if (response.ok) {
                const data = await response.json();
                const content = data.choices?.[0]?.message?.content || 'No content';
                log(`✅ Success: ${content}`);
            } else {
                allPassed = false;
                let message = 'Unknown error';
                try {
                    const errorData = await response.json();
                    message = errorData.error?.message || message;
                } catch {
                    // Body was not JSON; keep the generic message.
                }
                log(`❌ Failed (${response.status}): ${message}`);
            }
        } catch (error) {
            allPassed = false;
            log(`❌ Network error: ${error.message}`);
        }
    }

    log('\n✨ Test completed!');
    return allPassed;
}

module.exports = { testOpenRouterAPI, MODELS };

if (require.main === module) {
    testOpenRouterAPI().then((ok) => {
        process.exitCode = ok ? 0 : 1;
    });
}
