import { createFileRoute } from "@tanstack/react-router";
import { getRequest } from "@tanstack/react-start/server";

export const Route = createFileRoute("/api/account/privacy-export")({
  server: {
    handlers: {
      GET: async () => {
        const request = getRequest();
        const authorization = request.headers.get("authorization") ?? "";
        if (!authorization.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });
        const token = authorization.slice(7);
        if (!token || token.split(".").length !== 3) return new Response("Unauthorized", { status: 401 });

        const requestId = new URL(request.url).searchParams.get("requestId") ?? "";
        if (!/^[0-9a-f-]{36}$/i.test(requestId)) return new Response("Invalid privacy request", { status: 400 });

        try {
          const [{ createClient }, { supabaseAdmin }] = await Promise.all([
            import("@supabase/supabase-js"),
            import("@/integrations/supabase/client.server"),
          ]);
          const supabaseUrl = process.env["SUPABASE_URL"];
          const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
          if (!supabaseUrl || !publishableKey) return new Response("Storage access is not configured", { status: 503 });

          const authClient = createClient(supabaseUrl, publishableKey, {
            global: { headers: { Authorization: `Bearer ${token}` } },
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: authData, error: authError } = await authClient.auth.getUser(token);
          const user = authData?.user;
          if (authError || !user) return new Response("Unauthorized", { status: 401 });

          // Re-check ownership and status on every download. If an admin withdraws
          // or reopens the request, the export immediately becomes inaccessible.
          const { data: privacyRequest, error: requestError } = await (supabaseAdmin as any)
            .from("privacy_requests")
            .select("id,user_id,request_type,status,export_storage_path")
            .eq("id", requestId)
            .eq("user_id", user.id)
            .maybeSingle();
          if (requestError || !privacyRequest) return new Response("Data package not found", { status: 404 });
          if (!["access", "portability"].includes(privacyRequest.request_type) ||
              privacyRequest.status !== "completed" ||
              typeof privacyRequest.export_storage_path !== "string" ||
              !privacyRequest.export_storage_path.startsWith(`${requestId}/`)) {
            return new Response("Data package is no longer available", { status: 404 });
          }

          const { data: file, error: downloadError } = await supabaseAdmin.storage
            .from("privacy-data-exports")
            .download(privacyRequest.export_storage_path);
          if (downloadError || !file) return new Response("Data package not found", { status: 404 });

          return new Response(file, {
            status: 200,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Content-Disposition": 'attachment; filename="ngara-tech-hub-my-data.json"',
              "Cache-Control": "private, no-store, max-age=0",
              "X-Content-Type-Options": "nosniff",
              "Content-Security-Policy": "default-src 'none'; sandbox",
            },
          });
        } catch (error) {
          console.error("[PRIVACY] Authenticated data export download failed", {
            message: error instanceof Error ? error.message : "Unknown error",
          });
          return new Response("Could not download data package", { status: 500 });
        }
      },
    },
  },
});
