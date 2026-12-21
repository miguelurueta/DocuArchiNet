-- DOC-135. Execute in the selected DA database; SELECT/SHOW/EXPLAIN only.
-- These are plans, not a benchmark or an instruction to add indexes.
-- Synthetic literals avoid persisting document values. Do not run load here.
SELECT VERSION() AS mysql_version, DATABASE() AS selected_database,
       @@character_set_connection AS connection_charset,
       @@collation_connection AS connection_collation,
       @@key_buffer_size AS myisam_key_buffer_bytes;
SHOW TABLE STATUS LIKE 'mercantil';
SHOW INDEX FROM mercantil;

-- Fallback currently available in BuildSuggestions: CAST + contains.
EXPLAIN SELECT DISTINCT CAST(RAZONSOCIAL AS CHAR) AS sugerencia
FROM mercantil
WHERE DBT <= 1 AND CAST(RAZONSOCIAL AS CHAR) LIKE '%DOC135_NO_MATCH%' ESCAPE '!'
ORDER BY sugerencia LIMIT 15;

-- Current covering phase: candidates still require the product eligibility check.
EXPLAIN SELECT RAZONSOCIAL AS candidate_value
FROM mercantil
WHERE RAZONSOCIAL LIKE '%DOC135_NO_MATCH%' ESCAPE '!'
GROUP BY RAZONSOCIAL HAVING COUNT(*) > 0 ORDER BY RAZONSOCIAL LIMIT 32;

-- Proposed prefix: different autocomplete semantics, pending user decision.
EXPLAIN SELECT DISTINCT RAZONSOCIAL AS sugerencia
FROM mercantil
WHERE DBT <= 1 AND RAZONSOCIAL LIKE 'DOC135_NO_MATCH%' ESCAPE '!'
ORDER BY RAZONSOCIAL LIMIT 15;

EXPLAIN SELECT DISTINCT NITCEDULA AS sugerencia
FROM mercantil
WHERE DBT <= 1 AND NITCEDULA LIKE '9999999999999999%' ESCAPE '!'
ORDER BY NITCEDULA LIMIT 15;

-- The final document query uses Exacto independently of autocomplete.
EXPLAIN SELECT ID FROM mercantil
WHERE DBT <= 1 AND NITCEDULA = '9999999999999999'
ORDER BY ID LIMIT 51;
