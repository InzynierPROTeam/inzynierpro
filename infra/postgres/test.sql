DO $$
BEGIN
  IF NOT (to_tsvector('public.polish', 'budynku') @@ plainto_tsquery('public.polish', 'budynek')
    AND to_tsvector('public.polish', 'ściana') @@ plainto_tsquery('public.polish', 'sciana')
    AND to_tsvector('public.polish', 'i oraz w') = ''::tsvector) THEN
    RAISE EXCEPTION 'Polish dictionary regression';
  END IF;
END $$;
