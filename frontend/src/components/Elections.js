import React, { useEffect, useState } from "react";
import axios from "axios";

function Elections() {
  const [elections, setElections] = useState([]);
  const [selectedElection, setSelectedElection] = useState(null);
  const [voted, setVoted] = useState(false);

  useEffect(() => {
    axios
      .get("http://localhost:5000/api/elections")
      .then((response) => {
        setElections(response.data);
      })
      .catch((error) => {
        console.error("Error fetching elections:", error);
      });
  }, [voted]); // Refresh after voting

  const handleVote = (electionId, candidateName) => {
    axios
      .post(`http://localhost:5000/api/elections/${electionId}/vote`, {
        studentId: "12345",
        email: "student@college.edu",
        candidateName,
      })
      .then((response) => {
        console.log(response.data.message);
        setVoted(!voted); // Toggle state to trigger re-fetch
      })
      .catch((error) => {
        console.error("Error voting:", error);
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
              onClick={() => setSelectedElection(election)}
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
                {candidate.name} - {candidate.bio} 
                <button onClick={() => handleVote(selectedElection._id, candidate.name)}>
                  Vote
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );  
}

export default Elections;
