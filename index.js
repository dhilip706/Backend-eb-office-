require("dotenv").config(); // ✅ ADDED

const express = require("express");
const cors = require("cors");
const mqttData = require("./mqtt"); // LIVE MQTT STATE

const app = express();
app.use(cors());

/* =========================
   SAFE API ENDPOINT
========================= */
app.get("/api/meter", (req, res) => {
  res.json({
    /* =====================
       ELECTRICAL DATA
    ===================== */
    V: mqttData.V ?? 0,
    I: mqttData.I ?? 0,
    P: mqttData.P ?? 0,
    AVG_I: mqttData.AVG_I ?? 0,
    E: mqttData.E ?? 0,

    /* =====================
       NETWORK & SECURITY
    ===================== */
    WIFI: mqttData.WIFI ?? "OFFLINE",
    TAMPER: mqttData.TAMPER ?? "NO",
    STREAM: mqttData.STREAM ?? "UNSTABLE",

    /* =====================
       HEALTH / HEARTBEAT
    ===================== */
    lastSeen: mqttData.lastSeen ?? 0,
    mqttConnected: mqttData.mqttConnected ?? false,

    /* =====================
       TAMPER EVENT COUNTER
    ===================== */
    tamperSeq: mqttData.tamperSeq ?? 0,
  });
});

/* =========================
   START SERVER
========================= */
const PORT = process.env.PORT || 4000; // ✅ CHANGED ONLY
app.listen(PORT, () => {
  console.log(`🚀 Backend running at http://localhost:${PORT}`);
});
