const express = require("express");
const { chromium } = require("playwright");
const path = require("path");
const { startProxy } = require("./safe-proxy");

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

let browserPromise;
function getBrowser() {
  if (!browserPromise) {
    browserPromise = startProxy()
      .then(server => chromium.launch({ headless: true, proxy: { server, bypass: "<-loopback>" } }))
      .then(browser => {
        browser.on("disconnected", () => { browserPromise = null; });
        return browser;
      })
      .catch(error => { browserPromise = null; throw error; });
  }
  return browserPromise;
}

const MAX_JOBS = 2;
let activeJobs = 0;

app.post("/api/screenshot", async (req, res) => {
  const { url, width = 1440, fullPage = true } = req.body || {};
  let parsed;
  try { parsed = new URL(url); } catch {
    return res.status(400).json({ error: "กรุณากรอก URL ให้ถูกต้อง" });
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    return res.status(400).json({ error: "รองรับเฉพาะ URL ที่ขึ้นต้นด้วย http:// หรือ https://" });
  }

  const safeWidth = Math.min(3840, Math.max(320, Number(width) || 1440));
  if (activeJobs >= MAX_JOBS) {
    return res.status(429).json({ error: "มีผู้ใช้งานจำนวนมาก กรุณาลองใหม่อีกครั้ง" });
  }
  activeJobs++;
  let page;
  try {
    const browser = await getBrowser();
    page = await browser.newPage({
      viewport: { width: safeWidth, height: 1000 },
      deviceScaleFactor: 1
    });
    page.setDefaultNavigationTimeout(45000);
    await page.goto(parsed.href, { waitUntil: "networkidle", timeout: 45000 }).catch(async () => {
      await page.goto(parsed.href, { waitUntil: "domcontentloaded", timeout: 45000 });
    });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForTimeout(800);
    const image = await page.screenshot({ type: "png", fullPage: Boolean(fullPage), animations: "disabled" });
    res.set({
      "Content-Type": "image/png",
      "Content-Disposition": 'attachment; filename="website.png"',
      "Cache-Control": "no-store"
    });
    res.send(image);
  } catch (error) {
    console.error("Screenshot error:", error.message);
    res.status(500).json({
      error: "จับภาพเว็บไซต์ไม่สำเร็จ เว็บไซต์อาจบล็อกการเข้าถึงหรือใช้เวลาตอบสนองนานเกินไป"
    });
  } finally {
    if (page) await page.close().catch(() => {});
    activeJobs--;
  }
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

// app.listen(PORT, () => console.log(`Web to PNG is running at http://localhost:${PORT}`));
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Web to PNG is running on port ${PORT}`);
});

process.on("SIGINT", async () => {
  if (browserPromise) {
    const browser = await browserPromise.catch(() => null);
    if (browser) await browser.close();
  }
  process.exit(0);
});