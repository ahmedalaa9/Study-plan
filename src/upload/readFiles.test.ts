import { describe, it, expect } from "vitest";
import { isTxtFile, readFiles, skippedMessage } from "./readFiles";

const file = (name: string, text = "") => new File([text], name, { type: "text/plain" });

describe("isTxtFile", () => {
  it.each([
    ["report.txt", true],
    ["REPORT.TXT", true],
    ["Report.Txt", true],
    ["my report (1).txt", true],
    ["a.b.c.txt", true],
    [".txt", true],
    ["report.csv", false],
    ["report.txt.pdf", false],
    ["report.txt ", false],
    ["report", false],
    ["txt", false],
    ["", false],
  ])("isTxtFile(%j) is %s", (name, expected) => {
    expect(isTxtFile(name)).toBe(expected);
  });
});

describe("readFiles", () => {
  it("reads the text of every .txt file, in the order the user picked", async () => {
    const result = await readFiles([file("b.txt", "second"), file("a.txt", "first")]);
    expect(result.payloads).toEqual([
      { name: "b.txt", text: "second" },
      { name: "a.txt", text: "first" },
    ]);
    expect(result.skippedNames).toEqual([]);
  });

  it("skips files that are not .txt and reports their names", async () => {
    const result = await readFiles([file("a.txt", "x"), file("b.pdf", "y"), file("c.csv", "z")]);
    expect(result.payloads).toEqual([{ name: "a.txt", text: "x" }]);
    expect(result.skippedNames).toEqual(["b.pdf", "c.csv"]);
  });

  it("does not read a skipped file at all", async () => {
    const skipped = file("b.pdf", "secret");
    let read = false;
    skipped.text = async () => {
      read = true;
      return "secret";
    };
    await readFiles([skipped]);
    expect(read).toBe(false);
  });

  it("accepts an upper-case extension", async () => {
    const result = await readFiles([file("REPORT.TXT", "x")]);
    expect(result.payloads).toEqual([{ name: "REPORT.TXT", text: "x" }]);
  });

  it("keeps the exact text (CRLF, blank lines, non-ASCII)", async () => {
    const text = "head\r\n\r\nمحمد;12,50\r\n";
    const [payload] = (await readFiles([file("a.txt", text)])).payloads;
    expect(payload?.text).toBe(text);
  });

  it("returns empty results for no files", async () => {
    expect(await readFiles([])).toEqual({ payloads: [], skippedNames: [] });
  });

  it("only non-.txt files: no payloads", async () => {
    const result = await readFiles([file("a.pdf")]);
    expect(result.payloads).toEqual([]);
    expect(result.skippedNames).toEqual(["a.pdf"]);
  });

  it("rejects when a file cannot be read", async () => {
    const broken = file("a.txt");
    broken.text = async () => {
      throw new Error("boom");
    };
    await expect(readFiles([broken])).rejects.toThrow("boom");
  });
});

describe("skippedMessage", () => {
  it("is undefined when nothing was skipped", () => {
    expect(skippedMessage([])).toBeUndefined();
  });

  it("names every skipped file", () => {
    const message = skippedMessage(["a.pdf", "b.csv"]);
    expect(message).toContain("a.pdf");
    expect(message).toContain("b.csv");
    expect(message).toContain(".txt");
  });
});
