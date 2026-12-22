const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Election = require("../models/Election"); // Import the Election model
const { authMiddleware, roleMiddleware } = require("../middleware/auth");

router.use(authMiddleware);

// Listing never needs the voter list, so it is left out of the query.
const PUBLIC_FIELDS = "title candidates startDate endDate isActive";

// GET all elections
router.get("/", async (req, res) => {
  try {
    const filter = req.query.active === "true" ? { isActive: true, endDate: { $gte: new Date() } } : {};
    const elections = await Election.find(filter).select(PUBLIC_FIELDS).sort({ endDate: 1 }).lean();
    res.json(elections);
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// GET a single election by ID, plus whether the current user has voted
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Election not found" });
    const election = await Election.findById(req.params.id).select(PUBLIC_FIELDS).lean();
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }
    const hasVoted = Boolean(await Election.exists({ _id: req.params.id, "voters.user": req.user.id }));
    res.json({ ...election, hasVoted });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

// POST: Create a new election
router.post("/", roleMiddleware(["SuperAdmin", "Admin"]), async (req, res) => {
  try {
    const { title, candidates, startDate, endDate } = req.body;
    if (!(new Date(startDate) < new Date(endDate))) {
      return res.status(400).json({ message: "Start date must be before end date" });
    }
    if (!Array.isArray(candidates) || candidates.length < 2) {
      return res.status(400).json({ message: "An election needs at least two candidates" });
    }
    const newElection = await Election.create({
      title,
      startDate,
      endDate,
      candidates: candidates.map(({ name, bio, photo }) => ({ name, bio, photo })), // votes always start at 0
      createdBy: req.user.id,
    });
    res.status(201).json({ message: "Election created successfully", election: newElection });
  } catch (error) {
    res.status(400).json({ message: "Failed to create election" });
  }
});

// PATCH: Close an election early
router.patch("/:id/close", roleMiddleware(["SuperAdmin", "Admin"]), async (req, res) => {
  const election = await Election.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true }).select(PUBLIC_FIELDS).lean();
  if (!election) return res.status(404).json({ message: "Election not found" });
  res.json({ message: "Election closed", election });
});

// POST: Vote for a candidate (students only, once per election)
router.post("/:id/vote", roleMiddleware(["Student"]), async (req, res) => {
  try {
    const { candidateId, candidateName } = req.body;
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Election not found" });
    const now = new Date();
    const candidateMatch = candidateId ? { "c._id": new mongoose.Types.ObjectId(String(candidateId)) } : { "c.name": candidateName };

    // One atomic update: only matches if the election is open, has that candidate, and this
    // user is not already in voters. Two simultaneous requests can't both succeed.
    const updated = await Election.findOneAndUpdate(
      {
        _id: req.params.id,
        isActive: true,
        startDate: { $lte: now },
        endDate: { $gte: now },
        "voters.user": { $ne: req.user.id },
        candidates: { $elemMatch: candidateId ? { _id: candidateMatch["c._id"] } : { name: candidateName } },
      },
      { $inc: { "candidates.$[c].votes": 1 }, $push: { voters: { user: req.user.id } } },
      { arrayFilters: [candidateMatch], new: true, projection: PUBLIC_FIELDS }
    ).lean();

    if (updated) return res.json({ message: "Vote counted!", election: updated });

    // Work out why it didn't match, for a useful error.
    const election = await Election.findById(req.params.id).select("isActive startDate endDate candidates._id candidates.name").lean();
    if (!election) return res.status(404).json({ message: "Election not found" });
    if (!election.isActive || election.startDate > now || election.endDate < now) {
      return res.status(400).json({ message: "This election is not open for voting" });
    }
    const exists = election.candidates.some((c) => (candidateId ? String(c._id) === String(candidateId) : c.name === candidateName));
    if (!exists) return res.status(404).json({ message: "Candidate not found" });
    return res.status(400).json({ message: "You have already voted" });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
});

module.exports = router;
