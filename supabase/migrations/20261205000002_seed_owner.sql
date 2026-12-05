-- Seed the website owner email for Santa Dashboard RLS authorization
INSERT INTO public.santa_owners (email)
VALUES ('abhinavkhuntia@gmail.com')
ON CONFLICT (email) DO NOTHING;
