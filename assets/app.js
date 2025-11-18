// ===== YOUR GOOGLE SHEETS WEB APP ENDPOINT =====
const FEEDING_API = "https://script.google.com/macros/s/AKfycbyd8CfRMysjO2er-hfKPTf86xc9nXJuFEwrV2sjWaI-pTeRQKMrshEheBTRYo9onDMD/exec";

// ===== GENERATE UNIQUE DEVICE ID (PERSISTENT) =====
let deviceId = localStorage.getItem("spta_device_id");
if (!deviceId) {
  deviceId = "DEV-" + Math.random().toString(36).substring(2, 10);
  localStorage.setItem("spta_device_id", deviceId);
}

// ===== AUTO CLOCK =====
function updateClock() {
  const now = new Date();
  document.getElementById("datetime").textContent =
    now.toLocaleString("en-US");
}
setInterval(updateClock, 1000);
updateClock();

// ===== POST FUNCTION TO GOOGLE SHEETS =====
async function sendToSheet(payload) {
  try {
    await fetch(FEEDING_API, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error("Sync failed:", err);
  }
}

// ===== SYNC WHENEVER “ACTUAL” CHANGES =====
document.querySelectorAll(".actual").forEach(input => {
  input.addEventListener("input", function() {
    const row = this.closest("tr");
    const section = row.dataset.section;
    const target = parseInt(row.dataset.target);
    const actual = parseInt(this.value) || 0;
    const diff = target - actual;

    row.querySelector(".diff").textContent = diff;

    // Save offline
    localStorage.setItem(section, JSON.stringify({
      actual, diff, signed: false
    }));

    // Sync to sheet
    sendToSheet({
      section,
      target,
      actual,
      difference: diff,
      signed: false,
      monitor: document.getElementById("monitor").value || "",
      deviceId
    });
  });
});

// ===== SIGNATURE HANDLER =====
document.querySelectorAll(".signature").forEach(btn => {
  btn.addEventListener("click", function() {
    const row = this.closest("tr");

    const section = row.dataset.section;
    const target = parseInt(row.dataset.target);
    const actual = parseInt(row.querySelector(".actual").value) || 0;
    const diff = target - actual;

    this.classList.add("signed");
    this.textContent = "✔ Signed";

    // Save offline
    localStorage.setItem(section, JSON.stringify({
      actual, diff, signed: true
    }));

    // Sync
    sendToSheet({
      section,
      target,
      actual,
      difference: diff,
      signed: true,
      monitor: document.getElementById("monitor").value || "",
      deviceId
    });
  });
});

// ===== RESTORE OFFLINE SAVED VALUES =====
document.querySelectorAll("tr[data-section]").forEach(row => {
  const section = row.dataset.section;
  const saved = JSON.parse(localStorage.getItem(section) || "{}");

  if (saved.actual !== undefined) {
    row.querySelector(".actual").value = saved.actual;
    row.querySelector(".diff").textContent = saved.diff;
  }

  if (saved.signed) {
    const sig = row.querySelector(".signature");
    sig.classList.add("signed");
    sig.textContent = "✔ Signed";
  }
});
