import "server-only";
import { admin } from "../db/server";
// Reserve before I/O. A competing worker receives no rows.
export async function reserve(user_id: string, offer_id: string, type: string) {
  const { data } = await admin()
    .from("notifications")
    .upsert(
      { user_id, offer_id, type },
      { onConflict: "user_id,offer_id,type", ignoreDuplicates: true },
    )
    .select("id")
    .maybeSingle()
    .throwOnError();
  return data?.id as string | undefined;
}
