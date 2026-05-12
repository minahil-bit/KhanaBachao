require("dotenv").config();

const cors = require("cors");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { connectDB, usingMongo } = require("./config/db");
const { configureCloudinary } = require("./config/cloudinary");

const authRoutes = require("./routes/authRoutes");
const donationRoutes = require("./routes/donationRoutes");
const taskRoutes = require("./routes/taskRoutes");
const impactRoutes = require("./routes/impactRoutes");
const profileRoutes = require("./routes/profileRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const userRoutes = require("./routes/userRoutes");
const apiDocs = require("./docs/apiDocs");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "*",
    methods: ["GET", "POST", "PATCH", "DELETE"]
  }
});

app.set("io", io);
app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api", (req, res) => {
  res.json({
    name: "Khana Bachao API",
    status: "running",
    storage: usingMongo() ? "mongodb" : "memory-demo",
    endpoints: {
      auth: "/api/auth",
      donations: "/api/donations",
      tasks: "/api/tasks",
      impact: "/api/impact",
      profile: "/api/profile",
      notifications: "/api/notifications",
      users: "/api/users",
      docs: "/api/docs"
    }
  });
});

app.get("/api/docs", (req, res) => {
  res.json(apiDocs);
});

app.use("/api/auth", authRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/impact", impactRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found." });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({
    message: error.message || "Server error."
  });
});

io.on("connection", (socket) => {
  socket.on("task:join", (taskId) => {
    socket.join(`task:${taskId}`);
  });

  socket.on("task:location", ({ taskId, location }) => {
    socket.to(`task:${taskId}`).emit("task:location", { taskId, location });
  });
});

async function start() {
  await connectDB();
  configureCloudinary();

  const port = process.env.PORT || 5000;
  server.listen(port, () => {
    console.log(`API listening on http://localhost:${port}/api`);
  });
}

start();
