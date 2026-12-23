import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

// The CRM itself: crm/index.html, plus the small script that connects it to the database.
export async function GET() {
  const page = await readFile(path.join(process.cwd(), "crm/index.html"), "utf8");
  const html = page.replace("<style>", () => '<script src="/crm-bridge.js"></script>\n<style>');
  return new NextResponse(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-store",
      "x-frame-options": "DENY",
      "x-robots-tag": "noindex, nofollow", // keep it out of search engines
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
}
