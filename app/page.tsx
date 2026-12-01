import Invitation from "@/components/Invitation";
import { supabase, type Settings } from "@/lib/supabase";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { data } = await supabase.from("settings").select("*").eq("id", 1).single();
  if (!data) return <main className="center"><p>The invitation is being prepared. Please check back shortly.</p></main>;
  return <Invitation s={data as Settings} />;
}
