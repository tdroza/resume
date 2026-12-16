const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Handlebars = require("handlebars");
const { containedPath, dateRange, formatDate, prepareProfile, readProfile, renderResume, validateProfile } = require("../scripts/lib/render-resume");

const root = path.resolve(__dirname, "..");
const themes = ["developer-theme", "positive"];
const render = (profile, theme) => renderResume(profile, path.join(root, "themes", theme)).html;

test("both layouts include the current profile's employment and qualifications", () => {
  const profile = readProfile();
  for (const theme of themes) {
    const html = render(profile, theme);
    for (const value of [profile.name, profile.info.label,
      ...profile.employment.history.flatMap(entry => [entry.position, entry.employer]),
      ...profile.education.history.map(entry => entry.title || entry.institution),
      ...profile.skills.sets.map(entry => entry.name),
      ...profile.writing.map(entry => entry.title)].filter(Boolean)) {
      assert(html.includes(Handlebars.escapeExpression(value)), `${theme}: missing ${value}`);
    }
    assert(!/James Lee|Lorem ipsum|\?\?\?/.test(html));
    const themeInfo = JSON.parse(fs.readFileSync(path.join(root, "themes", theme, "theme.json")));
    for (const asset of themeInfo.assets) {
      assert(fs.statSync(path.join(root, "themes", theme, asset)).size > 0);
    }
  }
});

test("Markdown formatting is retained while raw HTML and executable links are escaped", () => {
  const profile = {
    name: '<img src=x onerror="alert(1)">',
    info: {
      image: "javascript:alert(1)",
      brief: '<script>alert(2)</script> **Strong text** [safe](https://example.com) [unsafe](javascript:alert(3))'
    },
    contact: { website: "data:text/html,<script>alert(4)</script>" },
    employment: { history: [{ position: "Engineer", employer: "Example & Co", url: "javascript:alert(5)", summary: "A **formatted** role" }] }
  };
  for (const theme of themes) {
    const html = render(profile, theme);
    assert(html.includes("<strong>Strong text</strong>"));
    assert(html.includes("<strong>formatted</strong>"));
    assert(html.includes("&lt;img"));
    assert(html.includes("Example &amp; Co"));
    assert(!/<img[^>]*onerror=/.test(html));
    assert(!html.includes("<script>alert(2)</script>"));
    assert(!/(?:href|src)="\s*(?:javascript|data):/i.test(html));
  }
});

test("private entries never reach either rendered document", () => {
  const profile = {
    name: "Example Person",
    employment: { history: [
      { employer: "PRIVATE_EMPLOYER", private: true, summary: "PRIVATE_DESCRIPTION" },
      { employer: "Public employer", summary: "Public description" }
    ] },
    education: { history: [{ institution: "PRIVATE_INSTITUTION", private: true }] },
    social: [{ network: "Github", url: "https://example.com/PRIVATE_URL", private: true }]
  };
  for (const theme of themes) {
    const html = render(profile, theme);
    assert(!html.includes("PRIVATE_"));
    assert(html.includes("Public employer"));
    assert(html.includes("Public description"));
  }
  assert.equal(profile.employment.history.length, 2, "rendering must not mutate input data");
});

test("prototype-shaped keys and unsafe profile URLs are removed", () => {
  const source = JSON.parse('{"name":"Example","__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"social":[{"url":"https://example.com/?a=1&b=2"},{"url":" JAVASCRIPT:alert(1)"}],"info":{"image":"file:///etc/passwd"}}');
  const data = prepareProfile(source);
  assert(!Object.hasOwn(data, "__proto__"));
  assert(!Object.hasOwn(data, "constructor"));
  assert.equal({}.polluted, undefined);
  assert.equal(data.social[0].url, "https://example.com/?a=1&b=2");
  assert.equal(data.social[1].url, "");
  assert.equal(data.info.image, "");
});

test("dates preserve the supplied precision and handle single award years", () => {
  assert.equal(formatDate("2006"), "2006");
  assert.equal(formatDate("2022-1-30"), "2022-01");
  assert.equal(formatDate("2026-12-11", "YYYY"), "2026");
  assert.equal(dateRange({ end: "2006" }), "2006");
  assert.equal(dateRange({ start: "2024-02-01" }, "YYYY"), "2024 — Present");
  assert.equal(dateRange({ start: "2020", end: "2020" }), "2020");
  assert.equal(dateRange({}), "");
});

test("malformed profile structures fail before publishing", () => {
  assert.throws(() => validateProfile({}), /name/);
  assert.throws(() => validateProfile({ name: "Example", employment: { history: {} } }), /history/);
  assert.throws(() => validateProfile({ name: "Example", social: {} }), /social/);
  for (const theme of themes) assert.doesNotThrow(() => render({ name: "Example" }, theme));
});

test("theme files and output assets cannot escape their configured directories", () => {
  const directory = path.join(root, "themes/developer-theme");
  assert.throws(() => containedPath(directory, "../outside.html"), /leaves its directory/);
  assert.throws(() => containedPath(directory, path.resolve(root, "package.json")), /leaves its directory/);
  assert.equal(containedPath(directory, "src/developer-html.html"), path.join(directory, "src/developer-html.html"));
});
