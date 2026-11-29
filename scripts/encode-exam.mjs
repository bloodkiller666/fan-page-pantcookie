// Prepares the real exam for the hosting without putting questions or answers in the repository.
//   1. Write them in private/exam.json (same shape as src/server/exam/questions.json). That folder is ignored by git.
//   2. Run: pnpm exam:encode
//   3. Paste the content of private/exam.base64.txt into the EXAM_JSON_BASE64 variable of the hosting.
import { readFileSync, writeFileSync } from 'node:fs';
import { examSchema } from '../src/server/exam/schema.ts';

const source = process.argv[2] ?? 'private/exam.json';
const target = 'private/exam.base64.txt';

let exam;
try {
    exam = JSON.parse(readFileSync(source, 'utf8').replace(/^﻿/, ''));
} catch (error) {
    console.error(`No se pudo leer ${source}: ${error.message}`);
    process.exit(1);
}

const result = examSchema.safeParse(exam);
if (!result.success) {
    console.error('El examen tiene errores:');
    for (const issue of result.error.issues) console.error(`  - ${issue.path.join('.') || '(general)'}: ${issue.message}`);
    process.exit(1);
}

const encoded = Buffer.from(JSON.stringify(result.data), 'utf8').toString('base64');
writeFileSync(target, encoded);
console.log(`Correcto: ${result.data.questions.length} preguntas. Valor guardado en ${target} (${(encoded.length / 1024).toFixed(1)} KB).`);
