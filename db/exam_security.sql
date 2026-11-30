-- Permisos y Row Level Security del examen. Ejecutar DESPUÉS de db/exam_schema.sql, con el
-- usuario dueño (neondb_owner). Se puede repetir sin problemas.
-- Antes de ejecutar: cambia CAMBIAR por una contraseña larga y aleatoria. No la guardes en este archivo.

-- 1. Usuario con el que se conecta la web. Creado por SQL no puede saltarse RLS
--    (los creados desde la consola de Neon sí pueden: no lo crees ahí).
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'exam_app') THEN
        CREATE ROLE exam_app WITH LOGIN PASSWORD 'CAMBIAR';
    END IF;
END
$$;

-- 2. Se quita todo y se concede solo lectura, columna por columna
REVOKE ALL ON exam_questions, exam_options, exam_settings FROM PUBLIC, exam_app;

GRANT USAGE ON SCHEMA public TO exam_app;
GRANT SELECT (id, text, multiple, active) ON exam_questions TO exam_app;
GRANT SELECT (question_id, id, text, is_correct) ON exam_options TO exam_app;
GRANT SELECT (only_row, seconds_per_question, pass_min_ratio, questions_per_run) ON exam_settings TO exam_app;

-- 3. RLS: sin una política que lo permita, nadie (salvo el dueño) ve ni cambia filas
ALTER TABLE exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS exam_app_read ON exam_questions;
CREATE POLICY exam_app_read ON exam_questions FOR SELECT TO exam_app USING (true);

DROP POLICY IF EXISTS exam_app_read ON exam_options;
CREATE POLICY exam_app_read ON exam_options FOR SELECT TO exam_app USING (true);

DROP POLICY IF EXISTS exam_app_read ON exam_settings;
CREATE POLICY exam_app_read ON exam_settings FOR SELECT TO exam_app USING (true);

-- No hay políticas de INSERT, UPDATE ni DELETE: la web no puede modificar nada.
