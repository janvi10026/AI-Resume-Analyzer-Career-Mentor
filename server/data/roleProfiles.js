// =====================================================
// EXACT TEXT MATCHING (shared helper)
// =====================================================

const hasSkill = (text, skill) => {
  const escapedSkill = skill.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  const regex = new RegExp(
    `(^|\\s|[^a-zA-Z0-9])${escapedSkill}(?=\\s|[^a-zA-Z0-9]|$)`,
    "i"
  );

  return regex.test(text);
};

// =====================================================
// FALLBACK ROLE DATASET
// Used ONLY when Gemini is not configured or the API call fails.
// This is intentionally broader than 4 roles, but it is still a
// fixed list — real "any domain" detection happens via Gemini.
// =====================================================

const roleProfiles = [
  {
    label: "Full Stack Developer",
    requiredSkills: ["JavaScript", "React.js", "Node.js", "Express.js", "MongoDB", "MySQL", "Git", "GitHub", "REST APIs", "Docker", "AWS"],
    keywords: ["full stack", "frontend", "backend", "web application", "developer", "api"],
  },
  {
    label: "Backend Developer",
    requiredSkills: ["Python", "Java", "Node.js", "Express.js", "MySQL", "MongoDB", "REST APIs", "Docker", "AWS", "Git"],
    keywords: ["backend", "server-side", "microservices", "database", "api", "architecture"],
  },
  {
    label: "Frontend Developer",
    requiredSkills: ["JavaScript", "HTML", "CSS", "React.js", "Next.js", "Git", "GitHub"],
    keywords: ["frontend", "ui", "responsive", "user interface", "web design", "css"],
  },
  {
    label: "Java Backend Developer",
    requiredSkills: ["Java", "Spring Boot", "REST APIs", "MySQL", "Hibernate", "Microservices", "Docker", "Git", "Kubernetes", "CI/CD"],
    keywords: ["java", "spring boot", "microservices", "enterprise", "backend", "hibernate"],
  },
  {
    label: "Python Developer",
    requiredSkills: ["Python", "FastAPI", "Django", "Flask", "PostgreSQL", "REST APIs", "Docker", "Git", "SQL"],
    keywords: ["python", "backend", "api", "automation", "scripting", "django"],
  },
  {
    label: "Data Scientist",
    requiredSkills: ["Python", "Pandas", "NumPy", "Scikit-learn", "Matplotlib", "Machine Learning", "SQL", "Statistics", "Deep Learning"],
    keywords: ["data science", "machine learning", "model", "prediction", "analysis", "dataset"],
  },
  {
    label: "Data Analyst",
    requiredSkills: ["SQL", "Excel", "Python", "Power BI", "Tableau", "Data Visualization", "Pandas", "Statistics"],
    keywords: ["data analysis", "dashboard", "reporting", "insights", "visualization", "metrics"],
  },
  {
    label: "Machine Learning Engineer",
    requiredSkills: ["Python", "TensorFlow", "PyTorch", "Scikit-learn", "MLOps", "Deep Learning", "SQL", "Docker", "AWS"],
    keywords: ["machine learning", "model deployment", "neural network", "mlops", "training", "inference"],
  },
  {
    label: "DevOps Engineer",
    requiredSkills: ["Docker", "Kubernetes", "AWS", "CI/CD", "Jenkins", "Terraform", "Linux", "Git", "Ansible"],
    keywords: ["devops", "ci/cd", "infrastructure", "automation", "deployment", "cloud"],
  },
  {
    label: "Cloud Engineer",
    requiredSkills: ["AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "Networking", "Linux"],
    keywords: ["cloud", "infrastructure", "scalability", "deployment", "architecture", "aws"],
  },
  {
    label: "QA / Automation Tester",
    requiredSkills: ["Selenium", "Java", "TestNG", "API Testing", "Postman", "JIRA", "Automation Testing", "Manual Testing"],
    keywords: ["testing", "qa", "quality assurance", "test cases", "automation", "bug"],
  },
  {
    label: "Android Developer",
    requiredSkills: ["Kotlin", "Java", "Android SDK", "Jetpack Compose", "REST APIs", "SQLite", "Git", "Firebase"],
    keywords: ["android", "mobile app", "kotlin", "play store", "app development", "ui"],
  },
  {
    label: "iOS Developer",
    requiredSkills: ["Swift", "SwiftUI", "Xcode", "REST APIs", "Core Data", "Git", "Firebase"],
    keywords: ["ios", "mobile app", "swift", "app store", "app development", "ui"],
  },
  {
    label: "UI/UX Designer",
    requiredSkills: ["Figma", "Wireframing", "Prototyping", "User Research", "Design Systems", "Adobe XD", "Usability Testing"],
    keywords: ["ui/ux", "design", "user experience", "wireframe", "prototype", "figma"],
  },
  {
    label: "Digital Marketing Specialist",
    requiredSkills: ["SEO", "Google Ads", "Google Analytics", "Content Marketing", "Social Media Marketing", "Email Marketing"],
    keywords: ["marketing", "seo", "campaign", "digital marketing", "social media", "analytics"],
  },
  {
    label: "Business Analyst",
    requiredSkills: ["SQL", "Excel", "Requirement Gathering", "Stakeholder Management", "Power BI", "Data Analysis", "Agile"],
    keywords: ["business analyst", "requirements", "stakeholder", "process improvement", "documentation"],
  },
  {
    label: "HR Specialist",
    requiredSkills: ["Recruitment", "Onboarding", "HRMS", "Employee Engagement", "Payroll", "Performance Management"],
    keywords: ["human resources", "recruitment", "hr", "employee", "talent acquisition", "payroll"],
  },
  {
    label: "Content Writer",
    requiredSkills: ["SEO Writing", "Content Strategy", "Copywriting", "Editing", "WordPress", "Research"],
    keywords: ["content writing", "copywriting", "blog", "editorial", "seo content", "articles"],
  },
  {
    label: "Cybersecurity Analyst",
    requiredSkills: ["Network Security", "Penetration Testing", "SIEM", "Firewalls", "Vulnerability Assessment", "Linux"],
    keywords: ["cybersecurity", "security", "vulnerability", "threat", "incident response", "network"],
  },
];

// =====================================================
// FALLBACK DETECTION ENGINE (keyword/skill scoring)
// =====================================================

const detectRoleFallback = (resumeText) => {
  const scored = roleProfiles.map((profile) => {
    const allTerms = [...profile.requiredSkills, ...profile.keywords];
    const matched = allTerms.filter((term) => hasSkill(resumeText, term));
    const score = allTerms.length
      ? Math.round((matched.length / allTerms.length) * 100)
      : 0;

    return { profile, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const best = scored[0];
  const second = scored[1];

  const requiredSkills = best.profile.requiredSkills;
  const skillsFound = requiredSkills.filter((skill) => hasSkill(resumeText, skill));
  const missingSkills = requiredSkills.filter((skill) => !hasSkill(resumeText, skill));

  return {
    detectedRole: best.profile.label,
    roleConfidence: best.score,
    secondaryRole: second && second.score >= 30 ? second.profile.label : null,
    roleReason: "Detected using local keyword/skill matching (AI detection was unavailable).",
    requiredSkills,
    skillsFound,
    missingSkills,
    roleKeywords: best.profile.keywords,
  };
};

// =====================================================
// SHARED SKILLS POOL — used by Job Description Matching
// (role-independent, so job-match keeps working for any role)
// =====================================================

const allSkillsPool = Array.from(
  new Set(
    roleProfiles.flatMap((profile) => [
      ...profile.requiredSkills,
      ...profile.keywords,
    ])
  )
);

module.exports = {
  hasSkill,
  roleProfiles,
  detectRoleFallback,
  allSkillsPool,
};