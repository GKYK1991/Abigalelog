
"use strict";

// ======================================================
// LITTLE DAYS - ABIGALE LOG V6
// Independent Sleep and Wake Up Events
// ======================================================

const STORAGE_KEY = "abigalelog_logs_v4";
const APP_VERSION = 6;

const $ = id => document.getElementById(id);

let storageReadFailed = false;
let logs = loadLogs();
let currentType = null;
let editingLogId = null;
let selectedPhoto = null;

const modalBackdrop = $("modalBackdrop");
const modalTitle = $("modalTitle");
const dynamicFields = $("dynamicFields");
const logForm = $("logForm");
const logDateTime = $("logDateTime");
const remarks = $("remarks");

const TYPES = [
  "milk",
  "pee",
  "poo",
  "sleep",
  "wake",
  "weight"
];

const ICONS = {
  milk: "🍼",
  pee: "💧",
  poo: "💩",
  sleep: "🌙",
  wake: "☀️",
  weight: "⚖️"
};


// ======================================================
// LOAD STORAGE
// ======================================================

function loadLogs() {

  try {

    const keys = [
      STORAGE_KEY,
      "abigalelog_logs_v3",
      "abigalelog_logs_v2",
      "abigalelog_logs_v1"
    ];

    for (const key of keys) {

      const data = localStorage.getItem(key);

      if (data === null) continue;

      const parsed = JSON.parse(data);

      if (!Array.isArray(parsed)) {
        throw new Error("Invalid stored records.");
      }

      if (key !== STORAGE_KEY) {

        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(parsed)
        );

      }

      return parsed;

    }

    return [];

  } catch (error) {

    storageReadFailed = true;

    console.error(error);

    alert(
      "Unable to read existing records. " +
      "Saving has been disabled to protect your data."
    );

    return [];

  }

}


// ======================================================
// SAFE SAVE
// ======================================================

function commitLogs(nextLogs) {

  if (storageReadFailed) {

    alert("Storage is unavailable. Existing data is protected.");

    return false;

  }

  const sorted = sortLogs(nextLogs);

  try {

    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored !== null) {

      const parsed = JSON.parse(stored);

      if (!Array.isArray(parsed)) {
        throw new Error("Invalid storage.");
      }

      if (
        JSON.stringify(sortLogs(parsed)) !==
        JSON.stringify(sortLogs(logs))
      ) {

        alert(
          "Records changed in another tab. " +
          "Refresh the app before saving."
        );

        return false;

      }

    } else if (logs.length > 0) {

      alert("Storage changed. Please refresh the app.");

      return false;

    }

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(sorted)
    );

  } catch (error) {

    console.error(error);

    alert(
      "Unable to save. Browser storage may be full. " +
      "Please export a backup."
    );

    return false;

  }

  logs = sorted;

  renderAll();

  return true;

}


// ======================================================
// BUTTON LISTENERS
// ======================================================

document.querySelectorAll(
  ".log-card[data-type]"
).forEach(button => {

  button.addEventListener("click", () => {

    openLogModal(button.dataset.type);

  });

});

$("closeModalButton")
  .addEventListener("click", closeModal);

$("cancelButton")
  .addEventListener("click", closeModal);

$("backupButton")
  .addEventListener("click", exportBackup);

$("exportButton")
  .addEventListener("click", exportBackup);

$("exportCsvButton")
  .addEventListener("click", exportCSV);

$("importInput")
  .addEventListener("change", importBackup);

$("clearAllButton")
  .addEventListener("click", () => {

    if (!logs.length) return;

    if (confirm(
      "Delete ALL baby records? This cannot be undone."
    )) {

      commitLogs([]);

    }

  });

logForm.addEventListener("submit", event => {

  event.preventDefault();

  saveCurrentLog();

});

modalBackdrop.addEventListener("click", event => {

  if (event.target === modalBackdrop) {

    closeModal();

  }

});

document.addEventListener("keydown", event => {

  if (event.key === "Escape") {

    closeModal();

  }

});


// ======================================================
// OPEN LOG FORM
// ======================================================

function openLogModal(type) {

  if (!TYPES.includes(type)) return;

  currentType = type;
  editingLogId = null;
  selectedPhoto = null;

  modalBackdrop.classList.remove("hidden");

  modalTitle.textContent =
    `${ICONS[type]} Record ${typeName(type)}`;

  logDateTime.value =
    toLocalDateTimeInput(new Date());

  remarks.value = "";

  dynamicFields.innerHTML = buildFields(type);

  updateFormLabels(type);

  setupPhotoControls();

}


// ======================================================
// FORM LABELS
// ======================================================

function updateFormLabels(type) {

  const labels = {
    sleep: "Sleep date & time",
    wake: "Wake-up date & time"
  };

  $("dateTimeLabel").textContent =
    labels[type] || "Date & time";

  $("saveLogButton").textContent =
    type === "sleep"
      ? "Save Sleep"
      : type === "wake"
        ? "Save Wake Up"
        : "Save";

}


// ======================================================
// CLOSE FORM
// ======================================================

function closeModal() {

  modalBackdrop.classList.add("hidden");

  currentType = null;
  editingLogId = null;
  selectedPhoto = null;

  dynamicFields.innerHTML = "";
  remarks.value = "";

}


// ======================================================
// BUILD FORM FIELDS
// ======================================================

function buildFields(type) {

  if (type === "milk") {

    return `
      <div class="form-section">
        <label>
          Formula brand

          <select id="formulaBrand">
            <option value="">Not recorded</option>
            <option selected>Nestlé NAN</option>
            <option>Frisolac</option>
            <option>Frisolac AR</option>
            <option>Similac</option>
            <option>Enfamil</option>
            <option>Aptamil</option>
            <option>S-26</option>
            <option>Karihome</option>
            <option>Bellamy's Organic</option>
            <option>Others</option>
          </select>
        </label>
      </div>

      <div class="form-section">
        <div class="input-row">

          <label>
            Water (ml)

            <input
              id="waterAmount"
              type="number"
              min="0"
              step="1"
              placeholder="120"
            />
          </label>

          <label>
            Total made (ml)

            <input
              id="madeAmount"
              type="number"
              min="0"
              step="1"
              placeholder="150"
            />
          </label>

        </div>
      </div>

      <div class="form-section">
        <label>
          Baby drank (ml)

          <input
            id="drankAmount"
            type="number"
            min="0"
            step="1"
            placeholder="150"
          />
        </label>
      </div>
    `;

  }

  if (type === "poo") {

    return `
      <div class="form-section">
        <label>
          Poo colour

          <select id="pooColor">
            <option value="">Not recorded</option>
            <option>Dark Green</option>
            <option>Green</option>
            <option>Tan</option>
            <option selected>Yellow</option>
            <option>Orange</option>
            <option>Red</option>
            <option>Black</option>
            <option>Brown</option>
            <option>White</option>
            <option>Grey</option>
          </select>
        </label>
      </div>

      ${volumeField()}
      ${photoField()}
    `;

  }

  if (type === "pee") {

    return `
      <div class="form-section">
        <label>
          Urine colour

          <select id="urineColor">
            <option value="">Not recorded</option>
            <option>Clear</option>
            <option selected>Pale Yellow</option>
            <option>Yellow</option>
            <option>Dark Yellow</option>
            <option>Honey</option>
            <option>Orange</option>
            <option>Red</option>
            <option>Pink</option>
            <option>Green</option>
            <option>Blue</option>
            <option>Cloudy</option>
            <option>Foamy</option>
          </select>
        </label>
      </div>

      ${volumeField()}
      ${photoField()}
    `;

  }


  // SLEEP: NO WAKE-UP TIME REQUIRED

  if (type === "sleep") {

    return `
      <div class="sleep-form-note">
        🌙 Record when Abigale falls asleep.
        You can record Wake Up separately later.
      </div>

      <div class="form-section">
        <label>
          Sleep type

          <select id="sleepType">
            <option value="">Not recorded</option>
            <option selected>Nap</option>
            <option>Night Sleep</option>
          </select>
        </label>
      </div>

      <div class="form-section">
        <label>
          Sleep location

          <select id="sleepLocation">
            <option value="">Not recorded</option>
            <option selected>Cot</option>
            <option>Bed</option>
            <option>Stroller</option>
            <option>Carried</option>
            <option>Car Seat</option>
            <option>Others</option>
          </select>
        </label>
      </div>
    `;

  }


  // WAKE UP: NO SLEEP START TIME REQUIRED

  if (type === "wake") {

    return `
      <div class="wake-form-note">
        ☀️ Record when Abigale wakes up.

        <p>
          The app will match a previous sleep record
          when possible. You can still save this event
          if the sleep start time is unknown.
        </p>
      </div>
    `;

  }

  if (type === "weight") {

    return `
      <div class="form-section">
        <label>
          Baby weight (kg)

          <input
            id="babyWeight"
            type="number"
            min="0.01"
            step="0.01"
            required
            placeholder="7.00"
          />
        </label>
      </div>
    `;

  }

  return "";

}


// ======================================================
// DIAPER VOLUME
// ======================================================

function volumeField() {

  return `
    <div class="form-section">
      <label>
        Volume

        <select id="diaperVolume">
          <option value="">Not recorded</option>
          <option>Small</option>
          <option selected>Medium</option>
          <option>Big</option>
        </select>
      </label>
    </div>
  `;

}


// ======================================================
// PHOTO FIELD
// ======================================================

function photoField() {

  return `
    <div class="form-section">

      <label>Photo</label>

      <div class="photo-actions">

        <button
          type="button"
          class="photo-action-button"
          id="takePhotoButton"
        >
          📷 Take Photo
        </button>

        <button
          type="button"
          class="photo-action-button"
          id="choosePhotoButton"
        >
          🖼 Choose Photo
        </button>

      </div>

      <input
        id="cameraInput"
        type="file"
        accept="image/*"
        capture="environment"
        hidden
      />

      <input
        id="libraryInput"
        type="file"
        accept="image/*"
        hidden
      />

      <div
        id="photoPreviewWrap"
        class="photo-preview-wrap hidden"
      >

        <img
          id="photoPreview"
          class="photo-preview"
          alt="Diaper photo"
        />

        <button
          type="button"
          id="removePhotoButton"
          class="remove-photo-button"
        >
          Remove Photo
        </button>

      </div>

      <p class="photo-note">
        Photos are optional and included in JSON backups.
      </p>

    </div>
  `;

}


// ======================================================
// PHOTO CONTROLS
// ======================================================

function setupPhotoControls() {

  if (!["pee", "poo"].includes(currentType)) {

    return;

  }

  $("takePhotoButton").onclick = () => {

    $("cameraInput").click();

  };

  $("choosePhotoButton").onclick = () => {

    $("libraryInput").click();

  };

  $("cameraInput").onchange = event => {

    handlePhoto(event.target.files?.[0]);

  };

  $("libraryInput").onchange = event => {

    handlePhoto(event.target.files?.[0]);

  };

  $("removePhotoButton").onclick = () => {

    selectedPhoto = null;

    $("photoPreview").removeAttribute("src");

    $("photoPreviewWrap").classList.add("hidden");

    $("cameraInput").value = "";
    $("libraryInput").value = "";

  };

}


// ======================================================
// COMPRESS PHOTO
// ======================================================

async function handlePhoto(file) {

  if (!file) return;

  if (!file.type.startsWith("image/")) {

    alert("Please select an image.");

    return;

  }

  const originalPreview = $("photoPreview");

  try {

    const compressed = await compressImage(file);

    if (
      !$("photoPreview") ||
      $("photoPreview") !== originalPreview
    ) return;

    selectedPhoto = compressed;

    $("photoPreview").src = selectedPhoto;

    $("photoPreviewWrap").classList.remove("hidden");

  } catch (error) {

    console.error(error);

    alert("Unable to process this photo.");

  }

}

function compressImage(file) {

  return new Promise((resolve, reject) => {

    const reader = new FileReader();

    reader.onerror = reject;

    reader.onload = () => {

      const image = new Image();

      image.onerror = reject;

      image.onload = () => {

        try {

          const scale = Math.min(
            1,
            1200 / image.width,
            1200 / image.height
          );

          const canvas = document.createElement("canvas");

          canvas.width =
            Math.max(1, Math.round(image.width * scale));

          canvas.height =
            Math.max(1, Math.round(image.height * scale));

          const context = canvas.getContext("2d");

          context.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
          );

          resolve(
            canvas.toDataURL("image/jpeg", 0.70)
          );

        } catch (error) {

          reject(error);

        }

      };

      image.src = reader.result;

    };

    reader.readAsDataURL(file);

  });

}


// ======================================================
// SAVE RECORD
// ======================================================

function saveCurrentLog() {

  if (!currentType) return;

  let date = new Date(logDateTime.value);

  if (!Number.isFinite(date.getTime())) {

    alert("Please enter a valid date and time.");

    return;

  }

  const original = logs.find(
    log => log.id === editingLogId
  );

  // Preserve original timestamp precision when editing.

  if (
    original &&
    logDateTime.value ===
      toLocalDateTimeInput(new Date(original.date))
  ) {

    date = new Date(original.date);

  }

  if (date.getTime() > Date.now()) {

    alert("The record time cannot be in the future.");

    return;

  }

  const log = {

    id: editingLogId || generateID(),

    type: currentType,

    date: date.toISOString(),

    remarks: remarks.value.trim()

  };


  // MILK

  if (currentType === "milk") {

    log.formulaBrand = $("formulaBrand").value;

    log.water = numberValue("waterAmount");

    log.totalMade = numberValue("madeAmount");

    log.babyDrank = numberValue("drankAmount");

    if (
      log.totalMade === null &&
      log.babyDrank === null
    ) {

      alert("Enter the amount made or amount drank.");

      return;

    }

    if (
      log.totalMade !== null &&
      log.babyDrank !== null
    ) {

      if (log.babyDrank > log.totalMade) {

        alert("Amount drank cannot exceed amount made.");

        return;

      }

      log.leftover =
        log.totalMade - log.babyDrank;

    } else {

      log.leftover = null;

    }

  }


  // POO

  if (currentType === "poo") {

    log.color = $("pooColor").value;

    log.volume = $("diaperVolume").value;

    log.photo = selectedPhoto;

  }


  // PEE

  if (currentType === "pee") {

    log.color = $("urineColor").value;

    log.volume = $("diaperVolume").value;

    log.photo = selectedPhoto;

  }


  // INDEPENDENT SLEEP EVENT

  if (currentType === "sleep") {

    log.sleepType = $("sleepType").value;

    log.sleepLocation = $("sleepLocation").value;

    // Preserve historical combined sleep records.

    if (original?.sleepEnd) {

      const end = new Date(original.sleepEnd);

      if (end <= date) {

        alert(
          "Sleep start must be before its existing wake-up time."
        );

        return;

      }

      log.sleepEnd = original.sleepEnd;

      log.sleepMinutes = Math.round(
        (end - date) / 60000
      );

    } else {

      log.sleepEnd = null;

      log.sleepMinutes = null;

    }

  }


  // INDEPENDENT WAKE EVENT

  if (currentType === "wake") {

    // No sleep start is required.
    // Duration is calculated from history.

  }


  // WEIGHT

  if (currentType === "weight") {

    log.weight = numberValue("babyWeight");

    if (log.weight === null || log.weight <= 0) {

      alert("Please enter a valid weight.");

      return;

    }

  }


  // DUPLICATE CHECK

  const duplicate = logs.some(item =>

    item.id !== editingLogId &&

    duplicateKey(item) === duplicateKey(log)

  );

  if (duplicate) {

    alert(
      "A matching activity already exists at this time."
    );

    return;

  }


  // SAVE

  let nextLogs = [...logs];

  if (editingLogId) {

    if (!original) {

      alert("The record no longer exists.");

      return;

    }

    nextLogs = nextLogs.map(item =>

      item.id === editingLogId
        ? log
        : item

    );

  } else {

    nextLogs.push(log);

  }

  if (commitLogs(nextLogs)) {

    closeModal();

  }

}


// ======================================================
// EDIT EXISTING RECORD
// ======================================================

function editLog(id) {

  const log = logs.find(item => item.id === id);

  if (!log) return;

  openLogModal(log.type);

  editingLogId = log.id;

  selectedPhoto = log.photo || null;

  modalTitle.textContent =
    `${ICONS[log.type]} Edit ${typeName(log.type)}`;

  logDateTime.value =
    toLocalDateTimeInput(new Date(log.date));

  remarks.value = log.remarks || "";

  if (log.type === "milk") {

    setValue("formulaBrand", log.formulaBrand);

    setValue("waterAmount", log.water);

    setValue("madeAmount", log.totalMade);

    setValue("drankAmount", log.babyDrank);

  }

  if (log.type === "poo") {

    setValue("pooColor", log.color);

    setValue("diaperVolume", log.volume);

  }

  if (log.type === "pee") {

    setValue("urineColor", log.color);

    setValue("diaperVolume", log.volume);

  }

  if (log.type === "sleep") {

    setValue("sleepType", log.sleepType);

    setValue("sleepLocation", log.sleepLocation);

  }

  if (log.type === "weight") {

    setValue("babyWeight", log.weight);

  }

  if (
    safeImportPhoto(log.photo) &&
    $("photoPreview")
  ) {

    $("photoPreview").src = log.photo;

    $("photoPreviewWrap").classList.remove("hidden");

  }

}


// ======================================================
// EDIT HISTORICAL COMBINED WAKE TIME
// ======================================================

function editLegacyWake(id) {

  const original = logs.find(log => log.id === id);

  if (!original?.sleepEnd) return;

  openLogModal("wake");

  modalTitle.textContent = "☀️ Edit Wake Up";

  logDateTime.value =
    toLocalDateTimeInput(new Date(original.sleepEnd));

  // Use a dedicated submit handler for this legacy event.

  const handler = event => {

    event.preventDefault();

    event.stopImmediatePropagation();

    const end = new Date(logDateTime.value);

    if (
      !Number.isFinite(end.getTime()) ||
      end <= new Date(original.date) ||
      end.getTime() > Date.now()
    ) {

      alert("Please enter a valid wake-up time.");

      return;

    }

    const nextLogs = logs.map(log =>

      log.id === id

        ? {
            ...log,
            sleepEnd: end.toISOString(),
            sleepMinutes: Math.round(
              (end - new Date(log.date)) / 60000
            )
          }

        : log

    );

    if (commitLogs(nextLogs)) {

      logForm.removeEventListener(
        "submit",
        handler,
        true
      );

      closeModal();

    }

  };

  logForm.addEventListener(
    "submit",
    handler,
    true
  );

  const observer = new MutationObserver(() => {

    if (modalBackdrop.classList.contains("hidden")) {

      logForm.removeEventListener(
        "submit",
        handler,
        true
      );

      observer.disconnect();

    }

  });

  observer.observe(modalBackdrop, {
    attributes: true,
    attributeFilter: ["class"]
  });

}


// ======================================================
// BUILD SLEEP TIMELINE
// ======================================================

function buildSleepTimeline() {

  const events = [];

  for (const log of logs) {

    if (log.type === "sleep") {

      events.push({
        id: log.id,
        type: "sleep",
        date: log.date,
        log,
        legacy: false
      });

      // Historical records may already contain sleepEnd.

      if (
        log.sleepEnd &&
        new Date(log.sleepEnd) > new Date(log.date)
      ) {

        events.push({
          id: `${log.id}-legacy-wake`,
          type: "wake",
          date: log.sleepEnd,
          log,
          legacy: true
        });

      }

    }

    if (log.type === "wake") {

      events.push({
        id: log.id,
        type: "wake",
        date: log.date,
        log,
        legacy: false
      });

    }

  }

  return events.sort((a, b) =>

    new Date(a.date) - new Date(b.date) ||

    (
      a.type === b.type
        ? 0
        : a.type === "wake" ? -1 : 1
    )

  );

}


// ======================================================
// MATCH SLEEP AND WAKE EVENTS
// ======================================================

function calculateSleepSessions() {

  const timeline = buildSleepTimeline();

  const sessions = [];

  const wakeMatches = new Map();

  const sleepMatches = new Map();

  let pendingSleep = null;

  for (const event of timeline) {

    if (event.type === "sleep") {

      // If another Sleep event appears without a Wake,
      // do not invent the missing wake-up time.

      pendingSleep = event;

      continue;

    }

    if (event.type === "wake") {

      if (pendingSleep) {

        const start =
          new Date(pendingSleep.date).getTime();

        const end =
          new Date(event.date).getTime();

        // Avoid pairing records with missing days
        // or obviously stale sleep starts.

        const maximumDuration =
          24 * 60 * 60 * 1000;

        const correctLegacyPair =

          !event.legacy ||

          event.log.id === pendingSleep.log.id;

        if (
          end > start &&
          end - start <= maximumDuration &&
          correctLegacyPair
        ) {

          const session = {

            start,

            end,

            minutes: Math.round(
              (end - start) / 60000
            ),

            sleepId: pendingSleep.id,

            wakeId: event.id

          };

          sessions.push(session);

          wakeMatches.set(event.id, session);

          sleepMatches.set(pendingSleep.id, session);

        }

      }

      pendingSleep = null;

    }

  }

  return {
    timeline,
    sessions,
    wakeMatches,
    sleepMatches,
    pendingSleep
  };

}


// ======================================================
// CURRENT SLEEP STATUS
// ======================================================

function renderSleepStatus() {

  const status = $("sleepStatus");

  const timer = $("sleepTimer");

  const detail = $("sleepStatusDetail");

  const result = calculateSleepSessions();

  const lastEvent =
    result.timeline[result.timeline.length - 1];

  if (!lastEvent) {

    status.textContent = "No sleep records yet";

    timer.textContent = "—";

    detail.textContent =
      "Record Sleep or Wake Up whenever needed.";

    return;

  }

  if (lastEvent.type === "wake") {

    status.textContent = "☀️ Last recorded: Awake";

    const match = result.wakeMatches.get(lastEvent.id);

    timer.textContent = match
      ? durationText(match.minutes)
      : "—";

    detail.textContent =

      "Last wake up: " +

      formatDateTime(lastEvent.date) +

      (
        match
          ? " · Last sleep duration"
          : " · Sleep start not recorded"
      );

    return;

  }

  const start = new Date(lastEvent.date).getTime();

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - start) / 1000)
  );

  if (seconds > 86400) {

    status.textContent = "🌙 Wake-up record missing";

    timer.textContent = "—";

    detail.textContent =
      "Last sleep: " + formatDateTime(lastEvent.date);

    return;

  }

  status.textContent = "🌙 Last recorded: Sleeping";

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor(
    (seconds % 3600) / 60
  );

  const remainingSeconds = seconds % 60;

  timer.textContent = [
    hours,
    minutes,
    remainingSeconds
  ].map(value =>
    String(value).padStart(2, "0")
  ).join(":");

  detail.textContent =

    "Since " +

    formatDateTime(lastEvent.date) +

    " · Wake up not yet recorded";

}


// ======================================================
// HISTORY
// ======================================================

function renderHistory() {

  const container = $("historyList");

  container.innerHTML = "";

  const sleepData = calculateSleepSessions();

  const events = logs.map(log => ({

    id: log.id,

    type: log.type,

    date: log.date,

    log,

    legacy: false

  }));

  // Display historical combined wake events separately.

  for (const event of sleepData.timeline) {

    if (event.legacy) {

      events.push(event);

    }

  }

  events.sort((a, b) =>

    new Date(b.date) - new Date(a.date)

  );

  if (!events.length) {

    container.innerHTML = `
      <div class="empty-state">
        <div style="font-size:32px;">🗓️</div>
        <h3>No logs yet</h3>
        <p>Your baby records will appear here.</p>
      </div>
    `;

    return;

  }

  for (const event of events) {

    const log = event.log;

    const row = document.createElement("div");

    row.className = "history-row";

    let detail = "";

    if (event.type === "wake") {

      const match =
        sleepData.wakeMatches.get(event.id);

      detail = match

        ? `
          <strong class="sleep-duration">
            Slept ${durationText(match.minutes)}
          </strong>

          <div>
            Sleep started:
            ${escapeHTML(formatDateTime(match.start))}
          </div>
        `

        : "Sleep duration not recorded";

    } else if (event.type === "sleep") {

      const match =
        sleepData.sleepMatches.get(event.id);

      detail = `
        ${escapeHTML(log.sleepType || "Sleep")}
        ·
        ${escapeHTML(log.sleepLocation || "Location not recorded")}

        <div>
          ${
            match

              ? "Wake up: " +
                escapeHTML(formatDateTime(match.end))

              : "Wake-up time not recorded"
          }
        </div>
      `;

    } else {

      detail = historyDetail(log);

    }

    const photo = safeImportPhoto(log.photo);

    row.innerHTML = `
      <div class="history-icon">
        ${ICONS[event.type] || "•"}
      </div>

      <div>

        <div class="history-title-row">

          <span class="history-title">
            ${escapeHTML(typeName(event.type))}
          </span>

          <span class="history-time">
            ${escapeHTML(formatDateTime(event.date))}
          </span>

        </div>

        <div class="history-detail">
          ${detail}
        </div>

        ${
          photo && !event.legacy

            ? `
              <img
                class="history-photo"
                src="${escapeHTML(photo)}"
                alt="Diaper photo"
                loading="lazy"
              />
            `

            : ""
        }

        ${
          log.remarks && !event.legacy

            ? `
              <div class="history-remark">
                ${escapeHTML(log.remarks)}
              </div>
            `

            : ""
        }

      </div>

      <div class="history-actions">

        <button
          type="button"
          class="edit-log"
          aria-label="Edit record"
        >
          ✏️
        </button>

        <button
          type="button"
          class="delete-log"
          aria-label="Delete record"
        >
          🗑️
        </button>

      </div>
    `;

    row.querySelector(".edit-log").onclick = () => {

      if (event.legacy) {

        editLegacyWake(log.id);

      } else {

        editLog(log.id);

      }

    };

    row.querySelector(".delete-log").onclick = () => {

      if (event.legacy) {

        deleteLegacyWake(log.id);

      } else {

        deleteLog(log.id);

      }

    };

    container.appendChild(row);

  }

}


// ======================================================
// HISTORY DETAILS
// ======================================================

function historyDetail(log) {

  if (log.type === "milk") {

    return `
      ${escapeHTML(log.formulaBrand || "Formula not recorded")}
      · Made ${displayNumber(log.totalMade)} ml
      · Drank ${displayNumber(log.babyDrank)} ml
      · Left ${displayNumber(log.leftover)} ml
    `;

  }

  if (["pee", "poo"].includes(log.type)) {

    return `
      Colour: ${escapeHTML(log.color || "—")}
      · Volume: ${escapeHTML(log.volume || "—")}
    `;

  }

  if (log.type === "weight") {

    return `${displayNumber(log.weight)} kg`;

  }

  return "";

}


// ======================================================
// DAILY SLEEP TOTAL
// Handles sleep across midnight
// ======================================================

function getDailySleepMinutes(day = new Date()) {

  const startOfDay = new Date(day);

  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(startOfDay);

  endOfDay.setDate(endOfDay.getDate() + 1);

  const result = calculateSleepSessions();

  const intervals = [];

  for (const session of result.sessions) {

    const start = Math.max(
      session.start,
      startOfDay.getTime()
    );

    const end = Math.min(
      session.end,
      endOfDay.getTime()
    );

    if (end > start) {

      intervals.push([start, end]);

    }

  }

  // Merge overlapping intervals.

  intervals.sort((a, b) => a[0] - b[0]);

  const merged = [];

  for (const interval of intervals) {

    const last = merged[merged.length - 1];

    if (last && interval[0] <= last[1]) {

      last[1] = Math.max(last[1], interval[1]);

    } else {

      merged.push([...interval]);

    }

  }

  const total = merged.reduce(

    (sum, interval) =>
      sum + interval[1] - interval[0],

    0

  );

  return Math.round(total / 60000);

}


// ======================================================
// SUMMARY
// ======================================================

function renderSummary() {

  const today = logs.filter(
    log => isToday(log.date)
  );

  const milk = today.filter(
    log => log.type === "milk"
  );

  const totalMilk = milk.reduce(

    (sum, log) =>
      sum + (safeImportNumber(log.babyDrank) ?? 0),

    0

  );

  const unknownMilk = milk.some(
    log => safeImportNumber(log.babyDrank) === null
  );

  $("summaryMilkFeeds").textContent =
    milk.length;

  $("summaryMilkAmount").textContent =

    `${displayNumber(totalMilk)} ml` +

    (unknownMilk ? "+" : "");

  $("summaryPee").textContent =

    today.filter(log => log.type === "pee").length;

  $("summaryPoo").textContent =

    today.filter(log => log.type === "poo").length;

  $("summarySleep").textContent =

    durationText(getDailySleepMinutes());

  const sleepEvents = buildSleepTimeline();

  $("summaryWake").textContent =

    sleepEvents.filter(event =>

      event.type === "wake" &&

      isToday(event.date)

    ).length;

  const latestWeight = sortLogs(logs).find(

    log => log.type === "weight"

  );

  $("summaryWeight").textContent =

    latestWeight

      ? `${displayNumber(latestWeight.weight)} kg`

      : "—";

}


// ======================================================
// DELETE RECORD
// ======================================================

function deleteLog(id) {

  const log = logs.find(item => item.id === id);

  if (!log) return;

  const message = log.sleepEnd

    ? "Delete this historical sleep record and its linked wake-up?"

    : `Delete this ${typeName(log.type)} record?`;

  if (!confirm(message)) return;

  commitLogs(
    logs.filter(item => item.id !== id)
  );

}

function deleteLegacyWake(id) {

  if (!confirm(
    "Remove the wake-up time but keep the sleep record?"
  )) return;

  commitLogs(

    logs.map(log =>

      log.id === id

        ? {
            ...log,
            sleepEnd: null,
            sleepMinutes: null
          }

        : log

    )

  );

}


// ======================================================
// JSON BACKUP
// ======================================================

async function exportBackup() {

  if (!logs.length) {

    alert("No records to export.");

    return;

  }

  const backup = {

    version: APP_VERSION,

    exportedAt: new Date().toISOString(),

    logs

  };

  await shareOrDownloadTextFile(

    JSON.stringify(backup, null, 2),

    `AbigaleLog-Backup-${dateFileName()}.json`,

    "application/json",

    "Abigale Log Backup"

  );

}


// ======================================================
// CSV EXPORT
// ======================================================

async function exportCSV() {

  if (!logs.length) {

    alert("No records to export.");

    return;

  }

  const sleepData = calculateSleepSessions();

  const headers = [

    "ID",
    "Type",
    "Date",
    "Time",
    "Date Time ISO",
    "Formula Brand",
    "Water ml",
    "Total Made ml",
    "Baby Drank ml",
    "Leftover ml",
    "Colour",
    "Volume",
    "Sleep Type",
    "Sleep End",
    "Sleep Minutes",
    "Sleep Location",
    "Weight kg",
    "Remarks",
    "Has Photo"

  ];

  const rows = sortLogs(logs).map(log => {

    const date = new Date(log.date);

    const match = log.type === "sleep"

      ? sleepData.sleepMatches.get(log.id)

      : sleepData.wakeMatches.get(log.id);

    return [

      log.id,

      log.type,

      date.toLocaleDateString(),

      date.toLocaleTimeString(),

      log.date,

      log.formulaBrand || "",

      log.water ?? "",

      log.totalMade ?? "",

      log.babyDrank ?? "",

      log.leftover ?? "",

      log.color || "",

      log.volume || "",

      log.sleepType || "",

      log.type === "sleep" && match

        ? new Date(match.end).toISOString()

        : log.sleepEnd || "",

      match?.minutes ?? log.sleepMinutes ?? "",

      log.sleepLocation || "",

      log.weight ?? "",

      log.remarks || "",

      log.photo ? "Yes" : "No"

    ];

  });

  const csv = [headers, ...rows]

    .map(row =>
      row.map(csvEscape).join(",")
    )

    .join("\r\n");

  await shareOrDownloadTextFile(

    "\uFEFF" + csv,

    `AbigaleLog-${dateFileName()}.csv`,

    "text/csv;charset=utf-8",

    "Abigale Log CSV"

  );

}


// ======================================================
// SHARE OR DOWNLOAD FILE
// ======================================================

async function shareOrDownloadTextFile(
  content,
  filename,
  mimeType,
  title
) {

  try {

    const file = new File(
      [content],
      filename,
      { type: mimeType }
    );

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {

      await navigator.share({
        title,
        files: [file]
      });

      return;

    }

  } catch (error) {

    if (error.name === "AbortError") return;

    console.error(error);

  }

  const blob = new Blob(
    [content],
    { type: mimeType }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = filename;

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {

    URL.revokeObjectURL(url);

  }, 60000);

}


// ======================================================
// JSON IMPORT
// Supports old and new sleep records
// ======================================================

async function importBackup(event) {

  const input = event.target;

  const file = input.files?.[0];

  if (!file) return;

  try {

    const data = JSON.parse(await file.text());

    const imported = Array.isArray(data)
      ? data
      : data?.logs;

    if (!Array.isArray(imported)) {

      throw new Error("Invalid JSON structure.");

    }

    const merged = [...logs];

    const ids = new Set(
      logs.map(log => log.id)
    );

    const keys = new Set(
      logs.map(duplicateKey)
    );

    let added = 0;

    let duplicates = 0;

    let invalid = 0;

    for (const raw of imported) {

      const log = validateImportedLog(raw);

      if (!log) {

        invalid++;

        continue;

      }

      const key = duplicateKey(log);

      if (
        ids.has(log.id) ||
        keys.has(key)
      ) {

        duplicates++;

        continue;

      }

      merged.push(log);

      ids.add(log.id);

      keys.add(key);

      added++;

    }

    if (!added) {

      alert(

        "No new records.\n\n" +

        `Duplicates: ${duplicates}\n` +

        `Invalid: ${invalid}`

      );

      return;

    }

    const proceed = confirm(

      "IMPORT PREVIEW\n\n" +

      `Existing records: ${logs.length}\n` +

      `New records: ${added}\n` +

      `Duplicates skipped: ${duplicates}\n` +

      `Invalid skipped: ${invalid}\n` +

      `Total after import: ${merged.length}\n\n` +

      "Existing records will not be deleted.\n\n" +

      "Continue?"

    );

    if (!proceed) return;

    if (commitLogs(merged)) {

      alert(

        "IMPORT SUCCESSFUL\n\n" +

        `Added: ${added}\n` +

        `Duplicates: ${duplicates}\n` +

        `Invalid: ${invalid}\n` +

        `Total records: ${logs.length}`

      );

    }

  } catch (error) {

    console.error(error);

    alert("Unable to import. Check your JSON file.");

  } finally {

    input.value = "";

  }

}


// ======================================================
// IMPORT VALIDATION
// ======================================================

function validateImportedLog(raw) {

  if (
    !raw ||
    typeof raw !== "object" ||
    Array.isArray(raw)
  ) return null;

  const type = raw.type === "wake_up"
    ? "wake"
    : raw.type;

  if (!TYPES.includes(type)) return null;

  const date = parseImportDate(raw.date);

  if (!date) return null;

  if (date.getTime() > Date.now()) return null;

  const log = {

    id:

      typeof raw.id === "string" &&

      /^[a-zA-Z0-9._-]{1,128}$/.test(raw.id)

        ? raw.id

        : generateID(),

    type,

    date: date.toISOString(),

    remarks: safeImportText(raw.remarks)

  };

  if (type === "milk") {

    for (const field of [
      "water",
      "totalMade",
      "babyDrank",
      "leftover"
    ]) {

      if (
        raw[field] !== null &&
        raw[field] !== undefined &&
        raw[field] !== "" &&
        safeImportNumber(raw[field]) === null
      ) return null;

    }

    log.formulaBrand =
      safeImportText(raw.formulaBrand);

    log.water =
      safeImportNumber(raw.water);

    log.totalMade =
      safeImportNumber(raw.totalMade);

    log.babyDrank =
      safeImportNumber(raw.babyDrank);

    if (
      log.totalMade !== null &&
      log.babyDrank !== null
    ) {

      if (log.babyDrank > log.totalMade) {

        return null;

      }

      log.leftover =
        log.totalMade - log.babyDrank;

    } else {

      log.leftover =
        safeImportNumber(raw.leftover);

    }

  }

  if (["pee", "poo"].includes(type)) {

    log.color = safeImportText(raw.color);

    log.volume = safeImportText(raw.volume);

    log.photo = safeImportPhoto(raw.photo);

    if (raw.photo && !log.photo) return null;

  }

  if (type === "sleep") {

    log.sleepType =
      safeImportText(raw.sleepType);

    log.sleepLocation =
      safeImportText(raw.sleepLocation);

    if (raw.sleepEnd) {

      const end = parseImportDate(raw.sleepEnd);

      if (
        !end ||
        end <= date ||
        end.getTime() > Date.now()
      ) return null;

      log.sleepEnd = end.toISOString();

      log.sleepMinutes = Math.round(
        (end - date) / 60000
      );

    } else {

      log.sleepEnd = null;

      log.sleepMinutes = null;

    }

  }

  if (type === "weight") {

    log.weight = safeImportNumber(raw.weight);

    if (log.weight === null || log.weight <= 0) {

      return null;

    }

  }

  return log;

}


// ======================================================
// AI IMPORT MODAL
// ======================================================

const scanBackdrop = $("scanBackdrop");

function openScanModal() {

  $("copyPromptStatus").textContent = "";

  scanBackdrop.classList.remove("hidden");

}

function closeScanModal() {

  scanBackdrop.classList.add("hidden");

}

$("scanPaperButton").onclick = openScanModal;

$("closeScanButton").onclick = closeScanModal;

$("cancelScanButton").onclick = closeScanModal;

$("openChatGPTButton").onclick = () => {

  window.open(
    "https://chatgpt.com/",
    "_blank",
    "noopener,noreferrer"
  );

};

$("copyPromptButton").onclick = async () => {

  const prompt = $("aiImportPrompt");

  try {

    await navigator.clipboard.writeText(
      prompt.value
    );

    $("copyPromptStatus").textContent =
      "Prompt copied successfully.";

  } catch (error) {

    prompt.focus();

    prompt.select();

    prompt.setSelectionRange(
      0,
      prompt.value.length
    );

    $("copyPromptStatus").textContent =
      "Please copy the selected prompt manually.";

  }

};

$("manualImportButton").onclick = () => {

  closeScanModal();

  $("importInput").click();

};

scanBackdrop.addEventListener("click", event => {

  if (event.target === scanBackdrop) {

    closeScanModal();

  }

});

document.addEventListener("keydown", event => {

  if (event.key === "Escape") {

    closeScanModal();

  }

});


// ======================================================
// HELPER FUNCTIONS
// ======================================================

function typeName(type) {

  if (type === "wake") return "Wake Up";

  return String(type || "")
    .replace(/^./, letter => letter.toUpperCase());

}

function sortLogs(source) {

  return [...source].sort(

    (a, b) => new Date(b.date) - new Date(a.date)

  );

}

function duplicateKey(log) {

  return `${log.type}|${Math.floor(

    new Date(log.date).getTime() / 60000

  )}`;

}

function setValue(id, value) {

  const element = $(id);

  if (!element) return;

  const selected = value ?? "";

  if (element.tagName === "SELECT") {

    const exists = [...element.options].some(

      option => option.value === String(selected)

    );

    if (!exists) {

      const option = document.createElement("option");

      option.value = selected;

      option.textContent =
        selected || "Not recorded";

      element.appendChild(option);

    }

  }

  element.value = selected;

}

function numberValue(id) {

  return safeImportNumber($(id)?.value);

}

function safeImportNumber(value) {

  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !["string", "number"].includes(typeof value)
  ) return null;

  if (
    typeof value === "string" &&
    value.trim() === ""
  ) return null;

  const number = Number(value);

  return Number.isFinite(number) && number >= 0

    ? number

    : null;

}

function safeImportText(value) {

  return typeof value === "string"

    ? value.trim()

    : "";

}

function safeImportPhoto(value) {

  if (
    typeof value === "string" &&

    /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  ) {

    return value;

  }

  return null;

}

function parseImportDate(value) {

  if (typeof value !== "string") return null;

  const match = value.match(

    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/

  );

  if (!match) return null;

  const year = Number(match[1]);

  const month = Number(match[2]);

  const day = Number(match[3]);

  const hour = Number(match[4]);

  const minute = Number(match[5]);

  const second = Number(match[6] || 0);

  if (
    month < 1 ||
    month > 12 ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) return null;

  const maxDay = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  if (day < 1 || day > maxDay) return null;

  const date = new Date(value);

  return Number.isFinite(date.getTime())

    ? date

    : null;

}

function isToday(value) {

  const date = new Date(value);

  const now = new Date();

  return (

    date.getFullYear() === now.getFullYear() &&

    date.getMonth() === now.getMonth() &&

    date.getDate() === now.getDate()

  );

}

function durationText(minutes) {

  const number = safeImportNumber(minutes);

  if (number === null) return "—";

  const rounded = Math.round(number);

  return `${Math.floor(rounded / 60)}h ${rounded % 60}m`;

}

function displayNumber(value) {

  const number = safeImportNumber(value);

  return number === null

    ? "—"

    : number.toLocaleString(undefined, {
        maximumFractionDigits: 2
      });

}

function formatDateTime(value) {

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {

    return "Invalid date";

  }

  return date.toLocaleString("en-SG", {

    day: "numeric",

    month: "short",

    year: "numeric",

    hour: "2-digit",

    minute: "2-digit",

    hour12: false

  });

}

function toLocalDateTimeInput(date) {

  if (!Number.isFinite(date.getTime())) return "";

  const local = new Date(

    date.getTime() -

    date.getTimezoneOffset() * 60000

  );

  return local.toISOString().slice(0, 16);

}

function dateFileName() {

  return toLocalDateTimeInput(
    new Date()
  ).slice(0, 10);

}

function generateID() {

  if (globalThis.crypto?.randomUUID) {

    return globalThis.crypto.randomUUID();

  }

  return `${Date.now()}-${Math.random()}`;

}

function escapeHTML(value) {

  return String(value ?? "")

    .replaceAll("&", "&amp;")

    .replaceAll("<", "&lt;")

    .replaceAll(">", "&gt;")

    .replaceAll('"', "&quot;")

    .replaceAll("'", "&#039;");

}

function csvEscape(value) {

  let text = String(value ?? "");

  if (
    typeof value === "string" &&
    /^\s*[=+\-@]/.test(text)
  ) {

    text = "'" + text;

  }

  if (/[",\r\n]/.test(text)) {

    return `"${text.replaceAll('"', '""')}"`;

  }

  return text;

}


// ======================================================
// RENDER APPLICATION
// ======================================================

function renderAll() {

  renderSleepStatus();

  renderSummary();

  renderHistory();

}


// ======================================================
// LIVE TIMER
// ======================================================

setInterval(() => {

  if (!document.hidden) {

    renderSleepStatus();

  }

}, 1000);

setInterval(() => {

  if (!document.hidden) {

    renderSummary();

  }

}, 60000);

document.addEventListener(
  "visibilitychange",
  () => {

    if (!document.hidden) {

      renderSleepStatus();

      renderSummary();

    }

  }
);

window.addEventListener("storage", event => {

  if (
    event.key === STORAGE_KEY ||
    event.key === null
  ) {

    if (!modalBackdrop.classList.contains("hidden")) {

      return;

    }

    logs = loadLogs();

    renderAll();

  }

});


// ======================================================
// START APP
// ======================================================

renderAll();

console.log("Little Days V6 loaded.");
