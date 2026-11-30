// Loads the real exam into the Neon database without putting questions or answers in the repository.
//   1. Write them in private/exam.json (same shape as src/server/exam/questions.json). That folder is ignored by git.
//   2. Put DATABASE_ADMIN_URL (the owner connection, local only) in .env.local (ignored by git).
//   3. Run: pnpm exam:db
// Running it again updates the questions; the ones removed from the file are switched off.
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { examSchema } from '../src/server/exam/schema.ts';
import { DEACTIVATE_OTHERS, DELETE_OPTIONS, SAVE_OPTION, SAVE_QUESTION, SAVE_SETTINGS } from '../src/server/exam/sql.ts';

// The same tables you can create by hand in the SQL editor
const schema = readFileSync('db/exam_schema.sql', 'utf8')
    .replace(/--.*$/gm, '')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);

const source = process.argv[2] ?? 'private/exam.json';
const fail = (message) => {
    console.error(message);
    process.exit(1);
};

// Writing needs the owner: the web user in DATABASE_URL is read only (db/exam_security.sql)
const connection = process.env.DATABASE_ADMIN_URL || process.env.DATABASE_URL;
if (!connection) fail('Falta DATABASE_ADMIN_URL. Añádela en .env.local.');

let exam;
try {
    // Windows editors may add a byte order mark
    exam = JSON.parse(readFileSync(source, 'utf8').replace(/^﻿/, ''));
} catch (error) {
    fail(`No se pudo leer ${source}: ${error.message}`);
}

const result = examSchema.safeParse(exam);
if (!result.success) {
    fail(['El examen tiene errores:', ...result.error.issues.map((i) => `  - ${i.path.join('.') || '(general)'}: ${i.message}`)].join('\n'));
}
const { questions, secondsPerQuestion, passMinRatio, questionsPerRun } = result.data;

try {
    const sql = neon(connection);
    // One transaction: either everything is loaded or nothing changes
    await sql.transaction([
        ...schema.map((statement) => sql.query(statement)),
        sql.query(SAVE_SETTINGS, [secondsPerQuestion, passMinRatio, questionsPerRun]),
        ...questions.flatMap((q) => [
            sql.query(SAVE_QUESTION, [q.id, q.text, q.multiple]),
            sql.query(DELETE_OPTIONS, [q.id]),
            ...q.options.map((o) => sql.query(SAVE_OPTION, [q.id, o.id, o.text, o.correct])),
        ]),
        sql.query(DEACTIVATE_OTHERS, [questions.map((q) => q.id)]),
    ]);
} catch (error) {
    fail(`No se pudo cargar en la base de datos: ${error.message}`);
}

console.log(`Correcto: ${questions.length} preguntas cargadas, ${questionsPerRun} por intento.`);
if (questions.length < questionsPerRun * 2) console.log(`Aviso: con menos de ${questionsPerRun * 2} preguntas, dos intentos seguidos repetirán algunas.`);
