const path = require("node:path");
const { pathToFileURL } = require("node:url");
const filePath = path.resolve(__dirname, "../out/index.html");

async function main() {
  const { default: puppeteer } = await import("puppeteer");
  const browser = await puppeteer.launch({
    args: process.env.CI ? ["--no-sandbox"] : []
  });

  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(filePath).href, { waitUntil: "networkidle0" });
    await page.pdf({
      path: path.resolve(__dirname, "../out/CV.pdf"),
      format: "A4",
      printBackground: true,
      displayHeaderFooter: false,
      margin: {
        top: "10mm",
        left: "10mm",
        right: "10mm",
        bottom: "10mm"
      }
    });
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
