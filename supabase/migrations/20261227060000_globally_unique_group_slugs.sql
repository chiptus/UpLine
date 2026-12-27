-- Groups are looked up by slug alone (/groups/$groupSlug), so a slug shared by
-- two creators makes the lookup ambiguous for anyone who can see both groups.

-- The oldest group keeps each duplicated slug; later ones get the first
-- suffix that is free across all groups.
DO $$
DECLARE
  r RECORD;
  v_candidate TEXT;
  v_attempt INT;
BEGIN
  FOR r IN
    SELECT id, slug FROM (
      SELECT id, slug, created_at,
        ROW_NUMBER() OVER (PARTITION BY slug ORDER BY created_at, id) AS position
      FROM public.groups
    ) ranked
    WHERE position > 1
    ORDER BY created_at, id
  LOOP
    v_attempt := 2;
    v_candidate := r.slug || '-' || v_attempt;
    WHILE EXISTS (SELECT 1 FROM public.groups WHERE slug = v_candidate) LOOP
      v_attempt := v_attempt + 1;
      v_candidate := r.slug || '-' || v_attempt;
    END LOOP;
    UPDATE public.groups SET slug = v_candidate WHERE id = r.id;
  END LOOP;
END $$;

ALTER TABLE public.groups DROP CONSTRAINT groups_slug_created_by_unique;
ALTER TABLE public.groups ADD CONSTRAINT groups_slug_unique UNIQUE (slug);
-- The unique constraint brings its own index.
DROP INDEX IF EXISTS public.idx_groups_slug;

-- SECURITY DEFINER because RLS hides other users' groups from the inserting
-- user. A suffix therefore reveals that a slug exists, which is accepted.
CREATE OR REPLACE FUNCTION public.groups_dedupe_slug()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_base      TEXT;
  v_candidate TEXT;
  v_attempt   INT := 1;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('groups', 0));

  IF NULLIF(TRIM(NEW.slug), '') IS NOT NULL THEN
    RETURN NEW;
  END IF;

  v_base := public.slugify(NEW.name);
  v_candidate := v_base;

  WHILE EXISTS (
    SELECT 1 FROM public.groups
    WHERE slug = v_candidate
      AND id IS DISTINCT FROM NEW.id
  ) LOOP
    v_attempt := v_attempt + 1;
    v_candidate := v_base || '-' || v_attempt;
  END LOOP;

  NEW.slug := v_candidate;
  RETURN NEW;
END;
$$;
