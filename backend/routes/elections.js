const express = require("express");
const router = express.Router();
const Election = require("../models/Election"); // Import the Election model

// GET all elections
router.get("/", async (req, res) => {
  try {
    const elections = await Election.find();
    res.json(elections);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
});

// GET a single election by ID
router.get("/:id", async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }
    res.json(election);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
});

// POST: Create a new election
router.post("/", async (req, res) => {
  try {
    const newElection = new Election(req.body);
    await newElection.save();
    res.status(201).json({ message: "Election created successfully", election: newElection });
  } catch (error) {
    res.status(400).json({ message: "Failed to create election", error });
  }
});

// POST: Vote for a candidate
router.post("/:id/vote", async (req, res) => {
  try {
    const { studentId, email, candidateName } = req.body;
    const election = await Election.findById(req.params.id);
    
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    // Check if voter has already voted
    const hasVoted = election.voters.some(voter => voter.email === email);
    if (hasVoted) {
      return res.status(400).json({ message: "You have already voted" });
    }

    // Find the candidate and increment the vote count
    const candidate = election.candidates.find(c => c.name === candidateName);
    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }
    
    candidate.votes += 1;
    
    // Add voter to the list
    election.voters.push({ studentId, email, hasVoted: true });

    await election.save();
    res.json({ message: "Vote counted!", election });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
});

module.exports = router;
