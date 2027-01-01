import { io } from "next/cache";
import { isNewUser } from "@/lib/new-user";
import { createClient } from "@/lib/supabase/server";
import { AutoGuide } from "./auto-guide";

// 화면을 늦추지 않게 따로 확인해요. 로그인 확인은 각 화면이 해요.
export async function NewUserGuide({ screen }: { screen: "store" | "stats" }) {
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims || !(await isNewUser(supabase))) return null;
  return <AutoGuide id={`${screen}:${data.claims.sub}`} />;
}
