import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getIP, rateLimit } from '@/utils/rateLimit';
import { signTicket } from '@/server/exam/exam';
import { shuffle } from '@/server/exam/shuffle';
import { drawAttempt } from '@/server/exam/store';

export const dynamic = 'force-dynamic';

// Ids this browser has already been asked, oldest first. Optional: a bad list is simply ignored.
const bodySchema = z.object({ seen: z.array(z.string().max(32)).max(500).default([]) }).catch({ seen: [] });

/** Starts an attempt: returns a random draw of questions WITHOUT the answer key. */
export async function POST(req: Request) {
    if (!rateLimit(`exam-start:${getIP(req)}`, 30, 60_000).success) {
        return NextResponse.json({ error: 'too_many_requests' }, { status: 429 });
    }

    try {
        const { seen } = bodySchema.parse(await req.json().catch(() => null));
        const { settings, questions: picked } = await drawAttempt(seen);

        const questions = picked.map((q) => ({
            id: q.id,
            text: q.text,
            multiple: q.multiple,
            // Option order is shuffled per attempt; ids stay stable so grading does not depend on position
            // "All / none of the above" only makes sense at the end
            options: shuffle(q.options)
                .sort((a, b) => Number(/las anteriores/i.test(a.text)) - Number(/las anteriores/i.test(b.text)))
                .map((o) => ({ id: o.id, text: o.text })),
        }));

        const token = await signTicket({ order: questions.map((q) => q.id), startedAt: Date.now() });

        return NextResponse.json(
            { token, secondsPerQuestion: settings.secondsPerQuestion, questions },
            { headers: { 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        console.error('Exam start failed:', error);
        return NextResponse.json({ error: 'exam_unavailable' }, { status: 500 });
    }
}
