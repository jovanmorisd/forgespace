import { MAX_PIECES, PIECE_SIZE, splitPages } from "./split-text";

const MAX_MB = 50; // more could crash the browser tab

// Reads a PDF in the user's own browser. The file is never sent anywhere. Every error it throws is meant for the user.
export async function readPdf(file: File, onPage: (page: number, of: number) => void) {
  if (file.size > MAX_MB * 1_000_000) throw new Error(`This file is too big. The limit is ${MAX_MB} MB.`);

  // Mozilla's PDF reader is big, so it's only loaded when someone really adds a PDF.
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs").catch(() => {
    throw new Error("Couldn't load the PDF reader. Check your internet, then refresh the page.");
  });
  // It works in a separate thread (a "worker"), so the page doesn't freeze.
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).href;

  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    let length = 0;
    for (let number = 1; number <= pdf.numPages; number++) {
      onPage(number, pdf.numPages);
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      page.cleanup();
      const text = items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : "")).join("");
      pages.push(text);
      length += text.length;
      if (length > MAX_PIECES * PIECE_SIZE) break; // too long, see below
    }

    const pieces = splitPages(pages);
    if (pieces.length > MAX_PIECES || pages.length < pdf.numPages) {
      throw new Error(`This PDF has too much text. The limit is ${MAX_PIECES} pieces, about 250 full pages. Split it into smaller PDFs first.`);
    }
    // shortcut: old Chinese, Japanese and Korean PDFs without their own letter table end up here too. If users ask, serve pdfjs-dist/cmaps and set cMapUrl.
    if (!pieces.length) throw new Error("There's no readable text in this PDF. It's probably a scan, so its pages are photos. ForgeSpace can't read those.");
    return { pages: pdf.numPages, pieces };
  } catch (error) {
    const name = (error as Error).name;
    if (name === "PasswordException") throw new Error("This PDF is locked with a password. Save a copy without one, then add that.");
    if (name !== "Error") throw new Error("This file can't be read. Is it really a PDF? Try opening it and saving it again.");
    throw error;
  } finally {
    await task.destroy();
  }
}
