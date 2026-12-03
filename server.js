import express from "express";
import http from "http";
import { WebSocketServer } from "ws";
import path from "path";
import { fileURLToPath } from "url";

// recreate __dirname because ES modules ("type": "module") do not provide it automatically
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// create the express app
const app = express();
const server = http.createServer(app);

// connect the WebSocket server to the same HTTP server
const wss = new WebSocketServer({ server });

app.use(express.static(path.join(__dirname, "public")));

// map each button action from the webpage to the single character in the Arduino code
const COMMAND_TO_SERIAL = {
  "1": "1",       // LED 1 ON
  "1_OFF": "a",   // LED 1 OFF
  "2": "2",       // LED 2 ON
  "2_OFF": "b",   // LED 2 OFF
  "3": "3",       // BOTH ON
  "0": "0"        // ALL OFF
};

// runs every time a browser or bridge.js connects over WebSocket
wss.on("connection", (socket) => {
  // runs whenever client sends a message to the server
  socket.on("message", (raw) => {
    // parse the incoming JSON text; ignore messages that are not valid JSON
    let payload;
    try {
      payload = JSON.parse(raw.toString());
    } catch {
      return;
    }

    // only accept known button actions defined in COMMAND_TO_SERIAL
    const action = payload.action;
    if (!Object.hasOwn(COMMAND_TO_SERIAL, action)) {
      return;
    }

    // message containing both the button action and the arduino serial 
    const outgoing = JSON.stringify({
      type: "button",
      action,
      serialChar: COMMAND_TO_SERIAL[action]
    });

    // Broadcast the message to all currently connected clients 
    wss.clients.forEach((client) => {
      if (client.readyState === 1) {
        client.send(outgoing);
      }
    });
  });
});

// port 3000 
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on ${PORT}`));