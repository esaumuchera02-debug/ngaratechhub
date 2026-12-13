import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

/**
 * TanStack Start server functions do not automatically forward the Supabase
 * browser session. Attach the current access token to the RPC request; the
 * server-side requireSupabaseAuth middleware still validates the JWT and the
 * handler still checks the caller's admin role.
 */
export const forwardSupabaseAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session?.access_token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  return next({
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  });
});
