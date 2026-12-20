ALTER TABLE public.profiles
  ADD COLUMN focus_areas text[] NOT NULL DEFAULT '{}',
  ADD COLUMN peak_time text CHECK (peak_time IN ('morning', 'afternoon', 'evening', 'night')),
  ADD COLUMN onboarded_at timestamptz;

UPDATE public.profiles p
SET onboarded_at = now()
WHERE EXISTS (SELECT 1 FROM public.habits h WHERE h.user_id = p.id);