import { useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [suggestions, setSuggestions] = useState(null);

  const [jobDescription, setJobDescription] = useState("");
  const [jobMatch, setJobMatch] = useState(null);
  const [jobLoading, setJobLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // =====================================================
  // HANDLE PDF SELECTION
  // =====================================================

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    if (!selectedFile) {
      return;
    }

    if (selectedFile.type !== "application/pdf") {
      setError("Please select a PDF file only.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setError("");
    setAnalysis(null);
    setSuggestions(null);
    setJobMatch(null);
    setJobDescription("");
  };

  // =====================================================
  // ANALYZE RESUME
  // =====================================================

  const analyzeResume = async () => {
    if (!file) {
      setError("Please select a resume PDF first.");
      return;
    }

    setLoading(true);
    setError("");
    setAnalysis(null);
    setSuggestions(null);
    setJobMatch(null);

    try {
      // =================================================
      // STEP 1: UPLOAD AND ANALYZE RESUME
      // =================================================

      const formData = new FormData();

      formData.append("resume", file);

      const resumeResponse = await axios.post(
        "http://localhost:5000/api/resume/upload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const resumeData = resumeResponse.data;

      // DEBUG
      console.log("====================================");
      console.log("FULL RESUME RESPONSE:", resumeData);
      console.log("ATS DETAILS:", resumeData.atsDetails);
      console.log("ATS SCORE:", resumeData.atsScore);
      console.log("====================================");

      // =================================================
      // SAFELY NORMALIZE ATS DETAILS
      // =================================================

      const atsDetails = resumeData.atsDetails || {};

      const normalizedResumeData = {
        ...resumeData,

        atsScore: Number(resumeData.atsScore) || 0,

        atsDetails: {
          skillsScore: Number(atsDetails.skillsScore) || 0,
          sectionsScore: Number(atsDetails.sectionsScore) || 0,
          keywordScore: Number(atsDetails.keywordScore) || 0,
          contactScore: Number(atsDetails.contactScore) || 0,
          contentScore: Number(atsDetails.contentScore) || 0,
          wordCount: Number(atsDetails.wordCount) || 0,
        },

        skillsFound: Array.isArray(resumeData.skillsFound)
          ? resumeData.skillsFound
          : [],

        missingSkills: Array.isArray(resumeData.missingSkills)
          ? resumeData.missingSkills
          : [],

        // ---- Role detection (safe defaults if missing) ----
        detectedRole: resumeData.detectedRole || "",
        roleConfidence: Number(resumeData.roleConfidence) || 0,
        secondaryRole: resumeData.secondaryRole || "",
        roleReason: resumeData.roleReason || "",
        experienceLevel: resumeData.experienceLevel || "",
        roleDetectionFailed: Boolean(resumeData.roleDetectionFailed),

        requiredSkills: Array.isArray(resumeData.requiredSkills)
          ? resumeData.requiredSkills
          : [],

        roleKeywords: Array.isArray(resumeData.roleKeywords)
          ? resumeData.roleKeywords
          : [],
      };

      console.log(
        "NORMALIZED ATS DETAILS:",
        normalizedResumeData.atsDetails
      );

      setAnalysis(normalizedResumeData);

      // =================================================
      // STEP 2: GENERATE AI SUGGESTIONS
      // =================================================

      try {
        const aiResponse = await axios.post(
          "http://localhost:5000/api/ai/suggestions",
          {
            resumeText: normalizedResumeData.text,
            skillsFound: normalizedResumeData.skillsFound,
            missingSkills: normalizedResumeData.missingSkills,
            detectedRole: normalizedResumeData.detectedRole,
            secondaryRole: normalizedResumeData.secondaryRole,
            experienceLevel: normalizedResumeData.experienceLevel,
            requiredSkills: normalizedResumeData.requiredSkills,
            roleKeywords: normalizedResumeData.roleKeywords,
            roleDetectionFailed: normalizedResumeData.roleDetectionFailed,
          }
        );

        setSuggestions(aiResponse.data.suggestions);
      } catch (aiError) {
        console.error(
          "AI Suggestions Error:",
          aiError.response?.data || aiError.message
        );

        setError(
          "Resume analyzed successfully, but AI suggestions could not be generated."
        );
      }
    } catch (resumeError) {
      console.error(
        "Resume Analysis Error:",
        resumeError.response?.data || resumeError.message
      );

      setError(
        resumeError.response?.data?.message ||
          "Failed to analyze resume. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // ANALYZE JOB DESCRIPTION
  // =====================================================

  const analyzeJobMatch = async () => {
    if (!analysis?.text) {
      setError("Please analyze your resume first.");
      return;
    }

    if (!jobDescription.trim()) {
      setError("Please paste a job description first.");
      return;
    }

    setJobLoading(true);
    setError("");
    setJobMatch(null);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/resume/job-match",
        {
          resumeText: analysis.text,
          jobDescription: jobDescription,
        }
      );

      setJobMatch(response.data);
    } catch (error) {
      console.error(
        "Job Match Error:",
        error.response?.data || error.message
      );

      setError(
        error.response?.data?.message ||
          "Failed to analyze job description."
      );
    } finally {
      setJobLoading(false);
    }
  };

  // =====================================================
  // RESET EVERYTHING
  // =====================================================

  const resetAnalysis = () => {
    setFile(null);
    setAnalysis(null);
    setSuggestions(null);
    setJobDescription("");
    setJobMatch(null);
    setJobLoading(false);
    setError("");
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="app">

      {/* ================= HEADER ================= */}

      <header className="header">

        <div className="logo-section">

          <div className="logo">
            🤖
          </div>

          <div>
            <h1>
              AI Resume Analyzer
            </h1>

            <p>
              Career Mentor
            </p>
          </div>

        </div>

        <div className="ai-badge">
          AI Powered
        </div>

      </header>


      {/* ================= MAIN ================= */}

      <main className="main-container">


        {/* ================= HERO ================= */}

        <section className="hero-section">

          <h2>
            Analyze Your Resume
          </h2>

          <p>
            Upload your resume and get AI-powered career insights,
            ATS analysis, skill recommendations, and improvement
            suggestions.
          </p>

        </section>


        {/* ================= UPLOAD CARD ================= */}

        <section className="upload-card">

          <div className="upload-box">

            <div className="file-icon">
              📄
            </div>

            <label className="file-label">

              <span className="choose-text">
                Choose Resume PDF
              </span>

              <span className="file-hint">
                PDF files only
              </span>

              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
              />

            </label>

            {file && (
              <div className="selected-file">

                ✓ Selected Resume:

                <strong>
                  {file.name}
                </strong>

              </div>
            )}

            {!file && (
              <p className="file-hint-bottom">
                Select your resume to begin analysis
              </p>
            )}

          </div>


          <button
            className="analyze-button"
            onClick={analyzeResume}
            disabled={loading}
          >

            {loading ? (
              <>
                <span className="spinner"></span>
                Analyzing Resume...
              </>
            ) : (
              "Analyze Resume"
            )}

          </button>

        </section>


        {/* ================= ERROR ================= */}

        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}


        {/* ================= ANALYSIS RESULTS ================= */}

        {analysis && (

          <section className="results-section">


            <div className="success-message">
              ✓ Resume analyzed successfully!
            </div>


            <h2 className="results-title">
              Resume Analysis Results
            </h2>


            {/* ================= DETECTED ROLE ================= */}

            <div className="role-card">

              <p className="card-label">
                🎯 DETECTED ROLE / DOMAIN
              </p>

              <h3 className="role-title">
                {analysis.detectedRole || "Role could not be detected"}
              </h3>

              {!analysis.roleDetectionFailed && analysis.detectedRole && (

                <div className="role-meta">

                  <span className="role-pill role-pill-confidence">
                    Role Confidence:{" "}
                    <strong>{analysis.roleConfidence}%</strong>
                  </span>

                  {analysis.secondaryRole && (
                    <span className="role-pill">
                      Secondary Role:{" "}
                      <strong>{analysis.secondaryRole}</strong>
                    </span>
                  )}

                  {analysis.experienceLevel && (
                    <span className="role-pill">
                      Level:{" "}
                      <strong>{analysis.experienceLevel}</strong>
                    </span>
                  )}

                </div>

              )}

              {analysis.roleReason && !analysis.roleDetectionFailed && (
                <p className="role-reason">
                  {analysis.roleReason}
                </p>
              )}

              {analysis.roleDetectionFailed && (
                <p className="role-reason">
                  Automatic role detection is unavailable right now, so
                  a general analysis is shown. Please check the OpenAI
                  API key in server/.env and try again.
                </p>
              )}

            </div>


            {/* ================= TOP RESULTS ================= */}

            <div className="top-results">


              {/* ATS SCORE */}

              <div className="result-card ats-card">

                <p className="card-label">
                  ATS SCORE
                </p>


                <div className="score">
                  {analysis.atsScore}/100
                </div>


                <div className="score-bar">

                  <div
                    className="score-fill"
                    style={{
                      width: `${analysis.atsScore}%`,
                    }}
                  ></div>

                </div>


                <h3>

                  {analysis.atsScore >= 80
                    ? "Excellent Match"
                    : analysis.atsScore >= 60
                    ? "Good Match"
                    : "Needs Improvement"}

                </h3>


                <p className="small-text">
                  Resume Compatibility Score
                </p>


                {/* ================= ATS BREAKDOWN ================= */}

                <div className="ats-breakdown">

                  <h4>
                    ATS Score Breakdown
                  </h4>


                  <div className="ats-detail">

                    <span>
                      Skills
                    </span>

                    <strong>
                      {analysis.atsDetails?.skillsScore ?? 0}/40
                    </strong>

                  </div>


                  <div className="ats-detail">

                    <span>
                      Resume Sections
                    </span>

                    <strong>
                      {analysis.atsDetails?.sectionsScore ?? 0}/20
                    </strong>

                  </div>


                  <div className="ats-detail">

                    <span>
                      Keywords
                    </span>

                    <strong>
                      {analysis.atsDetails?.keywordScore ?? 0}/20
                    </strong>

                  </div>


                  <div className="ats-detail">

                    <span>
                      Contact Information
                    </span>

                    <strong>
                      {analysis.atsDetails?.contactScore ?? 0}/10
                    </strong>

                  </div>


                  <div className="ats-detail">

                    <span>
                      Resume Content
                    </span>

                    <strong>
                      {analysis.atsDetails?.contentScore ?? 0}/10
                    </strong>

                  </div>


                  <div className="ats-detail">

                    <span>
                      Word Count
                    </span>

                    <strong>
                      {analysis.atsDetails?.wordCount ?? 0}
                    </strong>

                  </div>

                </div>

              </div>


              {/* RESUME SUMMARY */}

              <div className="result-card summary-card">

                <p className="card-label">
                  RESUME SUMMARY
                </p>

                <p className="summary-text">
                  {analysis.resumeSummary}
                </p>

              </div>

            </div>


            {/* ================= SKILLS ================= */}

            <div className="skills-row">


              {/* SKILLS FOUND */}

              <div className="result-card">

                <h3>
                  🛠️ Skills Found
                </h3>


                <div className="skills-container">

                  {analysis.skillsFound &&
                  analysis.skillsFound.length > 0 ? (

                    analysis.skillsFound.map(
                      (skill, index) => (

                        <span
                          className="skill-tag"
                          key={index}
                        >
                          {skill}
                        </span>

                      )
                    )

                  ) : (

                    <p>
                      No skills detected.
                    </p>

                  )}

                </div>

              </div>


              {/* MISSING SKILLS */}

              <div className="result-card">

                <h3>
                  ⚠️ Missing Skills
                </h3>


                <div className="skills-container">

                  {analysis.missingSkills &&
                  analysis.missingSkills.length > 0 ? (

                    analysis.missingSkills.map(
                      (skill, index) => (

                        <span
                          className="missing-skill-tag"
                          key={index}
                        >
                          {skill}
                        </span>

                      )
                    )

                  ) : (

                    <p>
                      🎉 No major missing skills!
                    </p>

                  )}

                </div>

              </div>

            </div>


            {/* ================= JOB DESCRIPTION MATCHING ================= */}

            <section className="job-match-section">

              <div className="job-match-heading">

                <div className="job-match-icon">
                  🎯
                </div>

                <div>

                  <h2>
                    Job Description Matching
                  </h2>

                  <p>
                    Compare your resume with a target job description.
                  </p>

                </div>

              </div>


              <div className="job-input-card">

                <label>
                  Paste Job Description
                </label>


                <textarea
                  value={jobDescription}
                  onChange={(event) =>
                    setJobDescription(event.target.value)
                  }
                  placeholder="Paste the company's job description here..."
                  rows="10"
                ></textarea>


                <button
                  className="job-match-button"
                  onClick={analyzeJobMatch}
                  disabled={jobLoading}
                >

                  {jobLoading ? (
                    <>
                      <span className="spinner"></span>
                      Analyzing Job Match...
                    </>
                  ) : (
                    "Analyze Job Match"
                  )}

                </button>

              </div>


              {jobMatch && (

                <div className="job-match-results">


                  {/* JOB MATCH SCORE */}

                  <div className="job-score-card">

                    <p className="card-label">
                      JOB MATCH SCORE
                    </p>


                    <div className="job-score">
                      {jobMatch.jobMatchScore}/100
                    </div>


                    <div className="score-bar">

                      <div
                        className="score-fill"
                        style={{
                          width: `${jobMatch.jobMatchScore}%`,
                        }}
                      ></div>

                    </div>


                    <h3>

                      {jobMatch.jobMatchScore >= 80
                        ? "Excellent Job Match"
                        : jobMatch.jobMatchScore >= 60
                        ? "Good Job Match"
                        : "Needs Improvement"}

                    </h3>

                  </div>


                  {/* JOB SKILLS */}

                  <div className="job-result-card">

                    <h3>
                      💼 Skills Required by Job
                    </h3>


                    <div className="skills-container">

                      {jobMatch.jobSkills &&
                      jobMatch.jobSkills.length > 0 ? (

                        jobMatch.jobSkills.map(
                          (skill, index) => (

                            <span
                              className="skill-tag"
                              key={index}
                            >
                              {skill}
                            </span>

                          )
                        )

                      ) : (

                        <p>
                          No supported skills detected in this job description.
                        </p>

                      )}

                    </div>

                  </div>


                  {/* MATCHING SKILLS */}

                  <div className="job-result-card">

                    <h3>
                      ✅ Matching Skills
                    </h3>


                    <div className="skills-container">

                      {jobMatch.matchingSkills &&
                      jobMatch.matchingSkills.length > 0 ? (

                        jobMatch.matchingSkills.map(
                          (skill, index) => (

                            <span
                              className="skill-tag"
                              key={index}
                            >
                              {skill}
                            </span>

                          )
                        )

                      ) : (

                        <p>
                          No matching skills found.
                        </p>

                      )}

                    </div>

                  </div>


                  {/* MISSING JOB SKILLS */}

                  <div className="job-result-card">

                    <h3>
                      ⚠️ Skills Missing for This Job
                    </h3>


                    <div className="skills-container">

                      {jobMatch.missingJobSkills &&
                      jobMatch.missingJobSkills.length > 0 ? (

                        jobMatch.missingJobSkills.map(
                          (skill, index) => (

                            <span
                              className="missing-skill-tag"
                              key={index}
                            >
                              {skill}
                            </span>

                          )
                        )

                      ) : (

                        <p>
                          🎉 Your resume matches all detected skills!
                        </p>

                      )}

                    </div>

                  </div>

                </div>

              )}

            </section>


            {/* ================= AI SUGGESTIONS ================= */}

            {suggestions && (

              <section className="ai-section">

                <div className="ai-heading">

                  <div className="ai-icon">
                    🤖
                  </div>

                  <div>

                    <h2>
                      AI Career Suggestions
                    </h2>

                    <p>
                      Personalized recommendations based on your resume
                    </p>

                  </div>

                </div>


                {/* RESUME IMPROVEMENTS */}

                <div className="suggestion-card">

                  <h3>
                    📝 Resume Improvements
                  </h3>

                  <ul>

                    {suggestions.resumeImprovements?.map(
                      (item, index) => (

                        <li key={index}>
                          {item}
                        </li>

                      )
                    )}

                  </ul>

                </div>


                {/* TECHNICAL SKILLS */}

                <div className="suggestion-card">

                  <h3>
                    💻 Technical Skills to Learn
                  </h3>

                  <ul>

                    {suggestions.technicalSkills?.map(
                      (item, index) => (

                        <li key={index}>
                          {item}
                        </li>

                      )
                    )}

                  </ul>

                </div>


                {/* PROJECT SUGGESTIONS */}

                <div className="suggestion-card">

                  <h3>
                    🚀 Project Suggestions
                  </h3>

                  <ul>

                    {suggestions.projectSuggestions?.map(
                      (item, index) => (

                        <li key={index}>
                          {item}
                        </li>

                      )
                    )}

                  </ul>

                </div>


                {/* CAREER SUGGESTIONS */}

                {suggestions.careerSuggestions?.length > 0 && (

                  <div className="suggestion-card">

                    <h3>
                      🧭 Career Path Advice
                    </h3>

                    <ul>

                      {suggestions.careerSuggestions.map(
                        (item, index) => (

                          <li key={index}>
                            {item}
                          </li>

                        )
                      )}

                    </ul>

                  </div>

                )}


                {/* SUMMARY IMPROVEMENT */}

                <div className="suggestion-card">

                  <h3>
                    ✨ Summary Improvement
                  </h3>

                  <p>
                    {suggestions.summaryImprovement}
                  </p>

                </div>


                {/* ATS OPTIMIZATION */}

                <div className="suggestion-card">

                  <h3>
                    🎯 ATS Optimization
                  </h3>

                  <ul>

                    {suggestions.atsOptimization?.map(
                      (item, index) => (

                        <li key={index}>
                          {item}
                        </li>

                      )
                    )}

                  </ul>

                </div>

              </section>

            )}


            {/* ================= EXTRACTED TEXT ================= */}

            <details className="extracted-text">

              <summary>
                ▶ View Extracted Resume Text
              </summary>

              <pre>
                {analysis.text}
              </pre>

            </details>


            {/* ================= RESET BUTTON ================= */}

            <button
              className="reset-button"
              onClick={resetAnalysis}
            >
              🔄 Analyze Another Resume
            </button>


          </section>

        )}

      </main>


      {/* ================= FOOTER ================= */}

      <footer>

        <h3>
          AI Resume Analyzer & Career Mentor
        </h3>

        <p>
          Built with React + Node.js + MongoDB + AI
        </p>

      </footer>

    </div>
  );
}

export default App;