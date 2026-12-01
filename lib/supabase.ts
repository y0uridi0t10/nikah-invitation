import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
export type Settings = {
  groom_name: string; bride_name: string; event_date: string; date_confirmed: boolean;
  venue_name: string; venue_location: string; maps_url: string;
  invitation_message: string; rsvp_open: boolean;
};
