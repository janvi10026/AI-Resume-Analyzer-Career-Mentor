const express = require("express");

const upload = require("../middleware/upload");

const {
    analyzeResume,
    analyzeJobMatch
} = require("../controllers/resumeController");   // ✅ FIXED: was "resumeController_backup"


const router = express.Router();


// =====================================================
// Resume Upload & Analysis
// =====================================================

router.post(
    "/upload",
    upload.single("resume"),
    analyzeResume
);


// =====================================================
// Job Description Matching
// =====================================================

router.post(
    "/job-match",
    analyzeJobMatch
);


module.exports = router;