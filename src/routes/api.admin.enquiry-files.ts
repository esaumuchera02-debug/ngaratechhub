import { createFileRoute } from "@tanstack/react-router";
import { getRequest } from "@tanstack/react-start/server";

export const Route = createFileRoute("/api/admin/enquiry-files")({
  server: {
    handlers: {
      GET: async () => {
        const request = getRequest();
        const authorization = request.headers.get("authorization") ?? "";
        if (!authorization.startsWith("Bearer ")) {
          return new Response("Unauthorized", { status: 401 });
        }
        const token = authorization.slice(7);
        if (!token || token.split(".").length !== 3) {
          return new Response("Unauthorized", { status: 401 });
        }

        const url = new URL(request.url);
        const path = url.searchParams.get("path") ?? "";
        if (
          path.length > 500 ||
          !path.startsWith("incoming/") ||
          path.split("/").some((part) => !part || part === "." || part === "..")
        ) {
          return new Response("Invalid attachment path", { status: 400 });
        }

        try {
          const [{ createClient }, { supabaseAdmin }] = await Promise.all([
            import("@supabase/supabase-js"),
            import("@/integrations/supabase/client.server"),
          ]);
          const supabaseUrl = process.env["SUPABASE_URL"];
          const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
          if (!supabaseUrl || !publishableKey) {
            return new Response("Storage access is not configured", { status: 503 });
          }
          const authClient = createClient(supabaseUrl, publishableKey, {
            global: { headers: { Authorization: `Bearer ${token}` } },
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: claims, error: claimsError } = await authClient.auth.getClaims(token);
          const userId = claims?.claims?.sub;
          if (claimsError || typeof userId !== "string") {
            return new Response("Unauthorized", { status: 401 });
          }
          const { data: isAdmin, error: roleError } = await authClient.rpc("has_role", {
            _user_id: userId,
            _role: "admin",
          });
          if (roleError || !isAdmin) {
            return new Response("Forbidden", { status: 403 });
          }

          const { data: file, error } = await supabaseAdmin.storage
            .from("construction-enquiry-files")
            .download(path);
          if (error || !file) return new Response("Attachment not found", { status: 404 });

          const filename = path.split("/").pop()?.replace(/[\r\n"]/g, "_") || "enquiry-attachment";
          return new Response(file, {
            status: 200,
            headers: {
              "Content-Type": file.type || "application/octet-stream",
              "Content-Disposition": `inline; filename="${filename}"`,
              "Cache-Control": "private, no-store, max-age=0",
              "X-Content-Type-Options": "nosniff",
              "Content-Security-Policy": "default-src 'none'; sandbox",
            },
          });
        } catch (error) {
          console.error("[ADMIN] Enquiry attachment download failed", {
            message: error instanceof Error ? error.message : "Unknown error",
          });
          return new Response("Could not open attachment", { status: 500 });
        }
      },
    },
  },
});
