require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const electionsRoutes = require("./routes/elections");
const app = express();
app.use("/api/elections", electionsRoutes);
app.use(cors());
app.use(express.json());
// Create an election
app.post("/api/elections", async (req, res) => {
    try {
        const { title, candidates, startDate, endDate } = req.body;

        // Ensure valid dates
        if (new Date(startDate) >= new Date(endDate)) {
            return res.status(400).json({ message: "Start date must be before end date" });
        }

        const election = new Election({ title, candidates, startDate, endDate });
        await election.save();
        res.status(201).json({ message: "Election created successfully", election });
    } catch (error) {
        res.status(500).json({ message: "Server Error", error });
    }
});
// Get all elections
app.get("/api/elections", async (req, res) => {
    try {
        const elections = await Election.find();
        res.json(elections);
    } catch (error) {
        res.status(500).json({ message: "Server Error", error });
    }
});
// Vote for a candidate
app.post("/api/elections/:id/vote", async (req, res) => {
    try {
        const { studentId, email, candidateName } = req.body;
        const election = await Election.findById(req.params.id);

        if (!election) return res.status(404).json({ message: "Election not found" });

        // Check if the voter has already voted
        const existingVoter = election.voters.find(voter => voter.studentId === studentId);
        if (existingVoter) return res.status(400).json({ message: "You have already voted!" });

        // Find the candidate
        const candidate = election.candidates.find(c => c.name === candidateName);
        if (!candidate) return res.status(404).json({ message: "Candidate not found" });

        // Increment vote count
        candidate.votes += 1;

        // Add voter to the election record
        election.voters.push({ studentId, email, hasVoted: true });

        await election.save();
        res.json({ message: "Vote counted!", election });
    } catch (error) {
        res.status(500).json({ message: "Server Error", error });
    }
});
// Import Election Model
const Election = require("./models/Election");

// MongoDB Connection
mongoose
  .connect("mongodb://127.0.0.1:27017/college-admin", { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// Basic Route
app.get("/", (req, res) => {
    res.send("College Admin Platform API is running...");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
