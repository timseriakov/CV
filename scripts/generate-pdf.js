import { existsSync } from "node:fs";
import { chromium } from "playwright";

const localBrowser = [
  process.env.PLAYWRIGHT_EXECUTABLE_PATH,
  "/Applications/Helium.app/Contents/MacOS/Helium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((path) => path && existsSync(path));

const main = async () => {
  const browser = await chromium.launch(localBrowser ? { executablePath: localBrowser } : { channel: "chromium" });

  try {
    const page = await browser.newPage();

    await page.goto("http://localhost:4321/resume?pdf=1", { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      const response = await fetch("/projects?pdf=1");
      if (!response.ok) throw new Error(`Не удалось загрузить проекты: ${response.status}`);

      const projectsDoc = new DOMParser().parseFromString(await response.text(), "text/html");
      const projects = projectsDoc.querySelector("main article");
      const article = document.querySelector("main article");
      if (!projects || !article) throw new Error("Не найден контент для PDF");

      const heading = document.createElement("h2");
      heading.textContent = projects.querySelector("h1")?.textContent ?? "Ключевые проекты";
      projects.querySelector("h1")?.remove();
      article.append(document.createElement("hr"), heading);
      for (const node of [...projects.childNodes]) {
        if (node.nodeType === 1 && node.matches("hr, .highlight")) continue;
        article.append(node);
      }
    });

    await page.emulateMedia({ media: "print" });

    await page.pdf({
      path: "public/Timofei-Seriakov-CV.pdf",
      preferCSSPageSize: true,
      printBackground: true,
    });
  } finally {
    await browser.close();
  }
};

main();
