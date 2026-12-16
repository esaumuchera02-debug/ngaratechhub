import { createFileRoute } from "@tanstack/react-router";
import { getRequest } from "@tanstack/react-start/server";

export const Route = createFileRoute("/api/account/print-files")({
  server: {
    handlers: {
      GET: async () => {
        const request = getRequest();
        const authorization = request.headers.get("authorization") ?? "";
        if (!authorization.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });
        const token = authorization.slice(7);
        if (!token || token.split(".").length !== 3) return new Response("Unauthorized", { status: 401 });

        const url = new URL(request.url);
        const orderId = url.searchParams.get("orderId") ?? "";
        const path = url.searchParams.get("path") ?? "";
        if (!/^[0-9a-f-]{36}$/i.test(orderId) || path.length > 500 ||
            !/^incoming\/[0-9a-f-]{36}\/[a-zA-Z0-9._-]{1,140}$/.test(path)) {
          return new Response("Invalid attachment request", { status: 400 });
        }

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
          const verifiedEmail = user?.email && user.email_confirmed_at ? user.email.trim().toLowerCase() : "";
          if (authError || !user || !verifiedEmail) return new Response("Unauthorized", { status: 401 });

          const { data: order, error: orderError } = await supabaseAdmin.from("enquiries")
            .select("email,attachments").eq("id", orderId).eq("kind", "print_order").maybeSingle();
          if (orderError || !order) return new Response("Attachment not found", { status: 404 });
          if (order.email?.trim().toLowerCase() !== verifiedEmail) return new Response("Forbidden", { status: 403 });
          const attachments = Array.isArray(order.attachments) ? order.attachments as Array<{ path?: string }> : [];
          if (!attachments.some((file) => file.path === path)) return new Response("Attachment not found", { status: 404 });

          const { data: file, error } = await supabaseAdmin.storage.from("print-order-files").download(path);
          if (error || !file) return new Response("Attachment not found", { status: 404 });
          const filename = path.split("/").pop()?.replace(/[\\r\\n"]/g, "_") || "print-artwork";
          return new Response(file, {
            status: 200,
            headers: {
              "Content-Type": file.type || "application/octet-stream",
              "Content-Disposition": `attachment; filename="${filename}"`,
              "Cache-Control": "private, no-store, max-age=0",
              "X-Content-Type-Options": "nosniff",
              "Content-Security-Policy": "default-src 'none'; sandbox",
            },
          });
        } catch (error) {
          console.error("[CUSTOMER] Print artwork download failed", { message: error instanceof Error ? error.message : "Unknown error" });
          return new Response("Could not download artwork", { status: 500 });
        }
      },
    },
  },
});
