import 'server-only';
import { createHash } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import raw from './questions.json';
import { Exam, examSchema } from './schema';

/**
 * The answer key lives here, on the server. Nothing in this folder is imported by client code,
 * and the signed token below never carries the key, so it is not in the browser bundle,
 * the network tab or the page source.
 *
 * To keep the key out of the repository too, load the questions into the database (store.ts) or set
 * EXAM_JSON_BASE64 (the same JSON, base64-encoded), which takes priority over questions.json.
 */
let cached: Exam | null = null;

export function loadExam(): Exam {
    if (cached) return cached;
    const encoded = process.env.EXAM_JSON_BASE64;
    const source = encoded ? JSON.parse(Buffer.from(encoded, 'base64').toString('utf8')) : raw;
    cached = examSchema.parse(source);
    return cached;
}

/**
 * Signing key for the attempt ticket. EXAM_TOKEN_SECRET is optional: without it the key is derived
 * from DATABASE_URL (a server secret) or, without a database, from the exam itself, so every server
 * instance agrees. The ticket only fixes question order and start time; grading never reveals answers.
 */
const secret = () => {
    const value = process.env.EXAM_TOKEN_SECRET;
    if (value && value.length >= 32) return new TextEncoder().encode(value);
    const seed = process.env.DATABASE_URL || JSON.stringify(loadExam());
    return new Uint8Array(createHash('sha256').update(`exam-ticket:${seed}`).digest());
};

export interface ExamTicket {
    /** Question ids in the order they were asked. */
    order: string[];
    startedAt: number;
}

export async function signTicket(ticket: ExamTicket): Promise<string> {
    return new SignJWT({ order: ticket.order, startedAt: ticket.startedAt })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('45m')
        .sign(secret());
}

export async function readTicket(token: string): Promise<ExamTicket | null> {
    try {
        const { payload } = await jwtVerify(token, secret());
        if (!Array.isArray(payload.order) || typeof payload.startedAt !== 'number') return null;
        return { order: payload.order as string[], startedAt: payload.startedAt };
    } catch {
        return null;
    }
}
