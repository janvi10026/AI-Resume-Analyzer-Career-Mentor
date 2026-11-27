const mongoose = require("mongoose");

const analysisSchema = new mongoose.Schema(
  {
    resumeName: {
      type: String,
      required: true,
    },

    atsScore: {
      type: Number,
      required: true,
    },

    skillsFound: {
      type: [String],
      default: [],
    },

    missingSkills: {
      type: [String],
      default: [],
    },

    resumeSummary: {
      type: String,
      default: "",
    },

    jobMatchScore: {
      type: Number,
      default: null,
    },

    jobSkills: {
      type: [String],
      default: [],
    },

    matchingSkills: {
      type: [String],
      default: [],
    },

    missingJobSkills: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Analysis", analysisSchema);