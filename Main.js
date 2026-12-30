
const STORAGE_KEY = "abigalelog_logs_v4";

let logs = loadLogs();
let currentType = null;
let selectedPhoto = null;
let editingLogId = null;

const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const dynamicFields = document.getElementById("dynamicFields");
const logForm = document.getElementById("logForm");
const logDateTime = document.getElementById("logDateTime");
const remarks = document.getElementById("remarks");


// ======================================================
// BUTTON LISTENERS
// ======================================================

document.querySelectorAll(".log-card").forEach(button => {
  button.addEventListener("click", () => {
    openLogModal(button.dataset.type);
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

      if (data) {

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
    }

    return [];

  } catch (error) {

    console.error("Unable to load logs:", error);

    alert(
      "Unable to read existing records. " +
      "Please back up or recover your data before making changes."
    );

    return [];
  }
}


// ======================================================
// SAFE STORAGE COMMIT
// ======================================================

function commitLogs(nextLogs) {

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

      // Protect against changes from another browser tab.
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
          "Please refresh the page and try again."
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
// ADD LOG
// ======================================================

function openLogModal(type) {

  editingLogId = null;
  currentType = type;
  selectedPhoto = null;

  modalBackdrop.classList.remove("hidden");

  modalTitle.textContent = `Add ${capitalize(type)}`;

  logDateTime.value = toLocalDateTimeInput(new Date());

  remarks.value = "";

  dynamicFields.innerHTML = buildFields(type);

  setupPhotoControls();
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

  modalBackdrop.classList.remove("hidden");

  modalTitle.textContent = `Edit ${capitalize(log.type)}`;

  logDateTime.value = toLocalDateTimeInput(
    new Date(log.date)
  );

  remarks.value = log.remarks || "";

  dynamicFields.innerHTML = buildFields(log.type);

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

    if (log.sleepEnd) {

      setInputValue(
        "sleepEnd",
        toLocalDateTimeInput(new Date(log.sleepEnd))
      );
    }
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
    option.textContent = selected || "Not recorded";

    element.appendChild(option);
  }

  element.value = selected;
}


function showExistingPhoto(photo) {

  if (!photo) return;

  const preview = document.getElementById("photoPreview");

  const wrap = document.getElementById("photoPreviewWrap");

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

  dynamicFields.innerHTML = "";

  remarks.value = "";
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
          </select>

        </label>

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

    if (!sleepEndElement.value) {

      alert("Please enter wake-up time.");

      return;
    }

    const endDate = new Date(sleepEndElement.value);

    if (
      Number.isNaN(endDate.getTime()) ||
      endDate <= chosenDate
    ) {

      alert(
        "Wake-up time must be after sleep start."
      );

      return;
    }

    log.sleepType =
      document.getElementById("sleepType").value;

    log.sleepEnd = endDate.toISOString();

    log.sleepLocation =
      document.getElementById("sleepLocation").value;

    log.sleepMinutes = Math.round(
      (endDate - chosenDate) / 60000
    );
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
}


// ======================================================
// HISTORY
// ======================================================

function renderHistory() {

  const container =
    document.getElementById("historyList");

  container.innerHTML = "";

  const sortedLogs = [...logs].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  if (!sortedLogs.length) {

    container.innerHTML = `
      <div class="empty-state">

        <div style="font-size:34px;">
          🗓️
        </div>

        <p>
          <strong>No logs yet</strong>
        </p>

        <p>
          Your milk, pee, poo,
          sleep and weight logs
          will appear here.
        </p>

      </div>
    `;

    return;
  }

  sortedLogs.forEach(log => {

    const row = document.createElement("div");

    row.className = "history-row";

    const photo = safeImportPhoto(log.photo);

    row.innerHTML = `
      <div class="history-icon">
        ${iconForType(log.type)}
      </div>

      <div>

        <div class="history-title-row">

          <span class="history-title">
            ${escapeHTML(capitalize(log.type))}
          </span>

          <span class="history-time">
            ${escapeHTML(formatDateTime(log.date))}
          </span>

        </div>

        <div class="history-detail">
          ${historyDetail(log)}
        </div>

        ${
          photo
            ? `
              <img
                src="${escapeHTML(photo)}"
                class="history-photo"
                alt="${escapeHTML(log.type)} photo"
              />
            `
            : ""
        }

        ${
          log.remarks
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

      · ${durationText(log.sleepMinutes)}

      · ${escapeHTML(log.sleepLocation || "—")}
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

  const sleepLogs = todayLogs.filter(
    log => log.type === "sleep"
  );

  const totalMilk = milkLogs.reduce(
    (sum, log) =>
      sum + (safeImportNumber(log.babyDrank) ?? 0),
    0
  );

  const unknownMilk = milkLogs.some(
    log => safeImportNumber(log.babyDrank) === null
  );

  const totalSleep = sleepLogs.reduce(
    (sum, log) =>
      sum + (safeImportNumber(log.sleepMinutes) ?? 0),
    0
  );

  const latestWeight = [...logs]
    .sort(
      (a, b) => new Date(b.date) - new Date(a.date)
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

  const confirmed = confirm(
    `Delete this ${capitalize(log.type)} log?`
  );

  if (!confirmed) return;

  const nextLogs = logs.filter(
    item => item.id !== id
  );

  commitLogs(nextLogs);
}


// ======================================================
// JSON BACKUP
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
    "Has Photo"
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
      log.photo ? "Yes" : "No"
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

  // Prevent spreadsheet formula injection.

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
// NEW: MERGE INSTEAD OF REPLACE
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
    let duplicates = 0;
    let invalid = 0;

    for (const rawLog of importedLogs) {

      const log = validateImportedLog(rawLog);

      if (!log) {

        invalid++;

        continue;
      }

      const key = duplicateKey(log);

      if (
        existingIds.has(log.id) ||
        existingKeys.has(key)
      ) {

        duplicates++;

        continue;
      }

      mergedLogs.push(log);

      existingIds.add(log.id);
      existingKeys.add(key);

      added++;
    }

    if (added === 0) {

      alert(

        "NO NEW RECORDS\n\n" +

        `Existing records: ${existingCount}\n` +

        `Duplicates skipped: ${duplicates}\n` +

        `Invalid records: ${invalid}\n\n` +

        "Your existing records are unchanged."
      );

      return;
    }

    const confirmed = confirm(

      "IMPORT PREVIEW\n\n" +

      `Existing records: ${existingCount}\n` +

      `New records: ${added}\n` +

      `Duplicates skipped: ${duplicates}\n` +

      `Invalid records: ${invalid}\n` +

      `Total after import: ${mergedLogs.length}\n\n` +

      "Existing records will NOT be deleted.\n\n" +

      "Proceed with import?"
    );

    if (!confirmed) return;

    if (!commitLogs(mergedLogs)) return;

    alert(

      "IMPORT SUCCESSFUL\n\n" +

      `New records added: ${added}\n` +

      `Duplicates skipped: ${duplicates}\n` +

      `Invalid records skipped: ${invalid}\n` +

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
// NEW: ACTIVITY TYPE + DATE/TIME MINUTE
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

    const sleepEnd = parseImportDate(raw.sleepEnd);

    if (!sleepEnd || sleepEnd <= date) {

      return null;
    }

    log.sleepType =
      safeImportText(raw.sleepType);

    log.sleepLocation =
      safeImportText(raw.sleepLocation);

    log.sleepEnd = sleepEnd.toISOString();

    log.sleepMinutes = Math.round(
      (sleepEnd - date) / 60000
    );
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
// REQUIRE EXPLICIT TIMEZONE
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
// NEW: UNKNOWN VALUES ARE NOT ZERO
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
// START APP
// ======================================================

renderAll();
