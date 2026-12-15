import { describe, expect, it } from "vitest";
import { z } from "zod";

describe("scaffold smoke check", () => {
  it("validates basic workload schema primitives with zod", () => {
    const schema = z.object({ product: z.literal("RouteCut") });
    expect(schema.parse({ product: "RouteCut" }).product).toBe("RouteCut");
  });
});
