const fs = require("node:fs");
const path = require("node:path");
const Handlebars = require("handlebars");
const MarkdownIt = require("markdown-it");

const markdown = new MarkdownIt({ html: false, linkify: true });
const root = path.resolve(__dirname, "../..");
const skippedKeys = new Set(["__proto__", "prototype", "constructor"]);

function prepareProfile(value, key = "") {
  if (Array.isArray(value)) {
    return value.map(item => prepareProfile(item, key)).filter(item => item !== undefined);
  }
  if (value && typeof value === "object") {
    if (value.private === true) return undefined;
    return Object.fromEntries(Object.entries(value)
      .filter(([name]) => !skippedKeys.has(name))
      .map(([name, item]) => [name, prepareProfile(item, name)])
      .filter(([, item]) => item !== undefined));
  }
  if (["url", "website", "image"].includes(key) && typeof value === "string") {
    try {
      if (!["http:", "https:"].includes(new URL(value).protocol)) return "";
    } catch {
      return "";
    }
  }
  return value;
}

function validateProfile(profile) {
  if (!profile || typeof profile !== "object" || Array.isArray(profile) ||
      typeof profile.name !== "string" || !profile.name.trim()) {
    throw new Error("The resume must be an object with a non-empty name.");
  }
  for (const section of ["employment", "education"]) {
    const history = profile[section]?.history;
    if (history !== undefined && !Array.isArray(history)) {
      throw new Error(`${section}.history must be an array.`);
    }
  }
  for (const section of ["social", "writing", "interests", "projects"]) {
    if (profile[section] !== undefined && !Array.isArray(profile[section])) {
      throw new Error(`${section} must be an array.`);
    }
  }
  return profile;
}

function readProfile(filename = path.join(root, "cv.json")) {
  const profile = JSON.parse(fs.readFileSync(filename, "utf8"));
  validateProfile(profile);
  return validateProfile(prepareProfile(profile));
}

function markdownProfile(value, key = "") {
  if (Array.isArray(value)) return value.map(item => markdownProfile(item, key));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([name, item]) =>
      [name, markdownProfile(item, name)]));
  }
  if (typeof value === "string") {
    if (key === "summary") return markdown.render(value);
    if (key === "brief" || key === "highlights") return markdown.renderInline(value);
  }
  return value;
}

function formatDate(value, format = "YYYY-MM") {
  if (typeof value !== "string" || !value.trim()) return "";
  if (/^(present|current|now)$/i.test(value.trim())) return "Present";
  const match = /^(\d{4})(?:-(\d{1,2})(?:-\d{1,2})?)?$/.exec(value.trim());
  if (!match) return value;
  return format === "YYYY" || !match[2] ? match[1] : `${match[1]}-${match[2].padStart(2, "0")}`;
}

function dateRange(entry, format) {
  if (!entry) return "";
  const dateFormat = typeof format === "string" ? format : "YYYY-MM";
  const from = formatDate(entry.start, dateFormat);
  const to = formatDate(entry.end, dateFormat);
  if (!from) return to;
  if (from === to) return from;
  return `${from} — ${to || "Present"}`;
}

function containedPath(directory, filename) {
  const absolute = path.resolve(directory, filename);
  const relative = path.relative(directory, absolute);
  if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`Theme path leaves its directory: ${filename}`);
  }
  return absolute;
}

function renderResume(profile, themeDirectory) {
  const data = validateProfile(prepareProfile(profile));
  const theme = JSON.parse(fs.readFileSync(path.join(themeDirectory, "theme.json"), "utf8"));
  const engine = Handlebars.create();
  engine.registerHelper({
    dateRange,
    formatDate,
    initialWords: name => typeof name === "string" ? name.trim().split(/\s+/).slice(0, -1).join(" ") : "",
    lastWord: name => typeof name === "string" ? name.trim().split(/\s+/).at(-1) : ""
  });
  for (const helper of theme.helpers || []) {
    engine.registerHelper(require(containedPath(themeDirectory, helper)));
  }
  const template = fs.readFileSync(containedPath(themeDirectory, theme.template), "utf8");
  const stylesheet = theme.stylesheet
    ? fs.readFileSync(containedPath(themeDirectory, theme.stylesheet), "utf8") : "";
  const html = engine.compile(template)({ RAW: data, r: markdownProfile(data), stylesheet });
  return { html, theme };
}

function buildHtml(themeName, outputDirectory = path.join(root, "out")) {
  const themeDirectory = containedPath(path.join(root, "themes"), themeName);
  const htmlPath = path.join(outputDirectory, "index.html");
  // Remove the PDF's intermediate page so failed rendering cannot publish it.
  fs.rmSync(htmlPath, { force: true });
  const { html, theme } = renderResume(readProfile(), themeDirectory);
  if (!html.trim()) throw new Error("The theme generated an empty resume.");
  fs.mkdirSync(outputDirectory, { recursive: true });
  for (const asset of theme.assets || []) {
    const destination = containedPath(outputDirectory, asset);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(containedPath(themeDirectory, asset), destination);
  }
  fs.writeFileSync(htmlPath, html);
  console.log(`Generated ${theme.title} HTML and ${(theme.assets || []).length} theme assets.`);
  return htmlPath;
}

module.exports = { buildHtml, containedPath, dateRange, formatDate, prepareProfile, readProfile, renderResume, validateProfile };
