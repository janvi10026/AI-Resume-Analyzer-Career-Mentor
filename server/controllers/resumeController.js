const fs = require("fs");
const { PDFParse } = require("pdf-parse");

const { callJSON } = require("../utils/llm");
const {
  hasSkill,
  skillInText,
  uniqueStrings,
} = require("../utils/skillMatch");

// =====================================================
// LEGACY SKILL LISTS
// These are now ONLY used as a FALLBACK when AI role
// detection is unavailable, and to help Job Matching.
// =====================================================

const skillsList = [
  "Java",
  "Python",
  "JavaScript",
  "HTML",
  "CSS",
  "React.js",
  "Next.js",
  "Node.js",
  "Express.js",
  "REST APIs",
  "MongoDB",
  "MySQL",
  "Git",
  "GitHub",
  "Postman",
  "Pandas",
  "NumPy",
  "Scikit-learn",
  "XGBoost",
  "SMOTE",
  "Matplotlib",
  "Docker",
  "AWS",
];

const legacyRequiredSkills = [
  "JavaScript",
  "React.js",
  "Node.js",
  "Express.js",
  "MongoDB",
  "MySQL",
  "Git",
  "GitHub",
  "REST APIs",
  "Docker",
  "AWS",
];

const legacyKeywords = [
  "developer",
  "software",
  "web",
  "api",
  "database",
  "programming",
];

// Resume sections (with common alternative headings)
const sectionAliases = {
  education: ["education", "academic", "qualification"],
  experience: [
    "experience",
    "employment",
    "internship",
    "work history",
  ],
  projects: ["projects", "project", "portfolio", "case studies"],
  skills: ["skills", "competencies", "expertise"],
};

// =====================================================
// ROLE DETECTION PROMPT
// =====================================================

const ROLE_SYSTEM_PROMPT = `You are an expert technical recruiter, ATS specialist and career coach who understands EVERY professional domain (software, data, design, marketing, finance, HR, healthcare, operations, sales, education, legal, engineering, etc.).

You receive the plain text of ONE resume. Analyse it and return ONLY a JSON object.

STRICT RULES
1. Detect the single most appropriate professional role/domain from the resume itself (job titles, skills, tools, projects, experience, education, certifications, terminology). There is NO fixed list of roles - use a natural, specific job title (e.g. "Java Backend Developer", "Clinical Research Associate", "Financial Analyst").
2. Never default to "Full Stack Developer" or any other role unless the resume supports it.
3. If several roles fit, choose the strongest as detectedRole and put the runner-up in secondaryRole (otherwise use an empty string).
4. roleConfidence is an integer 0-100 reflecting how strongly the resume evidence supports detectedRole.
5. "skillsFound" must contain ONLY skills, tools, technologies or competencies that are EXPLICITLY written in the resume text. Never infer or invent.
6. "requiredSkills" are the 8-12 skills that job postings for this exact role (at the candidate's experience level) most commonly require. Use short industry-standard names.
7. "missingSkills" are 5-8 skills from that role's requirements (or closely adjacent, high-value skills) that do NOT appear in the resume. They must be specific to the detected role - never generic filler such as Docker/AWS for a non-technical role.
8. "roleKeywords" are 8-12 words/phrases recruiters and ATS systems search for in this role (skills, tools, methodologies, domain terms).
9. Consider experience level (student/fresher, junior, mid, senior) and keep everything realistic for it.
10. "resumeSummary" is 2-3 sentences and must start with "This resume belongs to a" or "This resume belongs to an", followed by the detected role and the candidate's real strengths taken from the resume.

Return exactly this JSON shape:
{
  "detectedRole": "",
  "roleConfidence": 0,
  "secondaryRole": "",
  "roleReason": "one sentence citing evidence from the resume",
  "experienceLevel": "Student/Fresher | Junior | Mid-level | Senior",
  "requiredSkills": [],
  "skillsFound": [],
  "missingSkills": [],
  "roleKeywords": [],
  "resumeSummary": ""
}`;

// =====================================================
// FALLBACK (AI unavailable) - keeps the old behaviour
// =====================================================

const buildFallbackProfile = (resumeText) => {
  const skillsFound = skillsList.filter((skill) =>
    hasSkill(resumeText, skill)
  );

  const resumeSummary =
    skillsFound.length > 0
      ? `Automatic role detection is currently unavailable. Skills detected in this resume include ${skillsFound
          .slice(0, 6)
          .join(", ")}.`
      : "Automatic role detection is currently unavailable. No common skills were detected in this resume.";

  return {
    roleDetectionFailed: true,
    detectedRole: "Role could not be detected",
    roleConfidence: 0,
    secondaryRole: "",
    roleReason: "",
    experienceLevel: "",
    requiredSkills: legacyRequiredSkills,
    skillsFound,
    missingSkills: legacyRequiredSkills.filter(
      (skill) => !hasSkill(resumeText, skill)
    ),
    roleKeywords: legacyKeywords,
    resumeSummary,
  };
};

// =====================================================
// AI ROLE DETECTION (+ verification against resume text)
// =====================================================

const buildAIProfile = async (resumeText) => {
  const raw = await callJSON({
    system: ROLE_SYSTEM_PROMPT,
    user: `RESUME TEXT:\n"""\n${resumeText.slice(0, 14000)}\n"""`,
  });

  const detectedRole =
    typeof raw.detectedRole === "string" ? raw.detectedRole.trim() : "";

  const requiredSkills = uniqueStrings(raw.requiredSkills, 14);

  if (!detectedRole || requiredSkills.length < 3) {
    throw new Error("AI returned an incomplete role analysis");
  }

  // ---- Verify skills against the real resume text ----
  const claimedSkills = uniqueStrings(raw.skillsFound, 60).filter(
    (skill) => skillInText(resumeText, skill)
  );

  const requiredPresent = requiredSkills.filter((skill) =>
    skillInText(resumeText, skill)
  );

  const skillsFound = uniqueStrings(
    [...claimedSkills, ...requiredPresent],
    40
  );

  // Missing = role requirements / AI suggestions NOT in the resume
  const missingSkills = uniqueStrings(
    [...(Array.isArray(raw.missingSkills) ? raw.missingSkills : []), ...requiredSkills],
    50
  )
    .filter((skill) => !skillInText(resumeText, skill))
    .slice(0, 8);

  const roleKeywords = uniqueStrings(raw.roleKeywords, 12);

  const confidence = Math.round(Number(raw.roleConfidence));

  return {
    roleDetectionFailed: false,
    detectedRole,
    roleConfidence: Number.isFinite(confidence)
      ? Math.max(0, Math.min(100, confidence))
      : 0,
    secondaryRole:
      typeof raw.secondaryRole === "string" ? raw.secondaryRole.trim() : "",
    roleReason:
      typeof raw.roleReason === "string" ? raw.roleReason.trim() : "",
    experienceLevel:
      typeof raw.experienceLevel === "string"
        ? raw.experienceLevel.trim()
        : "",
    requiredSkills,
    skillsFound,
    missingSkills,
    roleKeywords: roleKeywords.length > 0 ? roleKeywords : legacyKeywords,
    resumeSummary:
      typeof raw.resumeSummary === "string" && raw.resumeSummary.trim()
        ? raw.resumeSummary.trim()
        : `This resume belongs to a ${detectedRole}.`,
  };
};

// =====================================================
// 1. ANALYZE RESUME
// =====================================================

const analyzeResume = async (req, res) => {
  try {
    // -------------------------------------------------
    // CHECK FILE
    // -------------------------------------------------

    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a resume PDF",
      });
    }

    // -------------------------------------------------
    // READ PDF + EXTRACT TEXT
    // -------------------------------------------------

    const dataBuffer = fs.readFileSync(req.file.path);

    const parser = new PDFParse({
      data: dataBuffer,
    });

    const result = await parser.getText();

    const resumeText = result.text || "";

    console.log("====================================");
    console.log("RESUME TEXT LENGTH:", resumeText.length);
    console.log("====================================");

    // =================================================
    // ROLE DETECTION + ROLE-SPECIFIC SKILLS
    // =================================================

    let profile;

    try {
      if (resumeText.trim().length < 30) {
        throw new Error("Not enough text extracted from PDF");
      }

      profile = await buildAIProfile(resumeText);
    } catch (aiError) {
      console.error("Role detection failed, using fallback:", aiError.message);

      profile = buildFallbackProfile(resumeText);
    }

    const {
      requiredSkills,
      skillsFound,
      missingSkills,
      roleKeywords,
      resumeSummary,
    } = profile;

    // =================================================
    // ATS SCORE (same breakdown as before, now role-aware)
    // =================================================

    // -------------------------------------------------
    // 1. SKILLS SCORE - 40  (role-specific required skills)
    // -------------------------------------------------

    const totalRequiredSkills = requiredSkills.length;

    const requiredSkillsFound = requiredSkills.filter((skill) =>
      skillInText(resumeText, skill)
    ).length;

    const skillsScore =
      totalRequiredSkills > 0
        ? Math.round((requiredSkillsFound / totalRequiredSkills) * 40)
        : 0;

    // -------------------------------------------------
    // 2. RESUME SECTIONS SCORE - 20
    // -------------------------------------------------

    const sectionNames = Object.keys(sectionAliases);

    const sectionsFound = sectionNames.filter((section) =>
      sectionAliases[section].some((alias) => hasSkill(resumeText, alias))
    );

    const sectionsScore = Math.round(
      (sectionsFound.length / sectionNames.length) * 20
    );

    // -------------------------------------------------
    // 3. KEYWORDS SCORE - 20  (role-specific keywords)
    // -------------------------------------------------

    const keywordsFound = roleKeywords.filter((keyword) =>
      skillInText(resumeText, keyword)
    );

    const keywordScore =
      roleKeywords.length > 0
        ? Math.round((keywordsFound.length / roleKeywords.length) * 20)
        : 0;

    // -------------------------------------------------
    // 4. CONTACT INFORMATION SCORE - 10
    // -------------------------------------------------

    let contactScore = 0;

    const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(
      resumeText
    );

    const hasPhone = /(\+91[\s-]?)?[6-9]\d{9}/.test(resumeText);

    if (hasEmail) {
      contactScore += 5;
    }

    if (hasPhone) {
      contactScore += 5;
    }

    // -------------------------------------------------
    // 5. CONTENT SCORE - 10
    // -------------------------------------------------

    const wordCount = resumeText
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

    let contentScore = 0;

    if (wordCount >= 200) {
      contentScore = 10;
    } else if (wordCount >= 100) {
      contentScore = 7;
    } else if (wordCount >= 50) {
      contentScore = 4;
    }

    // -------------------------------------------------
    // FINAL ATS SCORE
    // -------------------------------------------------

    const atsScore = Math.min(
      100,
      skillsScore +
        sectionsScore +
        keywordScore +
        contactScore +
        contentScore
    );

    const atsDetails = {
      skillsScore: skillsScore,
      sectionsScore: sectionsScore,
      keywordScore: keywordScore,
      contactScore: contactScore,
      contentScore: contentScore,
      wordCount: wordCount,
    };

    // =================================================
    // DEBUG
    // =================================================

    console.log("====================================");
    console.log("DETECTED ROLE:", profile.detectedRole);
    console.log("ROLE CONFIDENCE:", profile.roleConfidence);
    console.log("SKILLS FOUND:", skillsFound);
    console.log("MISSING SKILLS:", missingSkills);
    console.log("ATS DETAILS:", atsDetails);
    console.log("FINAL ATS SCORE:", atsScore);
    console.log("====================================");

    // =================================================
    // SEND RESPONSE (all old fields preserved)
    // =================================================

    return res.status(200).json({
      message: "Resume analyzed successfully",

      text: resumeText,

      skillsFound: skillsFound,

      missingSkills: missingSkills,

      atsScore: atsScore,

      atsDetails: atsDetails,

      resumeSummary: resumeSummary,

      // ---- NEW: role detection fields ----
      detectedRole: profile.detectedRole,
      roleConfidence: profile.roleConfidence,
      secondaryRole: profile.secondaryRole,
      roleReason: profile.roleReason,
      experienceLevel: profile.experienceLevel,
      requiredSkills: requiredSkills,
      roleKeywords: roleKeywords,
      roleDetectionFailed: profile.roleDetectionFailed,
    });
  } catch (error) {
    console.error("Resume Analysis Error:", error);

    return res.status(500).json({
      message: "Failed to analyze resume",
      error: error.message,
    });
  }
};

// =====================================================
// 2. JOB DESCRIPTION MATCHING (works for any domain)
// =====================================================

const JOB_SYSTEM_PROMPT = `You extract requirements from a job description for ANY profession.
Return ONLY JSON: {"jobSkills": []}
List 5-25 concrete hard skills, tools, technologies, methodologies, certifications and domain competencies the job asks for. Use short, standard names (e.g. "Spring Boot", "Google Analytics", "Figma", "IFRS"). Exclude generic soft skills (team player, good communication) and exclude company benefits. Only include things actually stated or clearly implied in the job description.`;

const extractJobSkills = async (jobDescription) => {
  // Legacy dictionary hits (always kept, so old behaviour still works)
  const legacyHits = skillsList.filter((skill) =>
    hasSkill(jobDescription, skill)
  );

  try {
    const raw = await callJSON({
      system: JOB_SYSTEM_PROMPT,
      user: `JOB DESCRIPTION:\n"""\n${jobDescription.slice(0, 8000)}\n"""`,
    });

    const aiSkills = uniqueStrings(raw.jobSkills, 25);

    return uniqueStrings([...aiSkills, ...legacyHits], 30);
  } catch (error) {
    console.error(
      "AI job skill extraction failed, using fallback:",
      error.message
    );

    return legacyHits;
  }
};

const analyzeJobMatch = async (req, res) => {
  try {
    const { resumeText, jobDescription } = req.body;

    if (!resumeText) {
      return res.status(400).json({
        message: "Resume text is required",
      });
    }

    if (!jobDescription) {
      return res.status(400).json({
        message: "Job description is required",
      });
    }

    // -------------------------------------------------
    // JOB SKILLS
    // -------------------------------------------------

    const jobSkills = await extractJobSkills(jobDescription);

    // -------------------------------------------------
    // MATCHING / MISSING SKILLS (verified in resume text)
    // -------------------------------------------------

    const matchingSkills = jobSkills.filter((skill) =>
      skillInText(resumeText, skill)
    );

    const missingJobSkills = jobSkills.filter(
      (skill) => !skillInText(resumeText, skill)
    );

    // -------------------------------------------------
    // JOB MATCH SCORE
    // -------------------------------------------------

    let jobMatchScore = 0;

    if (jobSkills.length > 0) {
      jobMatchScore = Math.round(
        (matchingSkills.length / jobSkills.length) * 100
      );
    }

    console.log("====================================");
    console.log("JOB SKILLS:", jobSkills);
    console.log("MATCHING SKILLS:", matchingSkills);
    console.log("MISSING JOB SKILLS:", missingJobSkills);
    console.log("JOB MATCH SCORE:", jobMatchScore);
    console.log("====================================");

    return res.status(200).json({
      message: "Job description analyzed successfully",

      jobMatchScore: jobMatchScore,

      jobSkills: jobSkills,

      matchingSkills: matchingSkills,

      missingJobSkills: missingJobSkills,
    });
  } catch (error) {
    console.error("Job Match Error:", error);

    return res.status(500).json({
      message: "Failed to analyze job description",
      error: error.message,
    });
  }
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  analyzeResume,
  analyzeJobMatch,
};