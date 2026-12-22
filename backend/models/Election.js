const mongoose = require("mongoose");

// Candidate Schema (Nested inside Election)
const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  bio: { type: String },
  photo: { type: String }, // URL of candidate's photo
  votes: { type: Number, default: 0 }
});

// Voter Schema (Nested inside Election). Not unique at schema level: a unique index on a
// nested array applies across all elections, so a student could only ever vote once.
// One vote per election is enforced atomically in the vote route instead.
const voterSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  votedAt: { type: Date, default: Date.now }
}, { _id: false });

// Main Election Schema
const electionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  candidates: [candidateSchema], // Array of candidates
  voters: [voterSchema], // Who has voted (not how)
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isActive: { type: Boolean, default: true }, // Election status
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

electionSchema.index({ isActive: 1, endDate: 1 }); // list of open elections

module.exports = mongoose.model("Election", electionSchema);
