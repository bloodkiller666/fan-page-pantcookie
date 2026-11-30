import 'server-only';
import { neon } from '@neondatabase/serverless';
import { loadExam } from './exam';
import { pickQuestions } from './pick';
import { ExamQuestion, ExamSettings, questionSchema, settingsSchema } from './schema';
import { shuffle } from './shuffle';
import { DRAW_QUESTIONS, QUESTIONS_BY_ID, READ_SETTINGS } from './sql';

/**
 * Where the questions come from: the database when DATABASE_URL is set (see `pnpm exam:db`),
 * otherwise the exam file. A configured database that fails is an error: it never falls back
 * silently to the example questions.
 */
const database = () => {
    const url = process.env.DATABASE_URL;
    return url ? neon(url) : null;
};

const parseQuestions = (rows: unknown[]) => rows.map((row) => questionSchema.parse(row));

/** Settings plus the random questions of one new attempt. */
export async function drawAttempt(seen: string[]): Promise<{ settings: ExamSettings; questions: ExamQuestion[] }> {
    const sql = database();
    if (!sql) {
        const exam = loadExam();
        return { settings: exam, questions: pickQuestions(exam.questions, exam.questionsPerRun, seen) };
    }
    const settings = settingsSchema.parse((await sql.query(READ_SETTINGS))[0]);
    const rows = await sql.query(DRAW_QUESTIONS, [seen, settings.questionsPerRun]);
    if (!rows.length) throw new Error('The exam database has no active questions.');
    // The query returns them by age: mix them so the order says nothing
    return { settings, questions: shuffle(parseQuestions(rows)) };
}

/** Settings plus the answer key of specific questions, to grade an attempt. */
export async function findQuestions(ids: string[]): Promise<{ settings: ExamSettings; questions: ExamQuestion[] }> {
    const sql = database();
    if (!sql) {
        const exam = loadExam();
        return { settings: exam, questions: exam.questions.filter((q) => ids.includes(q.id)) };
    }
    const [settings, rows] = await Promise.all([sql.query(READ_SETTINGS), sql.query(QUESTIONS_BY_ID, [ids])]);
    return { settings: settingsSchema.parse(settings[0]), questions: parseQuestions(rows) };
}
