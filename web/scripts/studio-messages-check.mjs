/** Literal managed-interface coverage plus interpolation parity. User content is excluded. */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { build } from 'esbuild';
const web = fileURLToPath(new URL('../', import.meta.url)), temporary = await mkdtemp(path.join(tmpdir(), 'studio-messages-'));
try {
    const outfile = path.join(temporary, 'messages.mjs');
    await build({ entryPoints: [path.join(web, 'src/i18n/studio-messages.ts')], outfile, bundle: true, platform: 'node', format: 'esm', logLevel: 'warning' });
    const { studioMessages } = await import(pathToFileURL(outfile).href), missing = [], used = new Set();
    const fields = value => [...value.matchAll(/{{([^}]+)}}/g)].map(match => match[1]).sort();
    for (const [key, values] of Object.entries(studioMessages)) for (const value of values) { assert(value, key); assert.deepEqual(fields(key), fields(value), key); }
    async function visit(folder) {
        for (const entry of await readdir(folder, { withFileTypes: true })) {
            const file = path.join(folder, entry.name); if (entry.isDirectory()) { await visit(file); continue; }
            if (!/\.tsx?$/.test(file)) continue; const text = await readFile(file, 'utf8'); if (!text.includes('@/i18n/studio')) continue;
            const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
            function walk(node) {
                let key;
                if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 's' && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) key = node.arguments[0].text;
                if (ts.isJsxAttribute(node) && node.name.getText(source) === 'label' && node.initializer && ts.isStringLiteral(node.initializer) && node.parent.parent.tagName?.getText(source) === 'DeskText') key = node.initializer.text;
                if (key && /[\u3400-\u9fff]/.test(key)) { used.add(key); if (!studioMessages[key]) missing.push({ file: path.relative(web, file), line: source.getLineAndCharacterOfPosition(node.pos).line + 1, key }); }
                ts.forEachChild(node, walk);
            } walk(source);
        }
    } await visit(path.join(web, 'src'));
    assert.deepEqual(missing, [], 'Managed interface keys missing translations: ' + JSON.stringify(missing));
    console.log(JSON.stringify({ passed: true, literal_keys: used.size, translated_keys: Object.keys(studioMessages).length, languages: ['zh-CN', 'en-US', 'ru-RU'], user_content_translated: false }));
} finally { await rm(temporary, { recursive: true, force: true }); }
