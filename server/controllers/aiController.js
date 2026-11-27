const { callJSON } = require("../utils/llm");
const { uniqueStrings } = require("../utils/skillMatch");

// =====================================================
// PROMPT
// =====================================================

const SUGGESTIONS_SYSTEM_PROMPT = `You are a senior career mentor and ATS expert who coaches candidates in EVERY professional domain.

You receive a resume, the role/domain already detected for it, and the skills that were verified as present or missing. Produce career guidance written specifically for THAT role and THAT candidate. Return ONLY a JSON object.

STRICT RULES
1. Everything must be specific to the detected role - never generic advice that would fit any job.
2. Use only facts that appear in the resume. Do NOT invent employers, degrees, numbers, certifications or achievements. If a metric would help, use a bracketed placeholder such as [X%] for the candidate to fill in.
3. Never claim the candidate already has a skill that is listed as missing.
4. Keep advice realistic for the candidate's experience level.
5. Learning recommendations should focus on the missing skills and on deepening strong existing skills, and should say briefly WHY it matters for this role.
6. Project ideas must be achievable for this level and use tools from this role's field (for a designer suggest design case studies, for a marketer suggest campaigns, for a developer suggest applications, and so on).
7. Each list item is one clear sentence.

Return exactly this JSON shape:
{
  "resumeImprovements": [5-6 items],
  "technicalSkills": [5-7 items],
  "projectSuggestions": [3-4 items],
  "careerSuggestions": [4-5 items covering next roles, growth path, certifications, networking or portfolio],
  "summaryImprovement": "a ready-to-use professional summary of 2-3 sentences for this role",
  "atsOptimization": [5-6 items with role-specific keywords and formatting tips]
}`;

// =====================================================
// ROLE-AWARE FALLBACK (used only if the AI call fails)
// =====================================================

const buildFallbackSuggestions = ({
  detectedRole,
  skillsFound,
  missingSkills,
  roleKeywords,
}) => {
  const role = detectedRole || "your target role";
  const topSkills = skillsFound.slice(0, 4).join(", ");

  const technicalSkills = [
    ...missingSkills
      .slice(0, 5)
      .map(
        (skill) =>
          `Learn ${skill} - it is commonly expected for ${role} positions.`
      ),
    ...(topSkills
      ? [`Deepen your existing strengths in ${topSkills} with advanced, real-world practice.`]
      : []),
  ];

  if (technicalSkills.length === 0) {
    technicalSkills.push(
      `Review current ${role} job postings and learn the tools that appear most often.`
    );
  }

  return {
    resumeImprovements: [
      `Write a professional summary that clearly targets the ${role} role.`,
      "Add measurable achievements (numbers, percentages, results) to your experience or projects.",
      "Start each bullet point with a strong action verb.",
      "Group your skills into clear categories so recruiters can scan them quickly.",
      "Keep the resume concise, consistent and easy to read.",
    ],

    technicalSkills,

    projectSuggestions: [
      `Create a portfolio project that showcases ${topSkills || "your strongest skills"} for a ${role} role.`,
      ...missingSkills
        .slice(0, 2)
        .map(
          (skill) =>
            `Complete a small, practical project that uses ${skill} and add it to your resume.`
        ),
      "Document each project with the problem, your approach, tools used and the result.",
    ],

    careerSuggestions: [
      `Study 5-10 current ${role} job descriptions and note the recurring requirements.`,
      "Build a portfolio or online profile that proves your skills with real work.",
      "Look for relevant certifications or courses that strengthen your weakest areas.",
      "Network with professionals in your field and ask for feedback on your resume.",
    ],

    summaryImprovement: topSkills
      ? `Write a 2-3 line summary positioning yourself as a ${role} with strengths in ${topSkills}, mention your most relevant experience or projects, and state the value you bring to employers.`
      : `Write a 2-3 line summary positioning yourself as a ${role}, mentioning your most relevant experience, projects and the value you bring to employers.`,

    atsOptimization: [
      "Use standard headings: Summary, Skills, Experience, Projects, Education.",
      roleKeywords.length > 0
        ? `Include relevant keywords naturally, such as: ${roleKeywords
            .slice(0, 8)
            .join(", ")}.`
        : "Include keywords from the job descriptions you are targeting.",
      "Avoid tables, images and complex layouts that ATS software may not read.",
      "Use simple formatting and a standard font.",
      "Match the wording of the job description where it is truthful.",
    ],
  };
};

// =====================================================
// GENERATE SUGGESTIONS
// =====================================================

const generateSuggestions = async (req, res) => {
  try {
    const {
      resumeText,
      skillsFound = [],
      missingSkills = [],
      detectedRole = "",
      secondaryRole = "",
      experienceLevel = "",
      requiredSkills = [],
      roleKeywords = [],
      roleDetectionFailed = false,
    } = req.body;

    if (!resumeText) {
      return res.status(400).json({
        message: "Resume text is required",
      });
    }

    const found = uniqueStrings(skillsFound, 50);
    const missing = uniqueStrings(missingSkills, 20);
    const keywords = uniqueStrings(roleKeywords, 15);
    const required = uniqueStrings(requiredSkills, 20);

    const role =
      typeof detectedRole === "string" ? detectedRole.trim() : "";

    let suggestions;

    try {
      const user = `DETECTED ROLE: ${role || "Not detected - infer the most suitable role from the resume"}
SECONDARY ROLE: ${secondaryRole || "None"}
EXPERIENCE LEVEL: ${experienceLevel || "Unknown - infer from the resume"}
ROLE REQUIREMENTS: ${required.join(", ") || "Not available"}
SKILLS VERIFIED IN RESUME: ${found.join(", ") || "None detected"}
SKILLS MISSING FOR THIS ROLE: ${missing.join(", ") || "None"}
ROLE KEYWORDS: ${keywords.join(", ") || "Not available"}

RESUME TEXT:
"""
${String(resumeText).slice(0, 12000)}
"""`;

      const raw = await callJSON({
        system: SUGGESTIONS_SYSTEM_PROMPT,
        user,
        temperature: 0.4,
      });

      suggestions = {
        resumeImprovements: raw.resumeImprovements,
        technicalSkills: raw.technicalSkills,
        projectSuggestions: raw.projectSuggestions,
        careerSuggestions: raw.careerSuggestions,
        summaryImprovement: raw.summaryImprovement,
        atsOptimization: raw.atsOptimization,
      };

      // Keep only clean strings and make sure nothing important is empty
      const fallback = buildFallbackSuggestions({
        detectedRole: role,
        skillsFound: found,
        missingSkills: missing,
        roleKeywords: keywords,
      });

      const listKeys = [
        "resumeImprovements",
        "technicalSkills",
        "projectSuggestions",
        "careerSuggestions",
        "atsOptimization",
      ];

      for (const key of listKeys) {
        const cleaned = Array.isArray(suggestions[key])
          ? suggestions[key]
              .filter((item) => typeof item === "string" && item.trim())
              .map((item) => item.trim())
              .slice(0, 8)
          : [];

        suggestions[key] = cleaned.length > 0 ? cleaned : fallback[key];
      }

      suggestions.summaryImprovement =
        typeof suggestions.summaryImprovement === "string" &&
        suggestions.summaryImprovement.trim()
          ? suggestions.summaryImprovement.trim()
          : fallback.summaryImprovement;
    } catch (aiError) {
      console.error(
        "AI suggestions failed, using role-aware fallback:",
        aiError.message
      );

      suggestions = buildFallbackSuggestions({
        detectedRole: role,
        skillsFound: found,
        missingSkills: missing,
        roleKeywords: keywords,
      });
    }

    return res.status(200).json({
      message: "AI suggestions generated successfully",
      suggestions: suggestions,
    });
  } catch (error) {
    console.error("AI Suggestions Error:", error);

    return res.status(500).json({
      message: "Failed to generate AI suggestions",
      error: error.message,
    });
  }
};

module.exports = {
  generateSuggestions,
};