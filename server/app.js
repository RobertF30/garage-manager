const express = require("express");
const cors = require("cors");
const path = require("path");
const os = require("os");
const fs = require("fs");
const https = require("https");
const { graphqlHTTP } = require("express-graphql");
const { schema, root } = require("./graphql/schema");
const { WebSocketServer } = require("ws");
const Message = require("./models/Message");
require("dotenv").config();

const app = express();

// ======================
// GET LOCAL IP
// ======================
function getLocalIP() {
    const nets = os.networkInterfaces();

    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (
                net.family === "IPv4" &&
                !net.internal &&
                !name.toLowerCase().includes("vethernet") &&
                !name.toLowerCase().includes("virtual") &&
                !name.toLowerCase().includes("docker") &&
                !name.toLowerCase().includes("hyper")
            ) {
                return net.address;
            }
        }
    }
    return "localhost";
}

const LOCAL_IP = getLocalIP();

// ======================
// CORS
// ======================
app.use(cors({
    origin: "*",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization", "user"]
}));

// ======================
// STATIC FRONTEND
// ======================
app.use(express.static(path.join(__dirname, "../client")));

// ======================================================
// GRAPHQL (JWT READY CONTEXT PASSED FROM SCHEMA LAYER)
// ======================================================
app.use("/graphql", graphqlHTTP((req) => {
    let user = null;

    try {
        const auth = req.headers.authorization || "";

        if (auth.startsWith("Bearer ")) {
            const token = auth.replace("Bearer ", "");

            const jwt = require("jsonwebtoken");
            user = jwt.verify(token, process.env.JWT_SECRET);
        }
    } catch (err) {
        console.log("Invalid or missing token");
    }

    return {
        schema,
        rootValue: root,
        graphiql: true,
        context: {
            broadcast,
            user,

            userId: user?.id ?? null,
            role: user?.role?.toLowerCase?.() ?? "unknown"
        }
    };
}));

// ======================
// WEBSOCKET: VEHICLES
// ======================
const vehicleWSS = new WebSocketServer({
    noServer: true,
    path: "/ws"
});

const vehicleClients = new Set();

vehicleWSS.on("connection", (ws) => {
    vehicleClients.add(ws);

    ws.on("close", () => {
        vehicleClients.delete(ws);
    });
});

function broadcast(data) {
    const msg = JSON.stringify(data);

    vehicleClients.forEach(client => {
        if (client.readyState === 1) {
            client.send(msg);
        }
    });
}

root.broadcast = broadcast;

// ======================
// WEBSOCKET: CHAT (MongoDB / NoSQL)
// ======================
const chatWSS = new WebSocketServer({
    noServer: true,
    path: "/chat"
});

const chatClients = new Set();

chatWSS.on("connection", (ws) => {
    chatClients.add(ws);

    ws.on("message", async (raw) => {
        try {
            const data = JSON.parse(raw.toString());

            const saved = await Message.create({
                sender: data.sender,
                text: data.text,
                time: new Date()
            });

            chatClients.forEach(client => {
                if (client.readyState === 1) {
                    client.send(JSON.stringify(saved));
                }
            });

        } catch (err) {
            console.error("Chat error:", err);
        }
    });

    ws.on("close", () => {
        chatClients.delete(ws);
    });
});

// ======================
// HTTPS CERTIFICATE
// ======================
let server;

if (process.env.NODE_ENV === "test") {
    const http = require("http");
    server = http.createServer(app);
} else {
    const sslOptions = {
        key: fs.readFileSync("./key.pem"),
        cert: fs.readFileSync("./cert.pem")
    };

    server = https.createServer(sslOptions, app);

}

if (require.main === module) {
    server.listen(3000, "0.0.0.0", () => {
        console.log("🚀 HTTPS Server running on:");
        console.log(`  https://localhost:3000`);
        console.log(`  https://${LOCAL_IP}:3000`);
    });
}

// ======================
// WS UPGRADE HANDLER
// ======================
server.on("upgrade", (req, socket, head) => {

    if (req.url === "/ws") {
        vehicleWSS.handleUpgrade(req, socket, head, (ws) => {
            vehicleWSS.emit("connection", ws, req);
        });
    }

    else if (req.url === "/chat") {
        chatWSS.handleUpgrade(req, socket, head, (ws) => {
            chatWSS.emit("connection", ws, req);
        });
    }

    else {
        socket.destroy();
    }
});

// ======================
// ROUTES
// ======================
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../client/dashboard.html"));
});

// ======================
// CHAT HISTORY API
// ======================
app.get("/chat/history", async (req, res) => {
    try {
        const messages = await Message.find()
            .sort({ time: 1 })
            .limit(100);

        res.json(messages);
    } catch (err) {
        console.error(err);
        res.status(500).send("Error loading messages");
    }
});

module.exports = app;