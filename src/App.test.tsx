import { describe, it, expect } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import firstFileText from "./fixtures/firstFile.txt?raw";
import secondFileText from "./fixtures/secondFile.txt?raw";

const txt = (name: string, text: string) => new File([text], name, { type: "text/plain" });

// applyAccept: false simulates drag & drop / "All files", which bypass accept=".txt".
const setup = () => {
  const user = userEvent.setup({ applyAccept: false });
  render(<App />);
  const input = screen.getByLabelText("Upload files") as HTMLInputElement;
  return { user, input };
};

const clean = (s: string | null) => (s ?? "").replace(/\u00A0/g, " ");

describe("App", () => {
  describe("before any upload", () => {
    it("shows the uploader and no report", () => {
      setup();
      expect(screen.getByLabelText("Upload files")).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Summary" })).not.toBeInTheDocument();
      expect(screen.queryByRole("tab")).not.toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });

  describe("uploading the two real fixtures", () => {
    async function uploadBoth() {
      const ctx = setup();
      await ctx.user.upload(ctx.input, [
        txt("firstFile.txt", firstFileText),
        txt("secondFile.txt", secondFileText),
      ]);
      await screen.findByRole("heading", { name: "Summary" });
      return ctx;
    }

    it("shows both files with their provider labels", async () => {
      await uploadBoth();
      const summary = screen.getByRole("heading", { name: "Summary" }).closest("section")!;
      expect(within(summary).getByText("firstFile.txt")).toBeInTheDocument();
      expect(within(summary).getByText("secondFile.txt")).toBeInTheDocument();
      expect(within(summary).getByText("First Provider")).toBeInTheDocument();
      expect(within(summary).getByText("Second Provider")).toBeInTheDocument();
    });

    it("shows the totals per currency, EGP first, no mixing of currencies", async () => {
      await uploadBoth();
      const summary = screen.getByRole("heading", { name: "Summary" }).closest("section")!;
      const totals = within(summary)
        .getAllByText(/^(EGP|KWD)\s/)
        .map((el) => clean(el.textContent));
      expect(totals).toEqual(["EGP 9,014.88", "KWD 2.500"]);
    });

    it("shows 20 accepted and 22 rejected lines in the tabs", async () => {
      await uploadBoth();
      expect(screen.getByRole("tab", { name: "Accepted lines (20)" })).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Rejected lines (22)" })).toBeInTheDocument();
    });

    it("lists the accepted lines with the amount and its currency", async () => {
      await uploadBoth();
      const table = screen.getByRole("table", { name: "Accepted lines" });
      expect(within(table).getAllByRole("row")).toHaveLength(21); // header + 20
      expect(within(table).queryByRole("columnheader", { name: "Currency" })).not.toBeInTheDocument();
      const amounts = within(table).getAllByText(/^(EGP|KWD)\s/).map((el) => clean(el.textContent));
      expect(amounts).toHaveLength(20);
    });

    it("lists the rejected lines with readable reasons (no internal codes)", async () => {
      const { user } = await uploadBoth();
      await user.click(screen.getByRole("tab", { name: "Rejected lines (22)" }));
      const table = await screen.findByRole("table", { name: "Rejected lines" });
      expect(within(table).getAllByRole("row")).toHaveLength(23); // header + 22
      expect(within(table).queryByText(/_/)).not.toBeInTheDocument();
      expect(within(table).getAllByText("Duplicate ID").length).toBeGreaterThan(0);
    });
  });

  describe("same data uploaded twice", () => {
    it("does not double the totals when the same file is in the selection twice", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("a.txt", firstFileText), txt("b.txt", firstFileText)]);
      const summary = (await screen.findByRole("heading", { name: "Summary" })).closest("section")!;
      const totals = within(summary).getAllByText(/^(EGP|KWD)\s/).map((el) => clean(el.textContent));
      expect(totals).toEqual(["EGP 3,441.54", "KWD 1.250"]);
    });
  });

  describe("replacing the report", () => {
    it("a second upload replaces the first report", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("first.txt", firstFileText)]);
      await screen.findByRole("tab", { name: "Accepted lines (9)" });
      await user.upload(input, [txt("second.txt", secondFileText)]);
      await screen.findByRole("tab", { name: "Accepted lines (11)" });
      const summary = screen.getByRole("heading", { name: "Summary" }).closest("section")!;
      expect(within(summary).queryByText("first.txt")).not.toBeInTheDocument();
      expect(within(summary).getByText("second.txt")).toBeInTheDocument();
    });
  });

  describe("files that are not .txt", () => {
    it("only non-.txt files: shows an error and no report", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("data.pdf", "x")]);
      expect(await screen.findByRole("alert")).toHaveTextContent("data.pdf");
      expect(screen.queryByRole("heading", { name: "Summary" })).not.toBeInTheDocument();
    });

    it("a mix: processes the .txt files and warns about the skipped one", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("firstFile.txt", firstFileText), txt("data.pdf", "x")]);
      expect(await screen.findByRole("tab", { name: "Accepted lines (9)" })).toBeInTheDocument();
      expect(screen.getByRole("alert")).toHaveTextContent("data.pdf");
      const summary = screen.getByRole("heading", { name: "Summary" }).closest("section")!;
      expect(within(summary).queryByText("data.pdf")).not.toBeInTheDocument();
    });

    it("keeps the previous report when a later selection has no .txt file", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("firstFile.txt", firstFileText)]);
      await screen.findByRole("tab", { name: "Accepted lines (9)" });
      await user.upload(input, [txt("data.pdf", "x")]);
      expect(await screen.findByRole("alert")).toHaveTextContent("data.pdf");
      expect(screen.getByRole("tab", { name: "Accepted lines (9)" })).toBeInTheDocument();
    });

    it("clears the warning after a clean upload", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("data.pdf", "x")]);
      await screen.findByRole("alert");
      await user.upload(input, [txt("firstFile.txt", firstFileText)]);
      await screen.findByRole("tab", { name: "Accepted lines (9)" });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("accepts an upper-case .TXT extension", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("FIRST.TXT", firstFileText)]);
      expect(await screen.findByRole("tab", { name: "Accepted lines (9)" })).toBeInTheDocument();
    });
  });

  describe("files that nobody can parse", () => {
    it("shows the file as unsupported with no lines", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("notes.txt", "hello world")]);
      const summary = (await screen.findByRole("heading", { name: "Summary" })).closest("section")!;
      expect(within(summary).getByText("notes.txt")).toBeInTheDocument();
      expect(within(summary).getByText("Unsupported format")).toBeInTheDocument();
      expect(screen.getByRole("tab", { name: "Accepted lines (0)" })).toBeInTheDocument();
    });

    it("an empty .txt file does not crash", async () => {
      const { user, input } = setup();
      await user.upload(input, [txt("empty.txt", "")]);
      expect(await screen.findByText("Unsupported format")).toBeInTheDocument();
    });
  });

  describe("reading", () => {
    it("disables the picker while reading and enables it again afterwards", async () => {
      const { user, input } = setup();
      let release!: (text: string) => void;
      const slow = txt("slow.txt", "");
      slow.text = () => new Promise<string>((resolve) => (release = resolve));
      await user.upload(input, [slow]);
      await waitFor(() => expect(input).toBeDisabled());
      release(firstFileText);
      await screen.findByRole("tab", { name: "Accepted lines (9)" });
      expect(input).toBeEnabled();
    });

    it("shows an error (and does not crash) when a file cannot be read", async () => {
      const { user, input } = setup();
      const broken = txt("broken.txt", "");
      broken.text = () => Promise.reject(new Error("boom"));
      await user.upload(input, [broken]);
      expect(await screen.findByRole("alert")).toHaveTextContent(/could not read/i);
      expect(input).toBeEnabled();
    });
  });
});
