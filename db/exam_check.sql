-- Preguntas mal cargadas. El examen no las muestra; si no devuelve filas, está todo bien.
SELECT q.id,
       q.text,
       count(o.id)                                AS alternativas,
       count(o.id) FILTER (WHERE o.is_correct)    AS correctas,
       CASE
           WHEN count(o.id) = 0 THEN 'sin alternativas'
           WHEN count(o.id) FILTER (WHERE o.is_correct) = 0 THEN 'ninguna correcta'
           ELSE 'varias correctas, pero multiple = false'
       END                                        AS problema
FROM exam_questions q
LEFT JOIN exam_options o ON o.question_id = q.id
WHERE q.active
GROUP BY q.id
HAVING count(o.id) FILTER (WHERE o.is_correct) = 0
    OR (NOT q.multiple AND count(o.id) FILTER (WHERE o.is_correct) > 1)
ORDER BY q.id;
