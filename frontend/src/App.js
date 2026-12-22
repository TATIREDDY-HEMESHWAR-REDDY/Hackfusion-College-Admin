import React, { useState } from "react";
import api from "./api";
import Elections from "./components/Elections";

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    api
      .post("/auth/login", { email, password })
      .then((res) => {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        onLogin(res.data.user);
      })
      .catch((err) => setError(err.response?.data?.message || "Login failed"));
  };

  return (
    <form onSubmit={submit}>
      <h1>Login</h1>
      <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <button type="submit">Login</button>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </form>
  );
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      return localStorage.getItem("token") ? JSON.parse(localStorage.getItem("user")) : null;
    } catch {
      return null;
    }
  });

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  if (!user) return <Login onLogin={setUser} />;

  return (
    <div>
      <p>
        Signed in as {user.name} ({user.role}) <button onClick={logout}>Logout</button>
      </p>
      <Elections user={user} />
    </div>
  );
}

export default App;
