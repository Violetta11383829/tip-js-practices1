-- Q1: все задачи с названием категории (JOIN), порядок по id задачи. Результат: 12 строк.
SELECT t.id, t.title, t.completed, t.priority, t.category_id, c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
ORDER BY t.id;

-- Q2: невыполненные задачи высокого приоритета в категории 2. Результат: id 4 и 34.
SELECT t.id, t.title, t.completed, t.priority, t.category_id
FROM public.tasks AS t
WHERE t.completed = false
  AND t.priority = 'high'
  AND t.category_id = 2
ORDER BY t.id;

-- Q3: название содержит ПРОВЕР без учёта регистра. Результат: id 7 и 16.
-- ILIKE: символы % и _ внутри шаблона служебные; здесь шаблон фиксирован учебным словом.
SELECT t.id, t.title
FROM public.tasks AS t
WHERE t.title ILIKE '%ПРОВЕР%'
ORDER BY t.id;

-- Q4: число задач в каждой категории, включая категории без задач (LEFT JOIN).
-- count(t.id), а не count(*): у пустой категории строка есть, но t.id равен NULL, поэтому счёт 0.
SELECT c.id AS category_id, c.name, count(t.id) AS task_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5: число выполненных и невыполненных задач в каждой категории.
SELECT c.id AS category_id, c.name,
       count(t.id) FILTER (WHERE t.completed) AS completed_count,
       count(t.id) FILTER (WHERE NOT t.completed) AS active_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6: категории, у которых не менее четырёх задач (HAVING).
-- WHERE фильтрует строки до группировки, HAVING фильтрует уже сформированные группы.
SELECT c.id AS category_id, c.name, count(t.id) AS task_count
FROM public.categories AS c
JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7: задача id 4 с именами полей API: category_id выводится как "categoryId".
-- Двойные кавычки сохраняют регистр алиаса (без них PostgreSQL привёл бы его к нижнему).
SELECT t.id, t.title, t.completed, t.priority, t.category_id AS "categoryId"
FROM public.tasks AS t
WHERE t.id = 4
ORDER BY t.id;

-- Q8 (для КР 4): все невыполненные задачи высокого приоритета, порядок создания.
-- В таблице нет отдельного столбца с датой: identity-столбец id растёт при каждой вставке,
-- поэтому ORDER BY id означает порядок создания. Результат на исходных данных: id 4, 13, 34.
SELECT t.id, t.title, t.completed, t.priority, t.category_id
FROM public.tasks AS t
WHERE t.completed = false
  AND t.priority = 'high'
ORDER BY t.id;
