-- ПР13: SQL-транзакции. Запуск: psql "$DATABASE_URL" -f examples/transaction.sql
-- Выполнять только в учебной базе.

\echo '=== 1. Успешная транзакция: категория + задача, затем COMMIT ==='
BEGIN;
INSERT INTO public.categories (name) VALUES ('Транзакция OK');
INSERT INTO public.tasks (title, priority, category_id)
VALUES ('Задача внутри транзакции', 'high',
        (SELECT id FROM public.categories WHERE name = 'Транзакция OK'));
COMMIT;
SELECT c.name AS category, t.title FROM public.tasks t
JOIN public.categories c ON c.id = t.category_id WHERE c.name = 'Транзакция OK';

\echo '=== 2. Ошибка во второй части: priority нарушает CHECK, затем ROLLBACK ==='
BEGIN;
INSERT INTO public.categories (name) VALUES ('Транзакция FAIL');      -- первая часть: успешна
SELECT count(*) AS "до_ROLLBACK" FROM public.categories WHERE name = 'Транзакция FAIL';
INSERT INTO public.tasks (title, priority, category_id)                -- вторая часть: ошибка
VALUES ('Плохая задача', 'urgent',
        (SELECT id FROM public.categories WHERE name = 'Транзакция FAIL'));
ROLLBACK;

\echo '=== 3. Проверка после отката: первая часть тоже не применилась ==='
SELECT count(*) AS "после_ROLLBACK" FROM public.categories WHERE name = 'Транзакция FAIL';

-- Очистка демонстрационных данных
DELETE FROM public.tasks WHERE title = 'Задача внутри транзакции';
DELETE FROM public.categories WHERE name = 'Транзакция OK';
