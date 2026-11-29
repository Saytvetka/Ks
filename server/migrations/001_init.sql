-- Первая схема. Новые изменения — новыми файлами 002_..., 003_... (старые не править).

CREATE TABLE settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

-- Кэш ответов внешних API (Nominatim, Overpass). Не источник данных: записи живут ограниченное время.
CREATE TABLE api_cache (
  key text PRIMARY KEY,
  body jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE search_jobs (
  id bigserial PRIMARY KEY,
  niche text NOT NULL,
  city text NOT NULL,
  amount int NOT NULL,
  sources jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('queued','running','done','error')),
  stage text NOT NULL DEFAULT '',
  progress int NOT NULL DEFAULT 0,
  error text,
  summary jsonb,
  result_place_ids jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

-- Нормализованные записи о заведениях со ссылкой на объект OSM.
CREATE TABLE places (
  id bigserial PRIMARY KEY,
  source text NOT NULL DEFAULT 'osm',
  osm_type text NOT NULL,
  osm_id bigint NOT NULL,
  niche text NOT NULL,
  city text NOT NULL,
  name text NOT NULL,
  street text,
  housenumber text,
  opening_hours text,
  channels jsonb NOT NULL DEFAULT '{}'::jsonb,
  website text,
  site_check jsonb,
  category text CHECK (category IN ('site','card','upgrade')),
  score int,
  score_breakdown jsonb,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_work','skipped')),
  in_results boolean NOT NULL DEFAULT false,
  last_job_id bigint REFERENCES search_jobs(id) ON DELETE SET NULL,
  first_seen timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source, osm_type, osm_id, niche)
);
CREATE INDEX places_results_idx ON places (in_results, score DESC);

CREATE TABLE contact_marks (
  place_id bigint NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  channel text NOT NULL,
  contacted_on date,
  answer text CHECK (answer IN ('yes','no')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (place_id, channel)
);

CREATE TABLE mockup_tasks (
  id bigserial PRIMARY KEY,
  place_id bigint REFERENCES places(id) ON DELETE SET NULL,
  card_snapshot jsonb NOT NULL,
  slug text NOT NULL UNIQUE,
  mode text NOT NULL,
  status text NOT NULL CHECK (status IN ('queued','built','error')),
  prompt_text text NOT NULL,
  mockup_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'built' OR mockup_url IS NOT NULL),
  CHECK (mockup_url IS NULL OR mockup_url LIKE 'https://%')
);
-- Не больше одной задачи «в очереди» на одно заведение.
CREATE UNIQUE INDEX mockup_tasks_one_queued ON mockup_tasks (place_id) WHERE status = 'queued';
