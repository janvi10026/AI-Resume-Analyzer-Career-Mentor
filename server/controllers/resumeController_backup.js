const fs = require("fs");
const { PDFParse } = require("pdf-parse");

// =====================================================
// SKILLS OUR ANALYZER CAN DETECT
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
  "AWS"
];

// =====================================================
// REQUIRED SKILLS FOR FULL STACK DEVELOPER
// =====================================================

const requiredSkills = [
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
  "AWS"
];

// =====================================================
// EXACT SKILL MATCHING FUNCTION
// =====================================================

const hasSkill = (resumeText, skill) => {
  const normalizedText = resumeText.toLowerCase();
  const normalizedSkill = skill.toLowerCase();

  // Escape special regex characters
  const escapedSkill = normalizedSkill.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  // Exact word/phrase matching
  const regex = new RegExp(
    `(^|[^a-z0-9+#.-])${escapedSkill}(?=$|[^a-z0-9+#.-])`,
    "i"
  );

  return regex.test(normalizedText);
};

// =====================================================
// FIND SKILLS
// =====================================================

const findSkills = (resumeText, skills) => {
  return skills.filter((skill) => hasSkill(resumeText, skill));
};

// =====================================================
// 1. ANALYZE RESUME
// =====================================================

const analyzeResume = async (req, res) => {
  try {
    // Check if PDF was uploaded
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a resume PDF"
      });
    }

    // Read uploaded PDF
    const dataBuffer = fs.readFileSync(req.file.path);

    // Extract text from PDF
    const parser = new PDFParse({
      data: dataBuffer
    });

    const result = await parser.getText();

    // Store resume text
    const resumeText = result.text || "";

    console.log("=================================");
    console.log("Resume Text:");
    console.log(resumeText);
    console.log("=================================");

    // =================================================
    // EXACT SKILL MATCHING
    // =================================================

    const skillsFound = findSkills(
      resumeText,
      skillsList
    );

    // =================================================
    // FIND MISSING REQUIRED SKILLS
    // =================================================

    const missingSkills = requiredSkills.filter(
      (skill) => !hasSkill(resumeText, skill)
    );

    // =================================================
    // CALCULATE ATS SCORE
    // =================================================

    const totalRequiredSkills = requiredSkills.length;

    const totalSkillsFound =
      totalRequiredSkills - missingSkills.length;

    const atsScore = Math.round(
      (totalSkillsFound / totalRequiredSkills) * 100
    );

    // =================================================
    // GENERATE RESUME SUMMARY
    // =================================================

    const resumeSummary =
      skillsFound.length > 0
        ? `This resume belongs to an aspiring Full Stack Developer with skills in ${skillsFound
            .slice(0, 6)
            .join(", ")}. The candidate has experience in web development and software technologies.`
        : "This resume belongs to a candidate interested in software development. More technical skills should be added to improve ATS compatibility.";

    // =================================================
    // LOG RESULTS
    // =================================================

    console.log("Skills Found:");
    console.log(skillsFound);

    console.log("Missing Skills:");
    console.log(missingSkills);

    console.log("ATS Score:");
    console.log(atsScore);

    console.log("Resume Summary:");
    console.log(resumeSummary);

    // =================================================
    // SEND RESPONSE
    // =================================================

    return res.status(200).json({
      message: "Resume analyzed successfully",

      text: resumeText,

      skillsFound: skillsFound,

      missingSkills: missingSkills,

      atsScore: atsScore,

      resumeSummary: resumeSummary
    });

  } catch (error) {
    console.error(
      "Resume Analysis Error:",
      error
    );

    return res.status(500).json({
      message: "Failed to analyze resume",
      error: error.message
    });
  }
};

// =====================================================
// 2. JOB DESCRIPTION MATCHING
// =====================================================

const analyzeJobMatch = async (req, res) => {
  try {
    const {
      resumeText,
      jobDescription
    } = req.body;

    // Check resume text
    if (!resumeText) {
      return res.status(400).json({
        message: "Resume text is required"
      });
    }

    // Check job description
    if (!jobDescription) {
      return res.status(400).json({
        message: "Job description is required"
      });
    }

    // =================================================
    // FIND SKILLS IN JOB DESCRIPTION
    // =================================================

    const jobSkills = findSkills(
      jobDescription,
      skillsList
    );

    // =================================================
    // FIND MATCHING SKILLS
    // =================================================

    const matchingSkills = jobSkills.filter(
      (skill) => hasSkill(resumeText, skill)
    );

    // =================================================
    // FIND MISSING JOB SKILLS
    // =================================================

    const missingJobSkills = jobSkills.filter(
      (skill) => !hasSkill(resumeText, skill)
    );

    // =================================================
    // CALCULATE JOB MATCH SCORE
    // =================================================

    let jobMatchScore = 0;

    if (jobSkills.length > 0) {
      jobMatchScore = Math.round(
        (matchingSkills.length / jobSkills.length) * 100
      );
    }

    // =================================================
    // LOG RESULTS
    // =================================================

    console.log("=================================");
    console.log("Job Description Analysis");
    console.log("=================================");

    console.log("Job Skills:");
    console.log(jobSkills);

    console.log("Matching Skills:");
    console.log(matchingSkills);

    console.log("Missing Job Skills:");
    console.log(missingJobSkills);

    console.log("Job Match Score:");
    console.log(jobMatchScore);

    // =================================================
    // SEND RESPONSE
    // =================================================

    return res.status(200).json({
      message: "Job description analyzed successfully",

      jobMatchScore: jobMatchScore,

      jobSkills: jobSkills,

      matchingSkills: matchingSkills,

      missingJobSkills: missingJobSkills
    });

  } catch (error) {
    console.error(
      "Job Match Error:",
      error
    );

    return res.status(500).json({
      message: "Failed to analyze job description",
      error: error.message
    });
  }
};

// =====================================================
// EXPORT CONTROLLERS
// =====================================================

module.exports = {
  analyzeResume,
  analyzeJobMatch
};