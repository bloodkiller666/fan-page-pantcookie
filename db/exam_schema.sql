-- Tablas del examen (PostgreSQL / Neon).
-- Se puede pegar completo en el "SQL Editor" de Neon y ejecutarlo varias veces sin borrar datos.
-- No guardes aquí preguntas reales: el repositorio es público.

-- Una fila por pregunta
CREATE TABLE IF NOT EXISTS exam_questions (
    id       text    PRIMARY KEY CHECK (char_length(id) BETWEEN 1 AND 32),
    text     text    NOT NULL CHECK (char_length(text) BETWEEN 1 AND 280),
    multiple boolean NOT NULL DEFAULT false,  -- true: varias respuestas correctas y hay que marcarlas todas
    active   boolean NOT NULL DEFAULT true    -- false: la pregunta no sale en el examen
);

-- Las alternativas (de 1 a 4 por pregunta). Las correctas llevan is_correct = true
CREATE TABLE IF NOT EXISTS exam_options (
    question_id text    NOT NULL REFERENCES exam_questions (id) ON DELETE CASCADE ON UPDATE CASCADE,
    id          text    NOT NULL CHECK (id IN ('a', 'b', 'c', 'd')),
    text        text    NOT NULL CHECK (char_length(text) BETWEEN 1 AND 140),
    is_correct  boolean NOT NULL DEFAULT false,
    PRIMARY KEY (question_id, id)
);

-- Ajustes del examen (una sola fila)
CREATE TABLE IF NOT EXISTS exam_settings (
    only_row             boolean          PRIMARY KEY DEFAULT true CHECK (only_row),
    seconds_per_question integer          NOT NULL DEFAULT 15  CHECK (seconds_per_question BETWEEN 5 AND 60),
    pass_min_ratio       double precision NOT NULL DEFAULT 0.5 CHECK (pass_min_ratio BETWEEN 0 AND 1),
    questions_per_run    integer          NOT NULL DEFAULT 20  CHECK (questions_per_run >= 1)
);

INSERT INTO exam_settings (only_row) VALUES (true) ON CONFLICT (only_row) DO NOTHING;
