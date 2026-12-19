import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

const PAGE = 1000;

/**
 * Removes everything one collector owns, then the account itself: photos first, rows children-first, the sign-in
 * last, so a failure part-way leaves an account the person can still sign in to and retry from.
 * `admin` bypasses row-level security, so every step is scoped to `userId`, which the caller has verified.
 */
export async function deleteAccount(
  admin: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  const photos = admin.storage.from("card-photos");
  for (;;) {
    const { data, error } = await photos.list(userId, { limit: PAGE });
    if (error) throw error;
    if (data.length === 0) break;
    const removed = await photos.remove(data.map((file) => `${userId}/${file.name}`));
    if (removed.error) throw removed.error;
    // Nothing removed means only folder entries are left; stop rather than loop.
    if (removed.data.length === 0) break;
  }

  // One literal call per table: src/test/account-deletion.test.ts fails when a table with a user_id is missing here.
  const steps = [
    await admin.from("card_containers").delete().eq("user_id", userId),
    await admin.from("card_inspections").delete().eq("user_id", userId),
    await admin.from("valuations").delete().eq("user_id", userId),
    await admin.from("collection_shares").delete().eq("user_id", userId),
    await admin.from("containers").delete().eq("user_id", userId),
    await admin.from("cards").delete().eq("user_id", userId),
  ];
  for (const step of steps) if (step.error) throw step.error;

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw error;
}
