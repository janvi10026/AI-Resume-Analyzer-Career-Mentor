// =====================================================
// SKILL MATCHING HELPERS (domain independent)
// Used to VERIFY that any skill / keyword suggested by
// the AI is really present in the resume text.
// =====================================================

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Common alternative spellings. Add more here any time you like.
// key = lower-case skill, value = other ways it is written in resumes.
const ALIASES = {
  "react.js": ["react", "reactjs", "react js"],
  "react": ["react.js", "reactjs"],
  "node.js": ["node", "nodejs", "node js"],
  "vue.js": ["vue", "vuejs"],
  "next.js": ["nextjs", "next js"],
  "express.js": ["expressjs", "express js"],
  "angular": ["angularjs", "angular.js"],
  "rest apis": ["rest api", "restful api", "restful apis", "restful web services", "restful services"],
  "rest api": ["rest apis", "restful api", "restful apis"],
  "postgresql": ["postgres"],
  "mongodb": ["mongo db"],
  "javascript": ["es6", "ecmascript"],
  "typescript": ["ts"],
  "aws": ["amazon web services"],
  "amazon web services": ["aws"],
  "gcp": ["google cloud", "google cloud platform"],
  "azure": ["microsoft azure"],
  "ci/cd": ["cicd", "ci cd", "continuous integration", "continuous delivery", "continuous deployment"],
  "kubernetes": ["k8s"],
  "machine learning": ["ml"],
  "natural language processing": ["nlp"],
  "nlp": ["natural language processing"],
  "deep learning": ["neural networks", "neural network"],
  "seo": ["search engine optimization", "search engine optimisation"],
  "search engine optimization": ["seo"],
  "sem": ["search engine marketing"],
  "ga4": ["google analytics 4"],
  "google analytics 4": ["ga4"],
  "google analytics": ["ga4", "google analytics 4"],
  "ui/ux": ["ui ux", "ux/ui", "ui and ux"],
  "user research": ["ux research"],
  "usability testing": ["user testing"],
  "conversion rate optimization": ["cro"],
  "cro": ["conversion rate optimization"],
  "sql": ["mysql", "postgresql", "sql server", "oracle sql", "t-sql", "pl/sql"],
  "power bi": ["powerbi"],
  "scikit-learn": ["sklearn", "scikit learn"],
  "unit testing": ["junit", "pytest", "jest", "unit tests"],
  "spring boot": ["springboot"],
  "microservices": ["micro services", "microservice"],
  "agile": ["scrum"],
  "scrum": ["agile"],
  "github": ["git hub"],
  "html": ["html5"],
  "css": ["css3"],
};

// Strict "whole word / phrase" match
const hasSkill = (text, skill) => {
  if (!text || !skill) return false;

  const cleaned = String(skill).trim();
  if (!cleaned) return false;

  // "Machine Learning" should also match "Machine\nLearning",
  // "Scikit-learn" should match "scikit learn", etc.
  const parts = cleaned.split(/[\s-]+/).filter(Boolean).map(escapeRegex);
  const body = parts.join("[\\s\\-]*");

  // Do not let "C" match "C++" / "C#", or "Java" match "JavaScript"
  const endsWithAlnum = /[a-z0-9]$/i.test(cleaned);
  const trailing = endsWithAlnum ? "(?![a-z0-9+#])" : "(?![a-z0-9])";

  try {
    return new RegExp(`(?<![a-z0-9])${body}${trailing}`, "i").test(text);
  } catch (error) {
    return false;
  }
};

// Match a skill OR any of its well-known aliases
const skillInText = (text, skill) => {
  if (hasSkill(text, skill)) return true;

  const aliases = ALIASES[String(skill).trim().toLowerCase()] || [];
  return aliases.some((alias) => hasSkill(text, alias));
};

// Trim, drop empties, remove case-insensitive duplicates
const uniqueStrings = (items, limit = 50) => {
  if (!Array.isArray(items)) return [];

  const seen = new Set();
  const output = [];

  for (const item of items) {
    if (typeof item !== "string") continue;

    const value = item.trim();
    const key = value.toLowerCase();

    if (!value || value.length > 80 || seen.has(key)) continue;

    seen.add(key);
    output.push(value);

    if (output.length >= limit) break;
  }

  return output;
};

module.exports = {
  hasSkill,
  skillInText,
  uniqueStrings,
};