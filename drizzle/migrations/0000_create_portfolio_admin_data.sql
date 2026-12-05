CREATE TABLE public.portfolio_content (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  profile jsonb NOT NULL,
  skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  projects jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.portfolio_content TO anon, authenticated;
GRANT ALL ON public.portfolio_content TO service_role;
ALTER TABLE public.portfolio_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published portfolio is visible to visitors"
  ON public.portfolio_content FOR SELECT TO anon, authenticated
  USING (true);

CREATE TABLE public.admin_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  password_salt text,
  password_hash text,
  password_version integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.admin_settings TO service_role;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (char_length(btrim(email)) BETWEEN 3 AND 320),
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can submit contact messages"
  ON public.contact_messages FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(btrim(name)) BETWEEN 1 AND 120
    AND char_length(btrim(email)) BETWEEN 3 AND 320
    AND position('@' IN email) > 1
    AND char_length(btrim(message)) BETWEEN 1 AND 5000
  );

INSERT INTO public.portfolio_content (singleton, profile, skills, projects)
VALUES (
  true,
  $$
  {
    "name": "Waqas Ayub",
    "roleSubtitle": "Python & AI Developer",
    "aboutBio": "BS Computer Science graduate and Certified Python Specialist (Certiport / Pearson VUE). Completed the NAVTTC-sponsored Advanced Python Programming & Applications course at Arfa Karim Technology Incubator and a technical internship at Big Binary Tech. Experienced in building backend systems, asynchronous task engines, and practical AI-integrated web applications.",
    "photoUrl": "",
    "photoPath": "",
    "resumeUrl": "",
    "socialLinks": {
      "github": "https://github.com/waqas-ayub",
      "linkedin": "https://www.linkedin.com/in/waqas-ai-dev",
      "email": "waqasayub793@gmail.com"
    }
  }
  $$::jsonb,
  $$
  [
    {"id":"skill-python-django","name":"Python & Django / DRF","value":90,"icon":"Code2"},
    {"id":"skill-celery-redis-postgres","name":"Celery, Redis & PostgreSQL","value":85,"icon":"Activity"},
    {"id":"skill-ai-integration","name":"AI Integration (Groq API, Whisper)","value":85,"icon":"BrainCircuit"},
    {"id":"skill-react-next-tailwind","name":"React, Next.js & Tailwind CSS","value":75,"icon":"Sparkles"}
  ]
  $$::jsonb,
  $$
  [
    {"id":"project-asyncpulse","name":"AsyncPulse","stack":"Django 5 · Celery 5 · Redis · PostgreSQL","description":"An asynchronous task engine for dependable background work.","kind":"asyncpulse","icon":"Activity","liveUrl":"https://async-pulse.vercel.app","githubUrl":"","imageUrl":"","imagePath":""},
    {"id":"project-sonictext","name":"SonicText AI","stack":"Groq API · Whisper","description":"A focused studio for transcribing audio and video.","kind":"sonictext","icon":"AudioLines","liveUrl":"https://groq-magic-talk.lovable.app","githubUrl":"","imageUrl":"","imagePath":""},
    {"id":"project-remote-hiring","name":"Remote Hiring Platform","stack":"Analytics · Search · Stripe · RAG","description":"A remote recruitment platform with smarter discovery and invoicing.","kind":"hiring","icon":"UsersRound","liveUrl":"https://remotehirring.com","githubUrl":"","imageUrl":"","imagePath":""},
    {"id":"project-pakmart","name":"PakMart","stack":"React · TypeScript · Tailwind · Supabase","description":"A modern online storefront built for everyday shopping.","kind":"pakmart","icon":"ShoppingBag","liveUrl":"https://pakmartcom.lovable.app","githubUrl":"","imageUrl":"","imagePath":""},
    {"id":"project-smartmedic","name":"SmartMedic AI","stack":"AI · Medical imaging","description":"An AI-powered web tool for X-ray analysis.","kind":"smartmedic","icon":"HeartPulse","liveUrl":"https://smartmedic-2.preview.emergentagent.com","githubUrl":"","imageUrl":"","imagePath":""},
    {"id":"project-ai-suite","name":"AI Suite","stack":"Big Binary Tech · AI applications","description":"Media transcriber, coding assistant, virtual doctor, tutor, and image generator.","kind":"aisuite","icon":"BrainCircuit","liveUrl":"","githubUrl":"","imageUrl":"","imagePath":""}
  ]
  $$::jsonb
);

INSERT INTO public.admin_settings (singleton, password_version) VALUES (true, 0);

CREATE POLICY "Portfolio media is managed by the server"
  ON storage.objects FOR ALL TO service_role
  USING (bucket_id = 'portfolio-media')
  WITH CHECK (bucket_id = 'portfolio-media');