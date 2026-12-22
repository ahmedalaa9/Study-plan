import { describe, it, expect } from "vitest";
import { providerLabel } from "./providerLabel";
import type { IFileType } from "../core/model";

describe("providerLabel", () => {
  it.each<[IFileType | null, string]>([
    ["firstFile", "First Provider"],
    ["secondFile", "Second Provider"],
    [null, "Unsupported format"],
  ])("labels %s as %s", (provider, expected) => {
    expect(providerLabel(provider)).toBe(expected);
  });

  it("gives each provider a different label", () => {
    const providers: (IFileType | null)[] = ["firstFile", "secondFile", null];
    const labels = providers.map((p) => providerLabel(p));
    expect(new Set(labels).size).toBe(providers.length);
  });

  it("never shows the internal code to the user", () => {
    for (const provider of ["firstFile", "secondFile"] as const) {
      expect(providerLabel(provider)).not.toMatch(/File/);
    }
  });

  it("returns a non-empty string for every input", () => {
    for (const provider of ["firstFile", "secondFile", null] as const) {
      expect(providerLabel(provider).trim()).not.toBe("");
    }
  });
});
