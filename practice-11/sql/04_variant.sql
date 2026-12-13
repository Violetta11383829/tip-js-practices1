-- Вариант 6: невыполненные задачи категории «Проект», кроме задач низкого приоритета.
-- Ожидаемый результат на исходном наборе: id 4, 28, 34. Запрос ничего не изменяет.
SELECT t.id, t.title, t.completed, t.priority, c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
WHERE c.name = 'Проект'
  AND t.completed = false
  AND t.priority <> 'low'
ORDER BY t.id;
