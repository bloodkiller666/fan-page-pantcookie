// Every query of the exam database (PostgreSQL / Neon). Shared by the server and scripts/seed-exam.mjs.
// The tables are defined in db/exam_schema.sql.

export const SAVE_SETTINGS = `
    INSERT INTO exam_settings (only_row, seconds_per_question, pass_min_ratio, questions_per_run)
    VALUES (true, $1, $2, $3)
    ON CONFLICT (only_row) DO UPDATE SET
        seconds_per_question = EXCLUDED.seconds_per_question,
        pass_min_ratio = EXCLUDED.pass_min_ratio,
        questions_per_run = EXCLUDED.questions_per_run`;

export const SAVE_QUESTION = `
    INSERT INTO exam_questions (id, text, multiple, active)
    VALUES ($1, $2, $3, true)
    ON CONFLICT (id) DO UPDATE SET text = EXCLUDED.text, multiple = EXCLUDED.multiple, active = true`;

export const DELETE_OPTIONS = `DELETE FROM exam_options WHERE question_id = $1`;

export const SAVE_OPTION = `INSERT INTO exam_options (question_id, id, text, is_correct) VALUES ($1, $2, $3, $4)`;

/** Questions that are no longer in the file are switched off, not deleted. $1: ids to keep. */
export const DEACTIVATE_OTHERS = `UPDATE exam_questions SET active = false WHERE NOT (id = ANY($1::text[]))`;

export const READ_SETTINGS = `
    SELECT seconds_per_question AS "secondsPerQuestion", pass_min_ratio AS "passMinRatio",
           questions_per_run AS "questionsPerRun"
    FROM exam_settings`;

const QUESTION_WITH_OPTIONS = `
    SELECT q.id, q.text, q.multiple,
           json_agg(json_build_object('id', o.id, 'text', o.text, 'correct', o.is_correct) ORDER BY o.id) AS options
    FROM exam_questions q
    JOIN exam_options o ON o.question_id = q.id`;

/**
 * Random draw. $1: ids already shown to this browser, oldest first. $2: how many.
 * Never-seen questions come first (array_position is NULL), then the ones seen longest ago.
 * Badly loaded questions (no correct option, or several in a single-answer one) are left out.
 */
export const DRAW_QUESTIONS = `${QUESTION_WITH_OPTIONS}
    WHERE q.active
    GROUP BY q.id
    HAVING bool_or(o.is_correct) AND (q.multiple OR count(*) FILTER (WHERE o.is_correct) = 1)
    ORDER BY array_position($1::text[], q.id) ASC NULLS FIRST, random()
    LIMIT $2`;

export const QUESTIONS_BY_ID = `${QUESTION_WITH_OPTIONS}
    WHERE q.id = ANY($1::text[])
    GROUP BY q.id`;
