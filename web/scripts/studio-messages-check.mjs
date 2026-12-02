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
                if (ts.isVariableDeclaration(node) && ['fieldLabels', 'textLabels'].includes(node.name.getText(source)) && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
                    for (const property of node.initializer.properties) if (ts.isPropertyAssignment(property) && ts.isStringLiteral(property.initializer)) {
                        const value = property.initializer.text; used.add(value); if (!studioMessages[value]) missing.push({ file: path.relative(web, file), key: value });
                    }
                }
                if (key && /[\u3400-\u9fff]/.test(key)) { used.add(key); if (!studioMessages[key]) missing.push({ file: path.relative(web, file), line: source.getLineAndCharacterOfPosition(node.pos).line + 1, key }); }
                ts.forEachChild(node, walk);
            } walk(source);
        }
    } await visit(path.join(web, 'src'));
    const dsh = path.join(web, 'src/pages/studio/desk/dsh');
    const { RU } = await import(pathToFileURL(path.join(dsh, 'ru.js'))), { EN } = await import(pathToFileURL(path.join(dsh, 'en/index.js'))), { EXTRA_EN } = await import(pathToFileURL(path.join(dsh, 'extra-en.js')));
    const referenceKeys = new Set();
    for (const folder of [dsh, path.dirname(dsh)]) for (const entry of await readdir(folder)) {
        if (!/\.jsx?$/.test(entry) || ['presets.js', 'preset-ru.js', 'ru.js', 'extra-en.js'].includes(entry)) continue;
        const source = ts.createSourceFile(entry, await readFile(path.join(folder, entry), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
        const add = node => { if (ts.isStringLiteral(node) && /[\u3400-\u9fff]/.test(node.text)) referenceKeys.add(node.text); else if (ts.isConditionalExpression(node)) { add(node.whenTrue); add(node.whenFalse); } };
        const walk = node => { if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't' && node.arguments[0]) add(node.arguments[0]); ts.forEachChild(node, walk); }; walk(source);
    }
    for (const key of referenceKeys) {
        const normalized = key.replace(/(?<!\{)\{(\w+)\}(?!\})/g, '{{$1}}'); if (studioMessages[normalized]) continue;
        assert(Object.hasOwn(RU, key), 'Russian reference view: ' + key); assert(Object.hasOwn(EXTRA_EN, key) || Object.hasOwn(EN, key), 'English reference view: ' + key);
        const placeholders = value => [...value.matchAll(/\{\{(\w+)\}\}|\{(\w+)\}/g)].map(row => row[1] || row[2]).sort();
        // Upstream date calls supply both m and mon; English also uses the
        // explicitly supplied plural suffix s, which Russian does not need.
        const allowed = new Set([...placeholders(key), 's', ...(key.includes('{m}') ? ['mon'] : [])]);
        for (const [locale,value] of [['Russian',RU[key]],['English',EXTRA_EN[key] ?? EN[key]]]) for (const field of placeholders(value)) assert(allowed.has(field), locale + ' interpolation: ' + key + ' / ' + field);
    }
    assert.deepEqual(missing, [], 'Managed interface keys missing translations: ' + JSON.stringify(missing));
    console.log(JSON.stringify({ passed: true, literal_keys: used.size, reference_view_keys: referenceKeys.size, translated_keys: Object.keys(studioMessages).length, languages: ['zh-CN', 'en-US', 'ru-RU'], user_content_translated: false }));
} finally { await rm(temporary, { recursive: true, force: true }); }
