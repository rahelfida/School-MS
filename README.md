# Setup (steps 0 and 1)
1. npx create-next-app@latest school-ms --ts --tailwind --eslint --app --src-dir
2. cd school-ms && npx shadcn@latest init && npx shadcn@latest add button input label
3. npm i @supabase/supabase-js @supabase/ssr zod lucide-react
4. Copy these files into the project (replace src/app/page.tsx).
5. Add `@import "./theme.css";` below the other imports in src/app/globals.css
6. Create .env.local:
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
7. Supabase: run the migration in the SQL editor. Turn OFF "Allow new users to sign up".
8. Authentication > Users > Add user (auto confirm), then run:
   update public.profiles set role='admin', is_active=true, full_name='Your Name'
   where id=(select id from auth.users where email='you@example.com');
9. npm run dev

## Test
- Signed out, /dashboard goes to /login
- Wrong password shows an error
- Admin, teacher and accountant each see their own menu
- is_active=false blocks access
