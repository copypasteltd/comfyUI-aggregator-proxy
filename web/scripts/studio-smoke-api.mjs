/** Owned synthetic API for native frontend acceptance; never connects to a real generation service. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';

const sha = (value) => createHash('sha256').update(value).digest('hex');
export async function acceptanceApi(fixture, report, validate) {
    const state = {
        models: structuredClone(fixture.models), capabilities: structuredClone(fixture.capabilities),
        guard: true, denied: false, holdModels: false, holdUploads: false,
        pendingModels: [], pendingUploads: [], uploads: [], jobs: [], requests: [], failures: [], streamClosed: false,
    };
    const assets = new Map();
    const chunk = Buffer.alloc(1024 * 1024, 0x58), hash = createHash('sha256');
    for (let index = 0; index < 64; index++) hash.update(chunk);
    state.streamMetadata = { id: 'content_' + '8'.repeat(32), bytes: 64 * chunk.length, sha256: hash.digest('hex'), media_type: 'audio/wav', expires_at: Math.floor(Date.now() / 1000) + 28800, metadata: {} };
    const json = (response, status, body, headers = {}) => {
        if (response.destroyed) return;
        response.writeHead(status, { 'Content-Type': 'application/json', ...headers }); response.end(JSON.stringify(body));
    };
    state.releaseModels = () => { state.holdModels = false; for (const send of state.pendingModels.splice(0)) send(); };
    state.releaseUploads = () => { state.holdUploads = false; for (const send of state.pendingUploads.splice(0)) send(); };
    state.changeRelease = (id, reorder = false) => {
        const model = state.models.find((item) => item.id === id), capability = state.capabilities.find((item) => item.id === id);
        if (reorder) model.usage.presets.reverse();
        capability.presets = structuredClone(model.usage.presets); capability.usage = structuredClone(model.usage);
        capability.release = { version: capability.release.version + 1, digest: sha(JSON.stringify(capability)) };
    };
    const server = createServer(async (request, response) => {
        response.setHeader('Access-Control-Allow-Origin', '*');
        response.setHeader('Access-Control-Allow-Headers', request.headers['access-control-request-headers'] || '*');
        response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
        response.setHeader('Access-Control-Expose-Headers', 'X-Studio-Contract,X-Studio-Submission-Lookup,X-Request-ID');
        if (request.method === 'OPTIONS') { response.writeHead(204); response.end(); return; }
        const pathname = new URL(request.url, 'http://fixture.invalid').pathname;
        try {
            assert.equal(request.headers.cookie, undefined, 'Native requests must omit even same-host cookies');
            assert(['Bearer synthetic-158-a', 'Bearer synthetic-158-b'].includes(request.headers.authorization));
            state.requests.push({ method: request.method, path: pathname, cookie: false });
            if (request.method === 'GET' && pathname === '/v1/content/' + state.streamMetadata.id + '/download') {
                response.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': state.streamMetadata.bytes });
                response.on('close', () => { state.streamClosed = true; });
                for (let index = 0; index < 64 && !response.destroyed; index++) {
                    if (!response.write(chunk)) await new Promise((resolve) => {
                        const done = () => { response.removeListener('drain', done); response.removeListener('close', done); resolve(); };
                        response.once('drain', done); response.once('close', done);
                    });
                }
                response.end(); return;
            }
            if (state.denied) return json(response, 403, { error: { code: 'synthetic_denied', message: 'synthetic-158-a private response content' } }, { 'X-Request-ID': 'req_synthetic_denied' });
            if (request.method === 'GET' && pathname === '/v1/access-policy') return json(response, 200, { scopes: fixture.scopes, limits: { rpm: { mode: 'unlimited', value: null } } }, { ...(state.guard ? { 'X-Studio-Contract': '1' } : {}), 'X-Studio-Submission-Lookup': '1' });
            if (request.method === 'GET' && pathname === '/v1/models') {
                const send = () => json(response, 200, { data: state.models });
                if (state.holdModels) { state.pendingModels.push(send); return; } return send();
            }
            if (request.method === 'GET' && pathname === '/v1/capabilities') return json(response, 200, { data: state.capabilities });
            if (request.method === 'GET' && pathname === '/v1/jobs') return json(response, 200, { data: state.jobs, has_more: false, next_cursor: null });
            if (request.method === 'POST' && pathname === '/v1/assets') {
                const incoming = new Request('http://fixture.invalid/upload', { method: 'POST', headers: request.headers, body: Readable.toWeb(request), duplex: 'half' });
                const form = await incoming.formData(), file = form.get('file'); assert(file instanceof Blob);
                const bytes = Buffer.from(await file.arrayBuffer()), key = request.headers['idempotency-key']; assert(key);
                const recorded = assets.get(key);
                const asset = recorded || { id: 'asset_acceptance_' + String(assets.size + 1).padStart(6, '0'), status: 'ready', bytes: file.size, sha256: sha(bytes), media_type: file.type, kind: form.get('kind') || 'image', expires_at: Math.floor(Date.now() / 1000) + 28800 };
                if (recorded) assert.equal(recorded.sha256, sha(bytes)); else assets.set(key, asset);
                state.uploads.push({ key_sha256: sha(key), bytes: bytes.length, sha256: sha(bytes), asset_id: asset.id });
                const send = () => json(response, 200, asset);
                if (state.holdUploads) { state.pendingUploads.push(send); return; } return send();
            }
            if (request.method === 'POST' && pathname === '/v1/jobs/lookup') {
                for await (const _chunk of request) { /* Read only reconciliation; no job is created. */ }
                return json(response, 200, { object: 'generation.submission_lookup', outcome: 'not_observed', job: null });
            }
            if (request.method === 'POST' && pathname === '/v1/jobs') {
                let body = ''; for await (const chunk of request) body += chunk;
                const value = JSON.parse(body), model = state.models.find((item) => item.id === value.model), capability = state.capabilities.find((item) => item.id === value.model);
                assert(state.guard && model && capability); assert.equal(request.headers['x-expected-release-digest'], capability.release.digest);
                assert(validate(model.usage.request_schema, value), 'Submitted synthetic job must validate against the current schema');
                const job = { id: 'job_' + (state.jobs.length + 1).toString(16).padStart(32, '0'), object: 'generation.job', model: value.model, task_type: value.task_type, status: 'succeeded', updated_revision: 1, created_at: Math.floor(Date.now() / 1000), artifacts: [] };
                state.jobs.push(job); report.submissions.push({ job_id: job.id, model: value.model, body_sha256: sha(body), release_digest: capability.release.digest });
                return json(response, 200, job);
            }
            if (request.method === 'GET' && /^\/v1\/jobs\/job_[a-f0-9]{32}$/.test(pathname)) {
                const id = pathname.split('/').at(-1), model = state.models[0];
                return json(response, 200, state.jobs.find((item) => item.id === id) || { id, object: 'generation.job', model: model.id, task_type: model.usage.task_type, status: 'succeeded', updated_revision: 2, created_at: Math.floor(Date.now() / 1000), artifacts: [] });
            }
            throw new Error('Unexpected synthetic API route: ' + request.method + ' ' + pathname);
        } catch (error) { state.failures.push(error.message); json(response, 500, { error: { code: 'fixture_failure', message: 'Synthetic API assertion failed' } }); }
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    return { state, origin: 'http://127.0.0.1:' + server.address().port, async close() { state.releaseModels(); state.releaseUploads(); await new Promise((resolve) => server.close(resolve)); }, listening: () => server.listening };
}
