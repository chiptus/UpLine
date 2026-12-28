-- A creator can't have two groups with the same name, ignoring case and
-- surrounding whitespace. Archived groups don't count: archiving is how the app
-- deletes a group, so its name has to become free again.

-- The oldest group keeps each duplicated name; later ones get the first
-- " (n)" suffix that is free among that creator's groups. Slugs stay as they
-- are, so existing links keep working.
DO $$
DECLARE
  r RECORD;
  v_candidate TEXT;
  v_attempt INT;
BEGIN
  FOR r IN
    SELECT id, created_by, name FROM (
      SELECT id, created_by, name, created_at,
        ROW_NUMBER() OVER (
          PARTITION BY created_by, lower(regexp_replace(name, '^\s+|\s+$', '', 'g'))
          ORDER BY created_at, id
        ) AS position
      FROM public.groups
      WHERE NOT archived
    ) ranked
    WHERE position > 1
    ORDER BY created_at, id
  LOOP
    v_attempt := 1;
    LOOP
      v_attempt := v_attempt + 1;
      v_candidate := regexp_replace(r.name, '^\s+|\s+$', '', 'g') || ' (' || v_attempt || ')';
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM public.groups
        WHERE created_by = r.created_by
          AND NOT archived
          AND lower(regexp_replace(name, '^\s+|\s+$', '', 'g')) = lower(v_candidate)
      );
    END LOOP;
    UPDATE public.groups SET name = v_candidate WHERE id = r.id;
  END LOOP;
END $$;

CREATE UNIQUE INDEX groups_creator_name_unique
  ON public.groups (created_by, lower(regexp_replace(name, '^\s+|\s+$', '', 'g')))
  WHERE NOT archived;
