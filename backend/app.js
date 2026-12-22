const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json()); // must come before the routes, or req.body is undefined

app.get("/", (req, res) => res.send("College Admin Platform API is running..."));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/elections", require("./routes/elections"));

module.exports = app;
