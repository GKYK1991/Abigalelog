
// ======================================================
// ABIGALE LOG
// Separate Sleep and Wake Up Tracking
// ======================================================

const STORAGE_KEY = "abigalelog_logs_v4";

let storageReadFailed = false;
let logs = loadLogs();
let currentType = null;
let selectedPhoto = null;
let editingLogId = null;
let sleepMode = "manual";

const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const dynamicFields = document.getElementById("dynamicFields");
const logForm = document.getElementById("logForm");
const logDateTime = document.getElementById("logDateTime");
const remarks = document.getElementById("remarks");


// ======================================================
// BUTTON LISTENERS
// ======================================================

document.querySelectorAll(".log-card[data-type]").forEach(button => {

  button.addEventListener("click", () => {

    const type = button.dataset.type;

    if (type === "sleep") {
      startSleepSession();
    } else {
      openLogModal(type);
    }

  });

});

document.getElementById("closeModalButton")
  .addEventListener("click", closeModal);

document.getElementById("cancelButton")
  .addEventListener("click", closeModal);

document.getElementById("clearAllButton")
  .addEventListener("click", () => {

    if (!logs.length) return;

    if (!confirm(
      "Delete all baby logs? This cannot be undone."
    )) return;

    commitLogs([]);

  });

document.getElementById("exportButton")
  .addEventListener("click", exportBackup);

document.getElementById("backupButton")
  .addEventListener("click", exportBackup);

const csvButton = document.getElementById("exportCsvButton");

if (csvButton) {
  csvButton.addEventListener("click", exportCSV);
}

document.getElementById("importInput")
  .addEventListener("change", importBackup);

logForm.addEventListener("submit", event => {

  event.preventDefault();
  saveCurrentLog();

});


// ======================================================
// STORAGE
// ======================================================

function loadLogs() {

  try {

    const current = localStorage.getItem(STORAGE_KEY);

    if (current !== null) {

      const parsed = JSON.parse(current);

      if (!Array.isArray(parsed)) {
        throw new Error("Invalid stored records.");
      }

      return parsed;

    }

    const olderKeys = [
      "abigalelog_logs_v3",
      "abigalelog_logs_v2",
      "abigalelog_logs_v1"
    ];

    for (const key of olderKeys) {

      const data = localStorage.getItem(key);

      if (!data) continue;

      const parsed = JSON.parse(data);

      if (!Array.isArray(parsed)) continue;

      try {

        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(parsed)
        );

      } catch (error) {

        console.error("Migration failed:", error);

      }

      return parsed;

    }

    return [];

  } catch (error) {

    storageReadFailed = true;

    console.error("Unable to load logs:", error);

    alert(
      "Unable to read existing records. " +
      "Saving has been disabled to protect your data."
    );

    return [];

  }

}


// ======================================================
// SAFE STORAGE COMMIT
// ======================================================

function commitLogs(nextLogs) {

  if (storageReadFailed) {

    alert("Storage could not be read. Please recover your backup first.");

    return false;

  }

  const sorted = [...nextLogs].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  try {

    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored !== null) {

      const parsed = JSON.parse(stored);

      if (!Array.isArray(parsed)) {
        throw new Error("Invalid existing storage.");
      }

      const storedSorted = [...parsed].sort(
        (a, b) => new Date(b.date) - new Date(a.date)
      );

      const currentSorted = [...logs].sort(
        (a, b) => new Date(b.date) - new Date(a.date)
      );

      if (
        JSON.stringify(storedSorted) !==
        JSON.stringify(currentSorted)
      ) {

        alert(
          "Records have changed in another tab. " +
          "Please refresh and try again."
        );

        return false;

      }

    }

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(sorted)
    );

  } catch (error) {

    console.error("Unable to save:", error);

    alert(
      "Unable to save records.\n\n" +
      "Browser storage may be full or unavailable.\n\n" +
      "Your existing records have not been replaced."
    );

    return false;

  }

  logs = sorted;

  renderAll();

  return true;

}


// ======================================================
// SLEEP SESSION HELPERS
// ======================================================

function getActiveSleep() {

  return logs.find(log =>
    log.type === "sleep" &&
    !log.sleepEnd
  ) || null;

}

function startSleepSession() {

  const active = getActiveSleep();

  if (active) {

    alert(
      "An unfinished sleep session already exists.\n\n" +
      "Sleep started: " +
      formatDateTime(active.date) +
      "\n\nPlease record Wake Up first."
    );

    return;

  }

  openLogModal("sleep");

  sleepMode = "start";

  modalTitle.textContent = "🌙 Start Sleep";

  const endInput = document.getElementById("sleepEnd");

  if (endInput) {

    endInput.required = false;
    endInput.value = "";

    const section = endInput.closest(".form-section");

    if (section) section.hidden = true;

  }

  updateSleepForm();

}

function wakeUpSession() {

  const active = getActiveSleep();

  if (!active) {

    openLogModal("sleep");

    sleepMode = "manual";

    modalTitle.textContent = "☀️ Add Past Sleep Record";

    setInputValue(
      "sleepEnd",
      toLocalDateTimeInput(new Date())
    );

    updateSleepForm();

    return;

  }

  editLog(active.id);

  sleepMode = "wake";

  modalTitle.textContent = "☀️ Wake Up";

  const endInput = document.getElementById("sleepEnd");

  if (endInput) {

    endInput.required = true;

    endInput.value =
      toLocalDateTimeInput(new Date());

  }

  updateSleepForm();

}


// ======================================================
// INSTALL SLEEP TRACKER
// ======================================================

function installSleepTracker() {

  const sleepButton = document.querySelector(
    '.log-card[data-type="sleep"]'
  );

  if (!sleepButton) return;

  if (document.getElementById("quickWakeButton")) return;

  sleepButton.id = "quickSleepButton";

  const wakeButton = sleepButton.cloneNode(true);

  wakeButton.id = "quickWakeButton";

  wakeButton.removeAttribute("data-type");

  wakeButton.type = "button";

  wakeButton.innerHTML = `
    <span style="font-size:28px;">☀️</span>
    <span>Wake Up</span>
  `;

  wakeButton.setAttribute(
    "aria-label",
    "Record wake-up time"
  );

  wakeButton.addEventListener(
    "click",
    wakeUpSession
  );

  sleepButton.insertAdjacentElement(
    "afterend",
    wakeButton
  );

  const grid = sleepButton.parentElement;

  const panel = document.createElement("div");

  panel.id = "liveSleepTracker";

  panel.className = "settings-card";

  panel.style.margin = "12px 0";
  panel.style.padding = "16px";
  panel.style.textAlign = "center";
  panel.style.borderRadius = "18px";

  grid.insertAdjacentElement(
    "beforebegin",
    panel
  );

  renderSleepTracker();

}


// ======================================================
// LIVE SLEEP STATUS
// ======================================================

function renderSleepTracker() {

  const panel =
    document.getElementById("liveSleepTracker");

  if (!panel) return;

  const active = getActiveSleep();

  if (!active) {

    const latest = logs
      .filter(log =>
        log.type === "sleep" &&
        log.sleepEnd
      )
      .sort(
        (a, b) =>
          new Date(b.sleepEnd) -
          new Date(a.sleepEnd)
      )[0];

    panel.innerHTML = `
      <div style="font-weight:700;font-size:16px;">
        ☀️ No active sleep session
      </div>

      ${
        latest
          ? `
            <div style="font-size:13px;margin-top:8px;">
              Last wake up:
              ${escapeHTML(formatDateTime(latest.sleepEnd))}
            </div>

            <div style="font-size:13px;margin-top:4px;">
              Last sleep:
              ${durationText(latest.sleepMinutes)}
            </div>
          `
          : `
            <div style="font-size:13px;margin-top:8px;">
              Press Sleep when baby falls asleep.
            </div>
          `
      }
    `;

    return;

  }

  const start = new Date(active.date);

  const elapsed = Math.max(
    0,
    Math.floor(
      (Date.now() - start.getTime()) / 1000
    )
  );

  const hours = Math.floor(elapsed / 3600);

  const minutes = Math.floor(
    (elapsed % 3600) / 60
  );

  const seconds = elapsed % 60;

  const timer = [
    hours,
    minutes,
    seconds
  ].map(value =>
    String(value).padStart(2, "0")
  ).join(":");

  panel.innerHTML = `
    <div style="font-size:16px;font-weight:700;">
      🌙 Currently Sleeping
    </div>

    <div style="
      font-size:34px;
      font-weight:700;
      margin:10px 0;
      font-variant-numeric:tabular-nums;
    ">
      ${timer}
    </div>

    <div style="font-size:13px;">
      Fell asleep:
      ${escapeHTML(formatDateTime(active.date))}
    </div>

    <div style="font-size:13px;margin-top:6px;">
      ${escapeHTML(active.sleepType || "Sleep")}
      ·
      ${escapeHTML(active.sleepLocation || "Location not recorded")}
    </div>

    <div style="font-size:12px;margin-top:10px;">
      Press Wake Up when baby wakes.
    </div>
  `;

}


// ======================================================
// ADD LOG
// ======================================================

function openLogModal(type) {

  const allowed = [
    "milk",
    "pee",
    "poo",
    "sleep",
    "weight"
  ];

  if (!allowed.includes(type)) return;

  editingLogId = null;
  currentType = type;
  selectedPhoto = null;
  sleepMode = "manual";

  modalBackdrop.classList.remove("hidden");

  modalTitle.textContent =
    `Add ${capitalize(type)}`;

  logDateTime.value =
    toLocalDateTimeInput(new Date());

  remarks.value = "";

  dynamicFields.innerHTML = buildFields(type);

  setDateTimeLabel(type);

  setupPhotoControls();

  if (type === "sleep") {

    setupSleepForm();

  }

}


// ======================================================
// DATE FIELD LABEL
// ======================================================

function setDateTimeLabel(type) {

  const label = logDateTime.closest("label");

  if (!label) return;

  const textNode = [...label.childNodes].find(
    node =>
      node.nodeType === Node.TEXT_NODE &&
      node.textContent.trim()
  );

  const text = type === "sleep"
    ? "Sleep start date & time"
    : "Date & time";

  if (textNode) {
    textNode.textContent = text + " ";
  }

}


// ======================================================
// EDIT LOG
// ======================================================

function editLog(id) {

  const log = logs.find(item => item.id === id);

  if (!log) {

    alert("Unable to find this log.");

    return;

  }

  editingLogId = id;
  currentType = log.type;
  selectedPhoto = log.photo || null;
  sleepMode = "manual";

  modalBackdrop.classList.remove("hidden");

  modalTitle.textContent =
    `Edit ${capitalize(log.type)}`;

  logDateTime.value =
    toLocalDateTimeInput(new Date(log.date));

  remarks.value = log.remarks || "";

  dynamicFields.innerHTML =
    buildFields(log.type);

  setDateTimeLabel(log.type);

  setupPhotoControls();

  if (log.type === "milk") {

    setSelectValue("formulaBrand", log.formulaBrand);

    setInputValue("waterAmount", log.water);

    setInputValue("madeAmount", log.totalMade);

    setInputValue("drankAmount", log.babyDrank);

  }

  if (log.type === "poo") {

    setSelectValue("pooColor", log.color);

    setSelectValue("diaperVolume", log.volume);

    showExistingPhoto(log.photo);

  }

  if (log.type === "pee") {

    setSelectValue("urineColor", log.color);

    setSelectValue("diaperVolume", log.volume);

    showExistingPhoto(log.photo);

  }

  if (log.type === "sleep") {

    setSelectValue("sleepType", log.sleepType);

    setSelectValue("sleepLocation", log.sleepLocation);

    const endInput =
      document.getElementById("sleepEnd");

    if (log.sleepEnd) {

      endInput.value = toLocalDateTimeInput(
        new Date(log.sleepEnd)
      );

      endInput.required = true;

    } else {

      endInput.value = "";
      endInput.required = false;

      sleepMode = "start";

    }

    setupSleepForm();

  }

  if (log.type === "weight") {

    setInputValue("babyWeight", log.weight);

  }

}


// ======================================================
// FORM HELPERS
// ======================================================

function setInputValue(id, value) {

  const element = document.getElementById(id);

  if (element) {

    element.value = value ?? "";

  }

}

function setSelectValue(id, value) {

  const element = document.getElementById(id);

  if (!element) return;

  const selected = value ?? "";

  const exists = [...element.options].some(
    option => option.value === selected
  );

  if (!exists) {

    const option = document.createElement("option");

    option.value = selected;

    option.textContent =
      selected || "Not recorded";

    element.appendChild(option);

  }

  element.value = selected;

}

function showExistingPhoto(photo) {

  if (!safeImportPhoto(photo)) return;

  const preview =
    document.getElementById("photoPreview");

  const wrap =
    document.getElementById("photoPreviewWrap");

  if (preview && wrap) {

    preview.src = photo;

    wrap.classList.remove("hidden");

  }

}


// ======================================================
// CLOSE FORM
// ======================================================

function closeModal() {

  modalBackdrop.classList.add("hidden");

  currentType = null;
  selectedPhoto = null;
  editingLogId = null;
  sleepMode = "manual";

  dynamicFields.innerHTML = "";

  remarks.value = "";

  setDateTimeLabel(null);

}


// ======================================================
// FORM FIELDS
// ======================================================

function buildFields(type) {

  // MILK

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
              type="number"
              id="waterAmount"
              min="0"
              step="1"
              placeholder="90"
            />

          </label>

          <label>
            Total made (ml)

            <input
              type="number"
              id="madeAmount"
              min="0"
              step="1"
              placeholder="90"
            />

          </label>

        </div>

      </div>

      <div class="form-section">

        <label>
          Baby drank (ml)

          <input
            type="number"
            id="drankAmount"
            min="0"
            step="1"
            placeholder="90"
          />

        </label>

      </div>
    `;

  }


  // POO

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


  // PEE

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


  // SLEEP

  if (type === "sleep") {

    return `
      <div class="form-section">

        <label>
          Sleep type

          <select id="sleepType">
            <option value="">Not recorded</option>
            <option>Night Sleep</option>
            <option selected>Nap</option>
          </select>

        </label>

      </div>

      <div class="form-section">

        <label>
          Wake-up date & time

          <input
            type="datetime-local"
            id="sleepEnd"
            required
          />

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

      <div
        id="sleepDurationPreview"
        style="
          padding:14px;
          margin:10px 0;
          border:1px solid #b8a9d0;
          border-radius:12px;
          text-align:center;
        "
      >
        Sleep duration: —
      </div>
    `;

  }


  // WEIGHT

  if (type === "weight") {

    return `
      <div class="form-section">

        <label>
          Baby weight (kg)

          <input
            type="number"
            id="babyWeight"
            min="0.01"
            step="0.01"
            required
            placeholder="4.50"
          />

        </label>

      </div>
    `;

  }

  return "";

}


// ======================================================
// SLEEP FORM
// ======================================================

function setupSleepForm() {

  const endInput =
    document.getElementById("sleepEnd");

  if (!endInput) return;

  endInput.addEventListener(
    "input",
    updateSleepForm
  );

  updateSleepForm();

}

logDateTime.addEventListener("input", () => {

  if (currentType === "sleep") {

    updateSleepForm();

  }

});

function updateSleepForm() {

  const preview =
    document.getElementById("sleepDurationPreview");

  const endInput =
    document.getElementById("sleepEnd");

  if (!preview || !endInput) return;

  const start = new Date(logDateTime.value);

  if (Number.isNaN(start.getTime())) {

    preview.textContent =
      "Please enter a valid sleep start time.";

    return;

  }

  if (!endInput.value) {

    preview.textContent =
      sleepMode === "start"
        ? "Sleep start will be saved. Record Wake Up later."
        : "Sleep duration: —";

    return;

  }

  const end = new Date(endInput.value);

  if (
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {

    preview.textContent =
      "Wake-up time must be after sleep start.";

    return;

  }

  const minutes = Math.round(
    (end - start) / 60000
  );

  preview.textContent =
    "Sleep duration: " + durationText(minutes);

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
        type="file"
        id="cameraInput"
        accept="image/*"
        capture="environment"
        hidden
      />

      <input
        type="file"
        id="libraryInput"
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
          alt="Diaper photo preview"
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
        Photo is optional.
        Take a new photo or choose one from your phone.
      </p>

    </div>
  `;

}


// ======================================================
// PHOTO CONTROLS
// ======================================================

function setupPhotoControls() {

  if (
    currentType !== "poo" &&
    currentType !== "pee"
  ) return;

  const takeButton =
    document.getElementById("takePhotoButton");

  const chooseButton =
    document.getElementById("choosePhotoButton");

  const cameraInput =
    document.getElementById("cameraInput");

  const libraryInput =
    document.getElementById("libraryInput");

  const removeButton =
    document.getElementById("removePhotoButton");

  if (
    !takeButton ||
    !chooseButton ||
    !cameraInput ||
    !libraryInput ||
    !removeButton
  ) return;

  takeButton.addEventListener("click", () => {

    cameraInput.click();

  });

  chooseButton.addEventListener("click", () => {

    libraryInput.click();

  });

  cameraInput.addEventListener("change", event => {

    handlePhoto(event.target.files?.[0]);

  });

  libraryInput.addEventListener("change", event => {

    handlePhoto(event.target.files?.[0]);

  });

  removeButton.addEventListener("click", () => {

    selectedPhoto = null;

    const preview =
      document.getElementById("photoPreview");

    const wrap =
      document.getElementById("photoPreviewWrap");

    if (preview) preview.removeAttribute("src");

    if (wrap) wrap.classList.add("hidden");

    cameraInput.value = "";
    libraryInput.value = "";

  });

}


// ======================================================
// PHOTO PROCESSING
// ======================================================

async function handlePhoto(file) {

  if (!file) return;

  if (!file.type.startsWith("image/")) {

    alert("Please select an image.");

    return;

  }

  const originalPreview =
    document.getElementById("photoPreview");

  try {

    const compressed = await compressImage(file);

    const preview =
      document.getElementById("photoPreview");

    const wrap =
      document.getElementById("photoPreviewWrap");

    if (
      !preview ||
      preview !== originalPreview ||
      !wrap
    ) return;

    selectedPhoto = compressed;

    preview.src = selectedPhoto;

    wrap.classList.remove("hidden");

  } catch (error) {

    console.error("Unable to load photo:", error);

    alert(
      "Unable to load this photo. Please try another one."
    );

  }

}


// ======================================================
// PHOTO COMPRESSION
// ======================================================

function compressImage(file) {

  return new Promise((resolve, reject) => {

    const reader = new FileReader();

    reader.onerror = reject;

    reader.onload = () => {

      const image = new Image();

      image.onerror = reject;

      image.onload = () => {

        try {

          const maxDimension = 1200;

          let width = image.width;

          let height = image.height;

          if (
            width > maxDimension ||
            height > maxDimension
          ) {

            const scale = Math.min(
              maxDimension / width,
              maxDimension / height
            );

            width = Math.round(width * scale);

            height = Math.round(height * scale);

          }

          const canvas =
            document.createElement("canvas");

          canvas.width = width;

          canvas.height = height;

          const context = canvas.getContext("2d");

          if (!context) {

            throw new Error("Canvas unavailable.");

          }

          context.drawImage(
            image,
            0,
            0,
            width,
            height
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
// SAVE / UPDATE LOG
// ======================================================

function saveCurrentLog() {

  if (!currentType) return;

  const chosenDate = new Date(logDateTime.value);

  if (Number.isNaN(chosenDate.getTime())) {

    alert("Please enter a valid date and time.");

    return;

  }

  const log = {

    id: editingLogId || generateID(),

    type: currentType,

    date: chosenDate.toISOString(),

    remarks: remarks.value.trim()

  };


  // MILK

  if (currentType === "milk") {

    log.formulaBrand =
      document.getElementById("formulaBrand").value;

    log.water = numberValue("waterAmount");

    log.totalMade = numberValue("madeAmount");

    log.babyDrank = numberValue("drankAmount");

    if (
      log.totalMade === null &&
      log.babyDrank === null
    ) {

      alert(
        "Please enter the amount made or the amount baby drank."
      );

      return;

    }

    if (
      log.totalMade !== null &&
      log.babyDrank !== null
    ) {

      if (log.babyDrank > log.totalMade) {

        alert(
          "Amount drank cannot exceed the total amount made."
        );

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

    log.color =
      document.getElementById("pooColor").value;

    log.volume =
      document.getElementById("diaperVolume").value;

    log.photo = selectedPhoto;

  }


  // PEE

  if (currentType === "pee") {

    log.color =
      document.getElementById("urineColor").value;

    log.volume =
      document.getElementById("diaperVolume").value;

    log.photo = selectedPhoto;

  }


  // SLEEP

  if (currentType === "sleep") {

    const sleepEndElement =
      document.getElementById("sleepEnd");

    log.sleepType =
      document.getElementById("sleepType").value;

    log.sleepLocation =
      document.getElementById("sleepLocation").value;

    if (chosenDate.getTime() > Date.now()) {

      alert("Sleep start cannot be in the future.");

      return;

    }

    if (!sleepEndElement.value) {

      if (sleepMode !== "start") {

        alert("Please enter wake-up time.");

        return;

      }

      const active = logs.find(item =>
        item.type === "sleep" &&
        !item.sleepEnd &&
        item.id !== editingLogId
      );

      if (active) {

        alert(
          "An unfinished sleep session already exists."
        );

        return;

      }

      log.sleepEnd = null;

      log.sleepMinutes = null;

    } else {

      const endDate =
        new Date(sleepEndElement.value);

      if (
        Number.isNaN(endDate.getTime()) ||
        endDate <= chosenDate
      ) {

        alert(
          "Wake-up time must be after sleep start."
        );

        return;

      }

      if (endDate.getTime() > Date.now()) {

        alert("Wake-up time cannot be in the future.");

        return;

      }

      log.sleepEnd = endDate.toISOString();

      log.sleepMinutes = Math.round(
        (endDate - chosenDate) / 60000
      );

    }

    if (hasSleepOverlap(log, editingLogId)) {

      alert(
        "This sleep period overlaps another sleep record. " +
        "Please check the existing records."
      );

      return;

    }

  }


  // WEIGHT

  if (currentType === "weight") {

    log.weight = numberValue("babyWeight");

    if (
      log.weight === null ||
      log.weight <= 0
    ) {

      alert("Please enter a valid weight.");

      return;

    }

  }


  // UPDATE EXISTING OR ADD NEW

  const nextLogs = [...logs];

  if (editingLogId) {

    const index = nextLogs.findIndex(
      item => item.id === editingLogId
    );

    if (index !== -1) {

      nextLogs[index] = log;

    } else {

      alert("This record no longer exists.");

      return;

    }

  } else {

    nextLogs.push(log);

  }

  if (commitLogs(nextLogs)) {

    closeModal();

  }

}


// ======================================================
// SLEEP OVERLAP VALIDATION
// ======================================================

function hasSleepOverlap(
  candidate,
  excludedId = null,
  source = logs
) {

  const start =
    new Date(candidate.date).getTime();

  const end = candidate.sleepEnd
    ? new Date(candidate.sleepEnd).getTime()
    : Infinity;

  return source.some(log => {

    if (
      log.type !== "sleep" ||
      log.id === excludedId
    ) return false;

    const otherStart =
      new Date(log.date).getTime();

    const otherEnd = log.sleepEnd
      ? new Date(log.sleepEnd).getTime()
      : Infinity;

    return start < otherEnd &&
      end > otherStart;

  });

}


// ======================================================
// SORT LOGS
// ======================================================

function sortLogsNewestFirst() {

  logs.sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

}


// ======================================================
// NUMBER INPUT
// ======================================================

function numberValue(id) {

  const element = document.getElementById(id);

  if (!element || element.value === "") {

    return null;

  }

  const value = Number(element.value);

  if (!Number.isFinite(value) || value < 0) {

    return null;

  }

  return value;

}


// ======================================================
// RENDER EVERYTHING
// ======================================================

function renderAll() {

  sortLogsNewestFirst();

  renderHistory();

  renderSummary();

  renderSleepTracker();

}


// ======================================================
// BUILD HISTORY EVENTS
// ======================================================

function buildHistoryEvents() {

  const events = [];

  for (const log of logs) {

    events.push({

      log,

      eventType: log.type,

      eventDate: log.date

    });

    if (
      log.type === "sleep" &&
      log.sleepEnd
    ) {

      events.push({

        log,

        eventType: "wake",

        eventDate: log.sleepEnd

      });

    }

  }

  return events.sort(
    (a, b) =>
      new Date(b.eventDate) -
      new Date(a.eventDate)
  );

}


// ======================================================
// HISTORY
// ======================================================

function renderHistory() {

  const container =
    document.getElementById("historyList");

  container.innerHTML = "";

  const events = buildHistoryEvents();

  if (!events.length) {

    container.innerHTML = `
      <div class="empty-state">

        <div style="font-size:34px;">
          🗓️
        </div>

        <p>
          <strong>No logs yet</strong>
        </p>

        <p>
          Your milk, pee, poo, sleep,
          wake-up and weight logs
          will appear here.
        </p>

      </div>
    `;

    return;

  }

  events.forEach(event => {

    const log = event.log;

    const isWake = event.eventType === "wake";

    const row = document.createElement("div");

    row.className = "history-row";

    const photo = safeImportPhoto(log.photo);

    const title = isWake
      ? "Wake Up"
      : capitalize(log.type);

    const detail = isWake
      ? `
        Slept ${durationText(log.sleepMinutes)}
        ·
        ${escapeHTML(log.sleepType || "Sleep")}

        <div style="margin-top:4px;">
          Fell asleep:
          ${escapeHTML(formatDateTime(log.date))}
        </div>
      `
      : historyDetail(log);

    row.innerHTML = `
      <div class="history-icon">
        ${iconForType(event.eventType)}
      </div>

      <div>

        <div class="history-title-row">

          <span class="history-title">
            ${escapeHTML(title)}
          </span>

          <span class="history-time">
            ${escapeHTML(formatDateTime(event.eventDate))}
          </span>

        </div>

        <div class="history-detail">
          ${detail}
        </div>

        ${
          photo && !isWake
            ? `
              <img
                src="${escapeHTML(photo)}"
                class="history-photo"
                alt="${escapeHTML(log.type)} photo"
                loading="lazy"
              />
            `
            : ""
        }

        ${
          log.remarks && !isWake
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
          class="edit-log"
          aria-label="Edit log"
          title="Edit"
        >
          ✏️
        </button>

        <button
          class="delete-log"
          aria-label="Delete log"
          title="Delete"
        >
          🗑️
        </button>

      </div>
    `;

    row.querySelector(".edit-log")
      .addEventListener("click", () => {

        editLog(log.id);

      });

    row.querySelector(".delete-log")
      .addEventListener("click", () => {

        deleteLog(log.id);

      });

    container.appendChild(row);

  });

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

  if (
    log.type === "poo" ||
    log.type === "pee"
  ) {

    return `
      Colour: ${escapeHTML(log.color || "—")}

      · Volume: ${escapeHTML(log.volume || "—")}
    `;

  }

  if (log.type === "sleep") {

    return `
      ${escapeHTML(log.sleepType || "Sleep")}

      · ${escapeHTML(log.sleepLocation || "—")}

      <div style="margin-top:4px;">
        ${
          log.sleepEnd
            ? "Wake up: " +
              escapeHTML(formatDateTime(log.sleepEnd))
            : "🌙 Sleep in progress"
        }
      </div>

      ${
        log.sleepEnd
          ? `
            <div style="margin-top:4px;">
              Duration:
              ${durationText(log.sleepMinutes)}
            </div>
          `
          : ""
      }
    `;

  }

  if (log.type === "weight") {

    return `
      ${displayNumber(log.weight)} kg
    `;

  }

  return "";

}


// ======================================================
// DAILY SLEEP CALCULATION
// Supports overnight sleep and ongoing sleep
// ======================================================

function getDailySleepMinutes(day = new Date()) {

  const dayStart = new Date(day);

  dayStart.setHours(0, 0, 0, 0);

  const dayEnd = new Date(dayStart);

  dayEnd.setDate(dayEnd.getDate() + 1);

  const now = Date.now();

  const intervals = [];

  for (const log of logs) {

    if (log.type !== "sleep") continue;

    const start = new Date(log.date).getTime();

    const end = log.sleepEnd
      ? new Date(log.sleepEnd).getTime()
      : now;

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start
    ) continue;

    const overlapStart = Math.max(
      start,
      dayStart.getTime()
    );

    const overlapEnd = Math.min(
      end,
      dayEnd.getTime(),
      now
    );

    if (overlapEnd > overlapStart) {

      intervals.push([
        overlapStart,
        overlapEnd
      ]);

    }

  }

  // Merge overlapping intervals to avoid double counting.

  intervals.sort((a, b) => a[0] - b[0]);

  const merged = [];

  for (const interval of intervals) {

    const last = merged[merged.length - 1];

    if (last && interval[0] <= last[1]) {

      last[1] = Math.max(
        last[1],
        interval[1]
      );

    } else {

      merged.push([...interval]);

    }

  }

  const totalMilliseconds = merged.reduce(
    (sum, interval) =>
      sum + interval[1] - interval[0],
    0
  );

  return Math.floor(
    totalMilliseconds / 60000
  );

}


// ======================================================
// TODAY SUMMARY
// ======================================================

function renderSummary() {

  const todayLogs = logs.filter(
    log => isToday(log.date)
  );

  const milkLogs = todayLogs.filter(
    log => log.type === "milk"
  );

  const peeLogs = todayLogs.filter(
    log => log.type === "pee"
  );

  const pooLogs = todayLogs.filter(
    log => log.type === "poo"
  );

  const totalMilk = milkLogs.reduce(
    (sum, log) =>
      sum + (safeImportNumber(log.babyDrank) ?? 0),
    0
  );

  const unknownMilk = milkLogs.some(
    log => safeImportNumber(log.babyDrank) === null
  );

  const totalSleep = getDailySleepMinutes();

  const latestWeight = [...logs]
    .sort(
      (a, b) =>
        new Date(b.date) - new Date(a.date)
    )
    .find(log => log.type === "weight");

  document.getElementById("summaryMilkFeeds")
    .textContent = milkLogs.length;

  document.getElementById("summaryMilkAmount")
    .textContent =
      `${displayNumber(totalMilk)} ml${unknownMilk ? "+" : ""}`;

  document.getElementById("summaryPee")
    .textContent = peeLogs.length;

  document.getElementById("summaryPoo")
    .textContent = pooLogs.length;

  document.getElementById("summarySleep")
    .textContent = durationText(totalSleep);

  document.getElementById("summaryWeight")
    .textContent = latestWeight
      ? `${displayNumber(latestWeight.weight)} kg`
      : "—";

}


// ======================================================
// DELETE ONE LOG
// ======================================================

function deleteLog(id) {

  const log = logs.find(item => item.id === id);

  if (!log) return;

  const message = log.type === "sleep"
    ? "Delete this entire sleep session?\n\n" +
      "Both sleep and wake-up history entries will be removed."
    : `Delete this ${capitalize(log.type)} log?`;

  if (!confirm(message)) return;

  const nextLogs = logs.filter(
    item => item.id !== id
  );

  commitLogs(nextLogs);

}


// ======================================================
// JSON BACKUP
// Includes ongoing sleep sessions and photos
// ======================================================

async function exportBackup() {

  if (!logs.length) {

    alert("No logs to export.");

    return;

  }

  const backup = {

    version: 4,

    exportedAt: new Date().toISOString(),

    logs

  };

  const jsonText = JSON.stringify(
    backup,
    null,
    2
  );

  const fileName =
    `AbigaleLog-Backup-${dateFileName()}.json`;

  await shareOrDownloadTextFile(

    jsonText,

    fileName,

    "application/json",

    "AbigaleLog JSON Backup"

  );

}


// ======================================================
// CSV EXPORT
// ======================================================

async function exportCSV() {

  if (!logs.length) {

    alert("No logs to export.");

    return;

  }

  const sortedLogs = [...logs].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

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
    "Has Photo",
    "Sleep Status"

  ];

  const rows = sortedLogs.map(log => {

    const date = new Date(log.date);

    return [

      log.id || "",
      log.type || "",
      date.toLocaleDateString(),
      date.toLocaleTimeString(),
      log.date || "",
      log.formulaBrand || "",
      log.water ?? "",
      log.totalMade ?? "",
      log.babyDrank ?? "",
      log.leftover ?? "",
      log.color || "",
      log.volume || "",
      log.sleepType || "",

      log.sleepEnd
        ? new Date(log.sleepEnd).toLocaleString()
        : "",

      log.sleepMinutes ?? "",
      log.sleepLocation || "",
      log.weight ?? "",
      log.remarks || "",
      log.photo ? "Yes" : "No",

      log.type === "sleep"
        ? log.sleepEnd
          ? "Completed"
          : "In Progress"
        : ""

    ];

  });

  const csvContent = [headers, ...rows]

    .map(row =>
      row.map(value => csvEscape(value)).join(",")
    )

    .join("\r\n");

  const fileName =
    `AbigaleLog-${dateFileName()}.csv`;

  await shareOrDownloadTextFile(

    "\uFEFF" + csvContent,

    fileName,

    "text/csv;charset=utf-8",

    "AbigaleLog CSV"

  );

}


// ======================================================
// iPHONE SHARE / DESKTOP DOWNLOAD
// ======================================================

async function shareOrDownloadTextFile(

  content,
  fileName,
  mimeType,
  shareTitle

) {

  try {

    const file = new File(
      [content],
      fileName,
      { type: mimeType }
    );

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {

      await navigator.share({

        title: shareTitle,

        files: [file]

      });

      return;

    }

  } catch (error) {

    if (error.name === "AbortError") return;

    console.error("File share failed:", error);

  }

  const blob = new Blob(
    [content],
    { type: mimeType }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = fileName;

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {

    URL.revokeObjectURL(url);

  }, 60000);

}


// ======================================================
// CSV ESCAPE
// ======================================================

function csvEscape(value) {

  let text = String(value ?? "");

  if (
    typeof value === "string" &&
    /^[\s]*[=+\-@]/.test(text)
  ) {

    text = "'" + text;

  }

  if (
    text.includes(",") ||
    text.includes('"') ||
    text.includes("\n") ||
    text.includes("\r")
  ) {

    return `"${text.replaceAll('"', '""')}"`;

  }

  return text;

}


// ======================================================
// SAFE JSON IMPORT
// Merge existing records
// Supports unfinished sleep sessions
// ======================================================

async function importBackup(event) {

  const input = event.target;

  const file = input.files?.[0];

  if (!file) return;

  try {

    const data = JSON.parse(await file.text());

    const importedLogs = Array.isArray(data)
      ? data
      : data?.logs;

    if (!Array.isArray(importedLogs)) {

      throw new Error("Invalid JSON backup format.");

    }

    const existingCount = logs.length;

    const mergedLogs = [...logs];

    const existingIds = new Set(
      logs.map(log => log.id)
    );

    const existingKeys = new Set(
      logs.map(log => duplicateKey(log))
    );

    let added = 0;
    let updated = 0;
    let duplicates = 0;
    let invalid = 0;
    let conflicts = 0;

    for (const rawLog of importedLogs) {

      const log = validateImportedLog(rawLog);

      if (!log) {

        invalid++;

        continue;

      }

      const key = duplicateKey(log);

      const existingIndex = mergedLogs.findIndex(
        item =>
          item.id === log.id ||
          duplicateKey(item) === key
      );

      if (existingIndex !== -1) {

        const existing = mergedLogs[existingIndex];

        // Complete an unfinished sleep session
        // using a matching completed backup.

        if (
          existing.type === "sleep" &&
          log.type === "sleep" &&
          existing.id === log.id &&
          existing.date === log.date &&
          !existing.sleepEnd &&
          log.sleepEnd
        ) {

          const completed = {

            ...existing,

            sleepEnd: log.sleepEnd,

            sleepMinutes: log.sleepMinutes

          };

          if (
            hasSleepOverlap(
              completed,
              existing.id,
              mergedLogs
            )
          ) {

            conflicts++;

            continue;

          }

          mergedLogs[existingIndex] = completed;

          updated++;

          continue;

        }

        duplicates++;

        continue;

      }

      if (
        existingIds.has(log.id) ||
        existingKeys.has(key)
      ) {

        duplicates++;

        continue;

      }

      if (log.type === "sleep") {

        if (hasSleepOverlap(log, null, mergedLogs)) {

          conflicts++;

          continue;

        }

      }

      mergedLogs.push(log);

      existingIds.add(log.id);

      existingKeys.add(key);

      added++;

    }

    if (added === 0 && updated === 0) {

      alert(

        "NO NEW RECORDS\n\n" +

        `Existing records: ${existingCount}\n` +

        `Duplicates skipped: ${duplicates}\n` +

        `Invalid records: ${invalid}\n` +

        `Sleep conflicts: ${conflicts}\n\n` +

        "Your existing records are unchanged."

      );

      return;

    }

    const confirmed = confirm(

      "IMPORT PREVIEW\n\n" +

      `Existing records: ${existingCount}\n` +

      `New records: ${added}\n` +

      `Sleep sessions completed: ${updated}\n` +

      `Duplicates skipped: ${duplicates}\n` +

      `Invalid records: ${invalid}\n` +

      `Sleep conflicts: ${conflicts}\n` +

      `Total after import: ${mergedLogs.length}\n\n` +

      "Existing records will NOT be deleted.\n\n" +

      "Proceed with import?"

    );

    if (!confirmed) return;

    if (!commitLogs(mergedLogs)) return;

    alert(

      "IMPORT SUCCESSFUL\n\n" +

      `New records added: ${added}\n` +

      `Sleep sessions completed: ${updated}\n` +

      `Duplicates skipped: ${duplicates}\n` +

      `Invalid records skipped: ${invalid}\n` +

      `Sleep conflicts skipped: ${conflicts}\n` +

      `Total records: ${logs.length}`

    );

  } catch (error) {

    console.error("Import error:", error);

    alert(

      "Unable to import this file.\n\n" +

      "Please check the JSON backup format."

    );

  } finally {

    input.value = "";

  }

}


// ======================================================
// DUPLICATE DETECTION
// ======================================================

function duplicateKey(log) {

  const date = new Date(log.date);

  const minute = Math.floor(
    date.getTime() / 60000
  );

  return `${log.type}|${minute}`;

}


// ======================================================
// VALIDATE IMPORTED RECORD
// ======================================================

function validateImportedLog(raw) {

  if (
    !raw ||
    typeof raw !== "object" ||
    Array.isArray(raw)
  ) return null;

  const allowedTypes = [

    "milk",
    "pee",
    "poo",
    "sleep",
    "weight"

  ];

  if (!allowedTypes.includes(raw.type)) {

    return null;

  }

  const date = parseImportDate(raw.date);

  if (!date) return null;

  const log = {

    id:
      typeof raw.id === "string" &&
      /^[a-zA-Z0-9._-]{1,128}$/.test(raw.id)
        ? raw.id
        : generateID(),

    type: raw.type,

    date: date.toISOString(),

    remarks: safeImportText(raw.remarks)

  };


  // MILK VALIDATION

  if (raw.type === "milk") {

    const numericFields = [

      "water",
      "totalMade",
      "babyDrank",
      "leftover"

    ];

    for (const field of numericFields) {

      if (
        raw[field] !== null &&
        raw[field] !== undefined &&
        raw[field] !== "" &&
        safeImportNumber(raw[field]) === null
      ) {

        return null;

      }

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


  // PEE / POO VALIDATION

  if (
    raw.type === "pee" ||
    raw.type === "poo"
  ) {

    log.color =
      safeImportText(raw.color);

    log.volume =
      safeImportText(raw.volume);

    log.photo =
      safeImportPhoto(raw.photo);

    if (raw.photo && !log.photo) {

      return null;

    }

  }


  // SLEEP VALIDATION

  if (raw.type === "sleep") {

    if (date.getTime() > Date.now()) {

      return null;

    }

    log.sleepType =
      safeImportText(raw.sleepType);

    log.sleepLocation =
      safeImportText(raw.sleepLocation);

    if (raw.sleepEnd === null) {

      if (
        raw.sleepMinutes !== null &&
        raw.sleepMinutes !== undefined
      ) {

        return null;

      }

      log.sleepEnd = null;

      log.sleepMinutes = null;

    } else {

      const sleepEnd =
        parseImportDate(raw.sleepEnd);

      if (
        !sleepEnd ||
        sleepEnd <= date ||
        sleepEnd.getTime() > Date.now()
      ) {

        return null;

      }

      log.sleepEnd = sleepEnd.toISOString();

      log.sleepMinutes = Math.round(
        (sleepEnd - date) / 60000
      );

    }

  }


  // WEIGHT VALIDATION

  if (raw.type === "weight") {

    log.weight = safeImportNumber(raw.weight);

    if (
      log.weight === null ||
      log.weight <= 0
    ) {

      return null;

    }

  }

  return log;

}


// ======================================================
// IMPORT DATE VALIDATION
// ======================================================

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

  const daysInMonth = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  if (day < 1 || day > daysInMonth) {

    return null;

  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {

    return null;

  }

  return date;

}


// ======================================================
// SAFE IMPORT TEXT
// ======================================================

function safeImportText(value) {

  return typeof value === "string"
    ? value.trim()
    : "";

}


// ======================================================
// SAFE IMPORT NUMBER
// ======================================================

function safeImportNumber(value) {

  if (
    value === null ||
    value === undefined ||
    value === "" ||
    (
      typeof value !== "number" &&
      typeof value !== "string"
    )
  ) return null;

  if (
    typeof value === "string" &&
    value.trim() === ""
  ) return null;

  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    number < 0
  ) return null;

  return number;

}


// ======================================================
// SAFE IMPORT PHOTO
// ======================================================

function safeImportPhoto(value) {

  if (
    typeof value === "string" &&
    /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  ) {

    return value;

  }

  return null;

}


// ======================================================
// DATE HELPERS
// ======================================================

function isToday(dateString) {

  const date = new Date(dateString);

  const today = new Date();

  return (

    date.getFullYear() === today.getFullYear() &&

    date.getMonth() === today.getMonth() &&

    date.getDate() === today.getDate()

  );

}


// ======================================================
// DURATION
// ======================================================

function durationText(minutes) {

  const value = safeImportNumber(minutes);

  if (value === null) return "—";

  const safeMinutes = Math.round(value);

  const hours = Math.floor(safeMinutes / 60);

  const remainder = safeMinutes % 60;

  return `${hours}h ${remainder}m`;

}


// ======================================================
// DISPLAY NUMBER
// ======================================================

function displayNumber(value) {

  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {

    return "—";

  }

  return Number(value).toLocaleString(

    undefined,

    {
      maximumFractionDigits: 2
    }

  );

}


// ======================================================
// ICON
// ======================================================

function iconForType(type) {

  const icons = {

    milk: "🍼",

    poo: "💩",

    pee: "💧",

    sleep: "🌙",

    wake: "☀️",

    weight: "⚖️"

  };

  return Object.prototype.hasOwnProperty.call(
    icons,
    type
  )
    ? icons[type]
    : "•";

}


// ======================================================
// CAPITALIZE
// ======================================================

function capitalize(value) {

  if (
    !value ||
    typeof value !== "string"
  ) return "";

  return (

    value.charAt(0).toUpperCase() +

    value.slice(1)

  );

}


// ======================================================
// DATE/TIME DISPLAY
// ======================================================

function formatDateTime(value) {

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {

    return "Invalid date";

  }

  return date.toLocaleString(

    undefined,

    {

      day: "numeric",

      month: "short",

      year: "numeric",

      hour: "2-digit",

      minute: "2-digit",

      hour12: false

    }

  );

}


// ======================================================
// CONVERT DATE TO datetime-local
// ======================================================

function toLocalDateTimeInput(date) {

  if (Number.isNaN(date.getTime())) {

    return "";

  }

  const offset = date.getTimezoneOffset();

  const local = new Date(

    date.getTime() -

    offset * 60 * 1000

  );

  return local.toISOString().slice(0, 16);

}


// ======================================================
// EXPORT DATE
// ======================================================

function dateFileName() {

  return toLocalDateTimeInput(
    new Date()
  ).slice(0, 10);

}


// ======================================================
// GENERATE ID
// ======================================================

function generateID() {

  if (globalThis.crypto?.randomUUID) {

    return globalThis.crypto.randomUUID();

  }

  return `${Date.now()}-${Math.random()}`;

}


// ======================================================
// HTML SAFETY
// ======================================================

function escapeHTML(value) {

  return String(value ?? "")

    .replaceAll("&", "&amp;")

    .replaceAll("<", "&lt;")

    .replaceAll(">", "&gt;")

    .replaceAll('"', "&quot;")

    .replaceAll("'", "&#039;");

}


// ======================================================
// REFRESH SLEEP TRACKER
// ======================================================

setInterval(() => {

  if (!document.hidden && getActiveSleep()) {

    renderSleepTracker();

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

      renderSleepTracker();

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

installSleepTracker();

renderAll();
