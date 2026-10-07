# Istanbul Guide — SPEC

Главный источник требований проекта. Агент сверяется с этим файлом перед любой задачей.
Требования собраны из существующих источников (архитектурные решения владельца, история коммитов,
комментарии в коде и схеме БД) — новые требования не выдумывались. Всё, что выведено, а не
подтверждено владельцем, помечено **[assumption]**.

> ⚠️ Исходный архитектурный документ `~/.claude/plans/wild-hopping-pearl.md`, на который ссылаются
> комментарии в коде («architecture doc section N»), **на этой машине отсутствует**. Этот SPEC — его
> замена; если документ найдётся, его нужно сверить с этим файлом (см. TASKS.md, H-4).

---

## 1. Цель продукта

Istanbul Guide — автоматически обновляемый контент-сайт о Стамбуле на **английском и турецком**:
события, рестораны, кафе, музеи, достопримечательности, районные гайды, «скрытые жемчужины».
Ориентиры по формату: KudaGo, TimeOut, Tripadvisor, Secret London.

Ключевая идея: контент собирается из внешних источников парсерами и проходит AI-конвейер
(очистка → категоризация → дедупликация → написание → перевод → SEO → оценка качества), после чего
публикуется автоматически или попадает в очередь ручной модерации.

Продакшн: https://istanbul-guide-delta.vercel.app (Vercel + Supabase Postgres, регион Frankfurt).
Репозиторий: `git@github.com:julia285/istanbul-guide.git`.

## 2. Подтверждённые продуктовые решения (от владельца)

| # | Решение |
|---|---------|
| D1 | **Бюджет — bootstrapped.** Предпочитать бесплатные/дешёвые тарифы и меньше вендоров, а не максимальную масштабируемость. |
| D2 | **Легальность источников — API/партнёрство в первую очередь**, скрапинг только как fallback, с уважением к robots.txt/ToS и с атрибуцией источника. |
| D3 | **Запуск узким MVP:** сначала Events + Restaurants (5–10 источников), доказать полный автоматический конвейер (parse → AI → publish), потом расширять на остальные ~18 разделов. |
| D4 | **AI-провайдеры — мульти-провайдер** (Claude + OpenAI), по агентам по силе/цене. Фактически реализован только Claude. |
| D5 | ~20 «разделов» (Events, Hidden Gems, Free Events, Nightlife…) — **не отдельные типы контента**, а фильтры таксономии (category/district/tags) поверх 4 базовых типов: **Place, Event, Article, Guide** (Guide = `Article.type = GUIDE`). |
| D6 | **Writer Agent никогда не видит сырой скрапнутый текст** — только очищенные структурированные факты. Так структурно обеспечивается «никогда не копировать текст источника». |
| D7 | Никогда не выдумывать факты/URL/адреса. Ручной контент — только по проверенным источникам (Michelin, официальные сайты, авторитетная местная пресса). |
| D8 | Новый контент, добавленный вручную/агентом, попадает в **REVIEW/DRAFT**, а не сразу в PUBLISHED, пока владелец не одобрит. |
| D9 | Supabase = Postgres + PostGIS + pgvector (+ Storage/Auth в планах) — один вендор. |
| D10 | Cloudflare — только DNS + Turnstile, **не** прокси перед Vercel. |
| D11 | Воркеры парсинга — долгоживущий Docker-контейнер (Railway/Fly.io), **не** Vercel serverless. |
| D12 | Платный Anthropic API пайплайн временно откладывался; вместо него контент курировался вручную скриптами в `packages/ai-agents/scripts/`. С 2026-08-02 реальный ключ был пополнен и конвейер доказан end-to-end. |
| D13 | Монетизация: featured-размещения (продажа вручную через форму «Get Featured»), рассылка, AdSense — только после согласия на cookies (GDPR/KVKK). |
| D14 | Карты — Leaflet + бесплатные тайлы без API-ключа; геокодинг — Nominatim (1 req/sec). |

## 3. Пользовательские сценарии

**Посетитель сайта**
1. Открывает главную → видит «Куда пойти сегодня» (7 вкладок дней, события по времени Стамбула) и разделы.
2. Просматривает события с фильтром по категориям; открывает страницу события → ссылка на билеты/источник.
3. Просматривает рестораны / кафе / музеи / достопримечательности: список или карта, фильтр по кухне/району, детальная страница с адресом, сайтом, источником, JSON-LD.
4. Читает подборки «Best Of» (коллекции по кухне) и районные гайды (с картой маршрута).
5. Смотрит «Hidden Gems» — кросс-категорийная выборка по тегу `hidden-gem`.
6. Переключает язык EN/TR.
7. Подписывается на рассылку; бизнес оставляет заявку «Get Featured».
8. Соглашается/отказывается от cookies; реклама грузится только при согласии.

**Администратор (`/admin`, Basic Auth)**
1. Дашборд, очередь модерации (Events + Places), опубликованное, отклонённое.
2. CRUD ресторанов, кафе, музеев, коллекций (с геокодингом при сохранении).
3. Источники, статус парсеров (история `ParserRun`), конфликты между источниками, AI-логи.

**Автоматика**
1. Планировщик раз в минуту выбирает «просроченные» источники (`intervalMinutes`), запускает адаптер, пишет `RawListing`.
2. Каждый новый/изменённый листинг проходит AI-конвейер → PUBLISHED / REVIEW / REJECTED / DUPLICATE.
3. Дубликаты не удаляются: источник записывается в `EventSource`, приоритетный становится primary.
4. 3 подряд неудачи источника → `healthStatus=FAILED`, автопубликация выключается до ручного подтверждения.

## 4. Функциональные требования

### 4.1 Публичный сайт (`apps/web`, Next.js 15 App Router, next-intl)
- FR-1 Локали `en`, `tr`; все публичные маршруты под `/[locale]/…`.
- FR-2 Разделы: `/events` (+ `/events/[category]`, `/events/[slug]`), `/restaurants`, `/cafes`, `/museums`, `/landmarks` (список, карта, архивы по району/кухне, детальные), `/collections/[slug]`, `/guides`, `/hidden-gems`, `/get-featured`, `/privacy`.
- FR-3 Главная: hero, «Where to go today», карточки разделов; «Day Trips» помечен Coming soon.
- FR-4 SEO: `sitemap.xml`, `robots.txt`, canonical, hreflang **[assumption]**, Schema.org JSON-LD (Event, Restaurant, Museum…).
- FR-5 Featured-объекты сортируются первыми и получают бейдж; истекают по `featuredUntil`.
- FR-6 Рассылка (Subscriber) без double opt-in; заявки (Inquiry).
- FR-7 Cookie-баннер; AdSense инертен без `NEXT_PUBLIC_ADSENSE_CLIENT_ID`.

### 4.2 Админка (`/[locale]/admin`)
- FR-10 Защита Basic Auth (`ADMIN_USERNAME`/`ADMIN_PASSWORD`), fail-closed (503) если пароль не задан.
- FR-11 Review queue для Event и Place; publish/reject.
- FR-12 CRUD: restaurants, cafes, museums, collections.
- FR-13 Мониторинг: sources, parser-status, conflicts, ai-logs, published, rejected.

### 4.3 Парсеры (`apps/workers`)
- FR-20 Адаптеры: RSS (Yabangee), HTML JSON-LD (Bugece, Bubilet). Реестр — `src/adapters/registry.ts`.
- FR-21 Идемпотентный upsert `RawListing` по `(sourceId, sourceExternalId)` + `contentHash`.
- FR-22 Учёт здоровья источника и история запусков (`ParserRun`).
- FR-23 `scripts/ingest-raw-listings.ts` — сбор без AI (когда ключа нет).

### 4.4 AI-конвейер (`packages/ai-agents`)
- FR-30 Агенты: cleaner → category → dedupe → writer → translation (EN→TR) → seo → quality. Каждый шаг логируется в `AiLog`.
- FR-31 Решение quality: PUBLISHED / REVIEW / REJECTED; при `allowAutoPublish=false` никогда не PUBLISHED.
- FR-32 Структурированный вывод через tool-calls + zod с толерантной предобработкой (`zod-helpers.ts`).
- FR-33 Дедупликация: сначала по ticketUrl/sourceUrl, затем по похожести названия/площадки/даты.

## 5. Технические требования

- Монорепо: pnpm 11 + Turborepo; Node ≥ 22 (локально v24.18.0 через nvm).
- Пакеты: `apps/web`, `apps/workers`, `packages/db` (Prisma 6, клиент в `packages/db/generated/client`), `packages/ai-agents`, `packages/shared`.
- БД: PostgreSQL + PostGIS + pgvector; `DATABASE_URL` (pooler 6543, transaction mode) + `DIRECT_URL` (5432) для миграций.
- Prisma `binaryTargets = ["native", "rhel-openssl-3.0.x"]` — обязательно для Vercel.
- Гео: для карт — плоские `lat/lng`; колонка PostGIS `coordinates` зарезервирована под будущие гео-запросы.
- Тесты: vitest (workers, ai-agents) на HTML-фикстурах, без сети.
- **Definition of Done для любого кода:** `pnpm verify` (typecheck + lint + test) зелёный.

## 6. Интеграции

| Интеграция | Статус | Env |
|---|---|---|
| Supabase Postgres | используется (прод) | `DATABASE_URL`, `DIRECT_URL` |
| Vercel | хостинг web, деплой из `main` **[assumption: git-интеграция]** | `ADMIN_PASSWORD`, `ADMIN_USERNAME`, `NEXT_PUBLIC_SITE_URL` |
| Anthropic API | конвейер работает при наличии ключа | `ANTHROPIC_API_KEY` |
| OpenAI | запланировано (D4), не реализовано | — |
| Nominatim (OSM) | геокодинг | — |
| OSM / CartoDB тайлы | карты | — |
| Google AdSense | scaffold, выключен | `NEXT_PUBLIC_ADSENSE_CLIENT_ID` |
| Inngest, Crawlee, Typesense, Redis | в архитектуре, **не подключены** (docker-compose содержит redis/typesense) | — |
| Supabase Auth, Cloudflare Turnstile | в архитектуре, не подключены | — |
| Railway / Fly.io для воркеров | в архитектуре, **не задеплоено** | — |

## 7. Ограничения

- Бюджет минимальный (D1): никаких платных сервисов без решения владельца.
- Нельзя публиковать неподтверждённые факты (D7) и копировать текст источников (D6).
- Источники — с уважением к robots.txt/ToS (D2).
- Supabase free tier: проект **автоматически ставится на паузу** после ~7 дней неактивности.
- Локальный Next dev-сервер на этой машине нестабильно держит соединение с Supabase pooler — проверять через деплой + curl (известная особенность среды, не баг кода).

## 8. Критерии готовности MVP (Phase 1) **[assumption: выведено из D3]**

1. Прод отвечает 200 на всех публичных разделах в обеих локалях.
2. Минимум 2 источника событий опрашиваются автоматически по расписанию без участия человека.
3. Новые события проходят AI-конвейер и появляются на сайте (или в очереди) без ручных скриптов.
4. Деградация источника видна в админке и не приводит к публикации мусора.
5. Sitemap содержит все опубликованные сущности; каждая страница имеет корректные canonical/JSON-LD.
6. `pnpm verify` зелёный; есть smoke-проверка продакшна.
