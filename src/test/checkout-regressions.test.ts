import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DELIVERY_AREAS } from "@/lib/delivery-rates";
import { printOrderSchema } from "@/lib/mpesa.functions";

describe("checkout regressions", () => {
  it("keeps sticker lamination when the server validates a print order", () => {
    const parsed = printOrderSchema.parse({
      serviceKey: "Stickers & Product Labels",
      state: { selected: {}, quantity: 50, stickerLamination: "Glossy" },
    });
    expect(parsed.state.stickerLamination).toBe("Glossy");
  });

  it("allows every delivery area in the orders table constraint", () => {
    const sql = readFileSync("supabase/migrations/20261222110000_add_kitengela_delivery_zone.sql", "utf8");
    for (const area of DELIVERY_AREAS) expect(sql).toContain(`'${area.id}'`);
  });
});
