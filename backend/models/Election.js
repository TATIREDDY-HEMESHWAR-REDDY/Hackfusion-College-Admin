const mongoose = require("mongoose");

// Candidate Schema (Nested inside Election)
const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  bio: { type: String },
  photo: { type: String }, // URL of candidate's photo
  votes: { type: Number, default: 0 }
});

// Voter Schema (Nested inside Election)
const voterSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  hasVoted: { type: Boolean, default: false }
});

// Main Election Schema
const electionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  candidates: [candidateSchema], // Array of candidates
  voters: [voterSchema], // Array of voters
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isActive: { type: Boolean, default: true } // Election status
});

module.exports = mongoose.model("Election", electionSchema);
