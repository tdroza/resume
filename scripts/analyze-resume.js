const { readProfile } = require("./lib/render-resume");
const profile = readProfile();

console.log(`Validated FRESH resume: ${profile.name}`);
for (const [section, entries] of Object.entries({
  employment: profile.employment?.history,
  education: profile.education?.history,
  skills: profile.skills?.sets,
  social: profile.social,
  writing: profile.writing,
  interests: profile.interests,
  projects: profile.projects
})) {
  console.log(`${section}: ${entries?.length || 0}`);
}
