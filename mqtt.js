require("dotenv").config(); // ✅ ADDED

const mqtt = require("mqtt");
const sendSMS = require("./sms");

/* =========================
   MQTT CONFIG (EMQX CLOUD)
========================= */
const MQTT_URL = process.env.MQTT_URL; // ✅ ENV

const OPTIONS = {
  clientId: "backend-server-" + Math.random().toString(16).slice(2),
  username: process.env.MQTT_USERNAME, // ✅ ENV
  password: process.env.MQTT_PASSWORD, // ✅ ENV
  reconnectPeriod: 2000,
  keepalive: 30,
  clean: true,
};

/* =========================
   TIME HELPER (INDIA)
========================= */
function nowIST() {
  return new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour12: true,
  });
}

/* =========================
   SHARED METER STATE
========================= */
const meterData = {
  V: 0,
  I: 0,
  P: 0,
  AVG_I: 0,
  E: 0,

  WIFI: "OFFLINE",
  TAMPER: "NO",
  STREAM: "UNSTABLE",

  lastSeen: 0,
  mqttConnected: false,
  tamperSeq: 0, // ✅ PRESERVED
};

/* =========================
   PREVIOUS STATE
========================= */
let prevTamper = "NO";
let prevWifi = "OFFLINE";
let prevStream = "UNSTABLE";

/* =========================
   COOLDOWN (5 SECONDS)
========================= */
const ALERT_INTERVAL = 5000;

let lastTamperSMS = 0;
let lastWifiSMS = 0;
let lastCloudSMS = 0;

/* =========================
   MQTT CLIENT
========================= */
const client = mqtt.connect(MQTT_URL, OPTIONS);

/* =========================
   CONNECT
========================= */
client.on("connect", () => {
  console.log("✅ MQTT CONNECTED (BACKEND → EMQX)");

  meterData.mqttConnected = true;
  meterData.WIFI = "ONLINE";
  meterData.STREAM = "STABLE";

  prevWifi = "ONLINE";
  prevStream = "STABLE";

  client.subscribe(process.env.MQTT_TOPIC); // ✅ ENV
});

/* =========================
   MESSAGE HANDLER
========================= */
client.on("message", (topic, payload) => {
  const value = payload.toString();
  const key = topic.split("/")[1];
  const now = Date.now();

  meterData.lastSeen = now;

  if (key in meterData) {
    meterData[key] = isNaN(Number(value)) ? value : Number(value);
  }

  /* ========= TAMPER ALERT ========= */
  if (key === "TAMPER") {
    if (
      value === "YES" &&
      (prevTamper === "NO" || now - lastTamperSMS >= ALERT_INTERVAL)
    ) {
      meterData.tamperSeq++; // ✅ PRESERVED

      sendSMS(
        `🚨 TAMPER ALERT 🚨
Device: ESP32-001
Time: ${nowIST()}
Owner: Ganesh Ravikumar
Phone: +91 7604802220`,
        "BRO"
      );

      lastTamperSMS = now;
    }

    prevTamper = value;
  }

  /* ========= WIFI DISCONNECT ========= */
  if (key === "WIFI") {
    if (
      value === "OFFLINE" &&
      (prevWifi === "ONLINE" || now - lastWifiSMS >= ALERT_INTERVAL)
    ) {
      sendSMS(
        `📶 WIFI DISCONNECTED
Device: ESP32-001
Time: ${nowIST()}`,
        "BRO"
      );

      lastWifiSMS = now;
    }

    prevWifi = value;
  }
});

/* =========================
   MQTT ERROR (CLOUD DOWN)
========================= */
client.on("error", () => {
  const now = Date.now();

  if (now - lastCloudSMS >= ALERT_INTERVAL) {
    sendSMS(
      `☁️ CLOUD DISCONNECTED
ESP32-001
Time: ${nowIST()}`,
      "BRO"
    );

    lastCloudSMS = now;
  }

  meterData.mqttConnected = false;
  meterData.WIFI = "OFFLINE";
  meterData.STREAM = "UNSTABLE";
});

/* =========================
   MQTT CLOSE
========================= */
client.on("close", () => {
  meterData.mqttConnected = false;
  meterData.WIFI = "OFFLINE";
  meterData.STREAM = "UNSTABLE";
});

/* =========================
   WATCHDOG (NO DATA)
========================= */
setInterval(() => {
  const now = Date.now();

  if (now - meterData.lastSeen > 5000) {
    if (now - lastCloudSMS >= ALERT_INTERVAL) {
      sendSMS(
        `☁️ CLOUD DATA STOPPED
ESP32-001
Time: ${nowIST()}`,
        "BRO"
      );

      lastCloudSMS = now;
    }

    meterData.STREAM = "UNSTABLE";
    meterData.WIFI = "OFFLINE";
    prevStream = "UNSTABLE";
  } else {
    meterData.STREAM = "STABLE";
    prevStream = "STABLE";
  }
}, 2000);

/* =========================
   EXPORT
========================= */
module.exports = meterData;
