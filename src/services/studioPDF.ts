import { chromium } from "playwright-core";
import { courtHTML, type PrintSettings } from "../lib/courtLayout";
import type { RequestHandler } from "express";
let running = 0;
export async function renderPDF(
  title: string,
  content: string,
  settings: PrintSettings,
) {
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH }
      : { channel: "chrome" }),
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      TMPDIR: process.env.TMPDIR,
    },
    chromiumSandbox: true,
    timeout: 15000,
  });
  const timer = setTimeout(() => void browser.close().catch(() => {}), 30000);
  try {
    const page = await browser.newPage({
      javaScriptEnabled: false,
      offline: true,
    });
    await page.route("**/*", (r) => r.abort());
    await page.setContent(courtHTML(title, content, settings), {
      timeout: 15000,
    });
    return await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
      outline: true,
    });
  } finally {
    clearTimeout(timer);
    await browser.close();
  }
}
export const studioPDF: RequestHandler = async (req, res) => {
  const { title, content, settings } = req.body || {};
  if (
    typeof title !== "string" ||
    title.length > 500 ||
    typeof content !== "string" ||
    !content.trim() ||
    content.length > 150000 ||
    !settings
  ) {
    res.sendStatus(400);
    return;
  }
  if (running >= 2) {
    res.sendStatus(429);
    return;
  }
  running++;
  try {
    res.type("application/pdf").send(await renderPDF(title, content, settings));
  } catch {
    res
      .status(503)
      .json({ error: "PDF unavailable. Use Print and save as PDF." });
  } finally {
    running--;
  }
};
