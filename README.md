# Nikah invitation: Stage 1 (public site + RSVP)

1. Create a free project at supabase.com. In SQL Editor, run `supabase/migrations/001_init.sql`.
2. Copy `.env.example` to `.env.local`; fill in Project URL and anon key (Project Settings > API).
3. `npm install && npm run dev` and open http://localhost:3000. Test an RSVP; check the `rsvps` table in Supabase.
4. Deploy: push to GitHub, import in vercel.com, add the same two env vars.
5. Music: add a licensed `public/music.mp3`. Without it the music button hides itself.
6. Until the admin dashboard (Stage 2) exists, edit details in Supabase > Table Editor > `settings`
   (`event_date`, `date_confirmed`, `rsvp_open`, names, venue).
7. First admin (needed for Stage 2): create a user in Supabase > Authentication, then run
   `insert into admins (user_id) values ('<that user id>');`
