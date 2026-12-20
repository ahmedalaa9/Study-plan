import { getParser } from "./parserFactory";
import { firstFileParser } from "./firstFileParser";
import { secondFileParser } from "./secondFileParser";
import firstFileText from "../fixtures/firstFile.txt?raw";
import secondFileText from "../fixtures/secondFile.txt?raw";

import { describe, it, expect } from "vitest";

describe("getParser (parser factory)", () => {
  describe("picks the right parser", () => {
    it("returns firstFileParser for the real firstFile.txt fixture", () => {
      expect(getParser(firstFileText)).toBe(firstFileParser);
    });

    it("returns secondFileParser for the real secondFile.txt fixture", () => {
      expect(getParser(secondFileText)).toBe(secondFileParser);
    });

    it.each([
      ["firstFile", firstFileParser],
      ["first_file", firstFileParser],
      ["first file", firstFileParser],
      ["secondFile", secondFileParser],
      ["second_file", secondFileParser],
      ["second file", secondFileParser],
    ])("recognises the header %j", (header, expected) => {
      expect(getParser(`${header}\r\nref`)).toBe(expected);
    });

    it.each([
      ["FIRSTFILE", firstFileParser],
      ["  firstFile  ", firstFileParser],
      ["SecondFile", secondFileParser],
      ["  SECONDFILE  ", secondFileParser],
    ])("ignores letter case and spaces around the header %j", (header, expected) => {
      expect(getParser(`${header}\r\nref`)).toBe(expected);
    });
  });

  describe("line endings and layout", () => {
    it("works with CRLF, LF and a header-only file", () => {
      expect(getParser("secondFile\r\nref|name")).toBe(secondFileParser);
      expect(getParser("secondFile\nref|name")).toBe(secondFileParser);
      expect(getParser("firstFile")).toBe(firstFileParser);
    });

    it("skips blank lines before the header", () => {
      expect(getParser("\r\n\r\n  \r\nfirstFile\r\nref;name")).toBe(
        firstFileParser,
      );
      expect(getParser("\n\nsecondFile\n")).toBe(secondFileParser);
    });
  });

  describe("returns null when no parser fits", () => {
    it.each([
      ["an empty text", ""],
      ["only spaces", "   "],
      ["only blank lines", "\r\n  \r\n\r\n"],
      ["an unknown header", "thirdFile\r\nref;name"],
      ["a lookalike header", "firstFile-evil\r\nref"],
      ["a partial header", "first"],
      ["a data line as the first line", "FF-001;omar;ts;2026-11-05;425,75;EGP"],
      ["the columns line as the first line", "ref;name;course;date;amount;currency"],
    ])("for %s", (_title, text) => {
      expect(getParser(text)).toBeNull();
    });

    it("looks only at the FIRST non-empty line, not at later lines", () => {
      expect(getParser("junk\r\nfirstFile\r\nref")).toBeNull();
    });

    it("never throws, whatever the text is", () => {
      expect(() => getParser("\u0000\u0001 weird \uFFFF")).not.toThrow();
      expect(() => getParser("\r")).not.toThrow();
    });
  });

  describe("the chosen parser is ready to use (no concrete import needed)", () => {
    it("parses the real firstFile.txt through the factory", () => {
      const parser = getParser(firstFileText);
      const results = parser?.parse(firstFileText, "firstFile.txt") ?? [];
      expect(parser?.type).toBe("firstFile");
      expect(results).toHaveLength(21);
      expect(results.filter((r) => r.ok)).toHaveLength(9);
    });

    it("parses the real secondFile.txt through the factory", () => {
      const parser = getParser(secondFileText);
      const results = parser?.parse(secondFileText, "secondFile.txt") ?? [];
      expect(parser?.type).toBe("secondFile");
      expect(results).toHaveLength(21);
      expect(results.filter((r) => r.ok)).toHaveLength(11);
    });
  });

  // Open decision: the factory finds the parser even when the file starts with
  // blank lines, but parse() only skips the header at line 0. Decide who owns it
  // (parse skips by first non-empty line, or the file is rejected), then write it.
  it.todo("a file that starts with a blank line is parsed without bogus errors");
});
