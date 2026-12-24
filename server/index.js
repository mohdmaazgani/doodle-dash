import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { fileURLToPath } from "url";
import { MessageHandler } from "./handler.js";

const app = express();
const http = createServer(app);
// same origin in production; only the Vite dev server needs CORS
const io = new Server(http, { cors: { origin: "http://localhost:5173" } });
app.use(
  express.static(fileURLToPath(new URL("../client/dist", import.meta.url))),
);
io.on("connection", (socket) => new MessageHandler(io, socket));
http.keepAliveTimeout = 120000;
http.headersTimeout = 121000;
http.listen(process.env.PORT || 3001, "0.0.0.0", () =>
  console.log("server ready"),
);
