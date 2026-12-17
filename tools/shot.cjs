/* tools/shot.cjs — take a screenshot of the space version (for checking designs).
 *
 *   node tools/shot.cjs --planet mars --out /path/shot.png
 *   node tools/shot.cjs --planet mars --open lab --size 390x844 --out /path/shot.png
 *
 * Options:
 *   --planet <id>     planet to start at (default earth)
 *   --open <id>       hotspot to open
 *   --size WxH        viewport (default 1280x800)
 *   --dpr N           pixel density (default 1; use 2 for a sharp shot meant for people)
 *   --wait <ms>       extra time before the shot (default 2500)
 *   --travel <id>     after loading, fly to this planet, then shoot
 *   --mid <0..1>      with --travel: shoot partway through the flight instead
 *   --all             build every planet (default builds only the one being viewed: faster)
 *   --page <file>     page to load (default index.html, the solar-system version)
 *   --scroll <px>     scroll the open panel by this much before the shot
 *   --eval <js>       run this in the page before the shot
 * It serves the repo itself on a random port, so several can run at once.
 * Needs the pre-installed Playwright:  NODE_PATH=$(npm root -g) node tools/shot.cjs ...
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const args = {};
process.argv.slice(2).forEach((a, i, all) => {
  if (a.startsWith("--")) args[a.slice(2)] = all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : true;
});
const root = path.resolve(__dirname, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png", ".pdf": "application/pdf" };

const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split("?")[0]));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const [w, h] = String(args.size || "1280x800").split("x").map(Number);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(args.dpr) || 1, hasTouch: w < 760, isMobile: w < 760 });
  const problems = [];
  page.on("pageerror", (e) => problems.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") problems.push("console: " + m.text()); });

  const params = new URLSearchParams({ planet: args.planet || "earth", still: "1" });
  if (args.open) params.set("open", args.open);
  if (!args.all && !args.travel) params.set("only", "1");
  await page.goto(`http://localhost:${port}/${args.page || "index.html"}?${params}`, { waitUntil: "load" });
  await page.waitForFunction(() => !document.body.classList.contains("is-loading"), null, { timeout: 90000 });
  if (args.travel) {
    await page.waitForFunction(() => window.__space.ready, null, { timeout: 120000 });
    if (args.mid) {
      page.evaluate((id) => { window.__space.travelTo(id); }, args.travel);
      await page.waitForTimeout(3400 * Number(args.mid));
    } else {
      await page.evaluate((id) => window.__space.travelTo(id), args.travel);
    }
  }
  if (!args.mid) await page.waitForTimeout(Number(args.wait || 2500));
  if (args.scroll) await page.evaluate((y) => { document.getElementById("panel-body").scrollTop = y; }, Number(args.scroll));
  if (args.eval) await page.evaluate(args.eval);
  if (args.scroll || args.eval) await page.waitForTimeout(600);
  const out = args.out || path.join(process.cwd(), "shot.png");
  await page.screenshot({ path: out });
  console.log(JSON.stringify({ out, problems }));
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
