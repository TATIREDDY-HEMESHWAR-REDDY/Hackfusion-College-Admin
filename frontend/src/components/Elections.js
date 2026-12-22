import React, { useEffect, useState } from "react";
import api from "../api";

function Elections({ user }) {
  const [elections, setElections] = useState([]);
  const [selectedElection, setSelectedElection] = useState(null);
  const [voted, setVoted] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api
      .get("/elections")
      .then((response) => {
        setElections(response.data);
      })
      .catch((error) => {
        console.error("Error fetching elections:", error);
      });
  }, [voted]); // Refresh after voting

  // The voter is taken from the login token on the server, not sent from here.
  const handleVote = (electionId, candidateId) => {
    api
      .post(`/elections/${electionId}/vote`, { candidateId })
      .then((response) => {
        setMessage(response.data.message);
        setSelectedElection(response.data.election);
        setVoted(!voted); // Toggle state to trigger re-fetch
      })
      .catch((error) => {
        setMessage(error.response?.data?.message || "Error voting");
      });
  };

  return (
    <div>
      <h1>Student Elections</h1>
      
      {!selectedElection && <p>Click on an election to view details.</p>}
  
      {elections.length > 0 ? (
        <ul>
          {elections.map((election) => (
            <li 
              key={election._id} 
              onClick={() => { setSelectedElection(election); setMessage(""); }}
              style={{ cursor: "pointer", color: "blue", textDecoration: "underline" }} // 👈 Makes title clickable
            >
              {election.title}
            </li>
          ))}
        </ul>
      ) : (
        <p>No elections found.</p>
      )}
  
      {selectedElection && (
        <div>
          <h2>{selectedElection.title}</h2>
          <h3>Candidates:</h3>
          <ul>
            {selectedElection.candidates.map((candidate) => (
              <li key={candidate._id}>
                {candidate.name} - {candidate.bio} ({candidate.votes} votes)
                {user?.role === "Student" && (
                  <button onClick={() => handleVote(selectedElection._id, candidate._id)}>
                    Vote
                  </button>
                )}
              </li>
            ))}
          </ul>
          {message && <p>{message}</p>}
        </div>
      )}
    </div>
  );  
}

export default Elections;
