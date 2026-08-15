const STORAGE_KEY = "abigalelog_logs_v4";

let logs = loadLogs();

let currentType = null;
let selectedPhoto = null;
let editingLogId = null;

const modalBackdrop =
  document.getElementById("modalBackdrop");

const modalTitle =
  document.getElementById("modalTitle");

const dynamicFields =
  document.getElementById("dynamicFields");

const logForm =
  document.getElementById("logForm");

const logDateTime =
  document.getElementById("logDateTime");

const remarks =
  document.getElementById("remarks");


// ======================================================
// BUTTON LISTENERS
// ======================================================

document
  .querySelectorAll(".log-card")
  .forEach(button => {

    button.addEventListener("click", () => {
      openLogModal(button.dataset.type);
    });

  });


document
  .getElementById("closeModalButton")
  .addEventListener("click", closeModal);


document
  .getElementById("cancelButton")
  .addEventListener("click", closeModal);


document
  .getElementById("clearAllButton")
  .addEventListener("click", () => {

    if (!logs.length) {
      return;
    }

    const confirmed =
      confirm(
        "Delete all baby logs? This cannot be undone."
      );

    if (!confirmed) {
      return;
    }

    logs = [];

    saveLogs();

    renderAll();
  });


document
  .getElementById("exportButton")
  .addEventListener(
    "click",
    exportBackup
  );


document
  .getElementById("backupButton")
  .addEventListener(
    "click",
    exportBackup
  );


const csvButton =
  document.getElementById(
    "exportCsvButton"
  );

if (csvButton) {

  csvButton.addEventListener(
    "click",
    exportCSV
  );

}


document
  .getElementById("importInput")
  .addEventListener(
    "change",
    importBackup
  );


logForm.addEventListener(
  "submit",
  event => {

    event.preventDefault();

    saveCurrentLog();

  }
);


// ======================================================
// STORAGE
// ======================================================

function loadLogs() {

  try {

    const current =
      localStorage.getItem(
        STORAGE_KEY
      );

    if (current) {

      return (
        JSON.parse(current) || []
      );

    }


    // Import data automatically
    // from previous versions

    const olderKeys = [
      "abigalelog_logs_v3",
      "abigalelog_logs_v2",
      "abigalelog_logs_v1"
    ];


    for (const key of olderKeys) {

      const data =
        localStorage.getItem(key);

      if (data) {

        const parsed =
          JSON.parse(data) || [];

        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(parsed)
        );

        return parsed;

      }

    }

    return [];

  } catch (error) {

    console.error(
      "Unable to load logs:",
      error
    );

    return [];

  }

}


function saveLogs() {

  try {

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(logs)
    );

  } catch (error) {

    console.error(
      "Unable to save logs:",
      error
    );

    alert(
      "Unable to save. Browser storage may be full. Photos can use quite a lot of storage."
    );

  }

}


// ======================================================
// ADD LOG
// ======================================================

function openLogModal(type) {

  editingLogId = null;

  currentType = type;

  selectedPhoto = null;


  modalBackdrop
    .classList
    .remove("hidden");


  modalTitle.textContent =
    `Add ${capitalize(type)}`;


  logDateTime.value =
    toLocalDateTimeInput(
      new Date()
    );


  remarks.value = "";


  dynamicFields.innerHTML =
    buildFields(type);


  setupPhotoControls();

}


// ======================================================
// EDIT LOG
// ======================================================

function editLog(id) {

  const log =
    logs.find(
      item => item.id === id
    );


  if (!log) {

    alert(
      "Unable to find this log."
    );

    return;

  }


  editingLogId = id;

  currentType = log.type;

  selectedPhoto =
    log.photo || null;


  modalBackdrop
    .classList
    .remove("hidden");


  modalTitle.textContent =
    `Edit ${capitalize(log.type)}`;


  logDateTime.value =
    toLocalDateTimeInput(
      new Date(log.date)
    );


  remarks.value =
    log.remarks || "";


  dynamicFields.innerHTML =
    buildFields(
      log.type
    );


  setupPhotoControls();


  // -----------------------------
  // MILK
  // -----------------------------

  if (log.type === "milk") {

    setSelectValue(
      "formulaBrand",
      log.formulaBrand ||
        "Nestlé NAN"
    );


    setInputValue(
      "waterAmount",
      log.water
    );


    setInputValue(
      "madeAmount",
      log.totalMade
    );


    setInputValue(
      "drankAmount",
      log.babyDrank
    );

  }


  // -----------------------------
  // POO
  // -----------------------------

  if (log.type === "poo") {

    setSelectValue(
      "pooColor",
      log.color || "Yellow"
    );


    setSelectValue(
      "diaperVolume",
      log.volume || "Medium"
    );


    showExistingPhoto(
      log.photo
    );

  }


  // -----------------------------
  // PEE
  // -----------------------------

  if (log.type === "pee") {

    setSelectValue(
      "urineColor",
      log.color ||
        "Pale Yellow"
    );


    setSelectValue(
      "diaperVolume",
      log.volume ||
        "Medium"
    );


    showExistingPhoto(
      log.photo
    );

  }


  // -----------------------------
  // SLEEP
  // -----------------------------

  if (log.type === "sleep") {

    setSelectValue(
      "sleepType",
      log.sleepType || "Nap"
    );


    setSelectValue(
      "sleepLocation",
      log.sleepLocation ||
        "Cot"
    );


    if (log.sleepEnd) {

      const sleepEnd =
        document.getElementById(
          "sleepEnd"
        );

      if (sleepEnd) {

        sleepEnd.value =
          toLocalDateTimeInput(
            new Date(
              log.sleepEnd
            )
          );

      }

    }

  }


  // -----------------------------
  // WEIGHT
  // -----------------------------

  if (log.type === "weight") {

    setInputValue(
      "babyWeight",
      log.weight
    );

  }

}


function setInputValue(
  id,
  value
) {

  const element =
    document.getElementById(id);

  if (!element) {
    return;
  }

  element.value =
    value ??
    "";

}


function setSelectValue(
  id,
  value
) {

  const element =
    document.getElementById(id);

  if (!element) {
    return;
  }

  const optionExists =
    [...element.options]
      .some(
        option =>
          option.value === value
      );


  if (optionExists) {

    element.value =
      value;

  }

}


function showExistingPhoto(
  photo
) {

  if (!photo) {
    return;
  }


  const preview =
    document.getElementById(
      "photoPreview"
    );


  const wrap =
    document.getElementById(
      "photoPreviewWrap"
    );


  if (
    preview &&
    wrap
  ) {

    preview.src =
      photo;


    wrap
      .classList
      .remove("hidden");

  }

}


// ======================================================
// CLOSE FORM
// ======================================================

function closeModal() {

  modalBackdrop
    .classList
    .add("hidden");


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

  // ====================================================
  // MILK
  // ====================================================

  if (type === "milk") {

    return `
      <div class="form-section">

        <label>
          Formula brand

          <select id="formulaBrand">

            <option>Nestlé NAN</option>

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
              required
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
            required
            placeholder="90"
          />

        </label>

      </div>
    `;

  }


  // ====================================================
  // POO
  // ====================================================

  if (type === "poo") {

    return `
      <div class="form-section">

        <label>

          Poo colour

          <select id="pooColor">

            <option>Dark Green</option>

            <option>Green</option>

            <option>Tan</option>

            <option selected>
              Yellow
            </option>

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


  // ====================================================
  // PEE
  // ====================================================

  if (type === "pee") {

    return `
      <div class="form-section">

        <label>

          Urine colour

          <select id="urineColor">

            <option>Clear</option>

            <option selected>
              Pale Yellow
            </option>

            <option>
              Dark Yellow
            </option>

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


  // ====================================================
  // SLEEP
  // ====================================================

  if (type === "sleep") {

    return `
      <div class="form-section">

        <label>

          Sleep type

          <select id="sleepType">

            <option>
              Night Sleep
            </option>

            <option selected>
              Nap
            </option>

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

            <option>Cot</option>

            <option>Bed</option>

            <option>Stroller</option>

            <option>Carried</option>

          </select>

        </label>

      </div>
    `;

  }


  // ====================================================
  // WEIGHT
  // ====================================================

  if (type === "weight") {

    return `
      <div class="form-section">

        <label>

          Baby weight (kg)

          <input
            type="number"
            id="babyWeight"
            min="0"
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

          <option>
            Small
          </option>

          <option selected>
            Medium
          </option>

          <option>
            Big
          </option>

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

      <label>
        Photo
      </label>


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
  ) {

    return;

  }


  const takeButton =
    document.getElementById(
      "takePhotoButton"
    );


  const chooseButton =
    document.getElementById(
      "choosePhotoButton"
    );


  const cameraInput =
    document.getElementById(
      "cameraInput"
    );


  const libraryInput =
    document.getElementById(
      "libraryInput"
    );


  const removeButton =
    document.getElementById(
      "removePhotoButton"
    );


  if (
    !takeButton ||
    !chooseButton ||
    !cameraInput ||
    !libraryInput ||
    !removeButton
  ) {

    return;

  }


  takeButton.addEventListener(
    "click",
    () => {

      cameraInput.click();

    }
  );


  chooseButton.addEventListener(
    "click",
    () => {

      libraryInput.click();

    }
  );


  cameraInput.addEventListener(
    "change",
    event => {

      const file =
        event.target.files?.[0];

      handlePhoto(file);

    }
  );


  libraryInput.addEventListener(
    "change",
    event => {

      const file =
        event.target.files?.[0];

      handlePhoto(file);

    }
  );


  removeButton.addEventListener(
    "click",
    () => {

      selectedPhoto = null;


      const preview =
        document.getElementById(
          "photoPreview"
        );


      const wrap =
        document.getElementById(
          "photoPreviewWrap"
        );


      if (preview) {

        preview.src = "";

      }


      if (wrap) {

        wrap
          .classList
          .add("hidden");

      }


      cameraInput.value = "";

      libraryInput.value = "";

    }
  );

}


// ======================================================
// PHOTO PROCESSING
// ======================================================

async function handlePhoto(file) {

  if (!file) {
    return;
  }


  if (
    !file.type.startsWith(
      "image/"
    )
  ) {

    alert(
      "Please select an image."
    );

    return;

  }


  try {

    selectedPhoto =
      await compressImage(file);


    const preview =
      document.getElementById(
        "photoPreview"
      );


    const wrap =
      document.getElementById(
        "photoPreviewWrap"
      );


    if (
      preview &&
      wrap
    ) {

      preview.src =
        selectedPhoto;


      wrap
        .classList
        .remove("hidden");

    }

  } catch (error) {

    console.error(
      "Unable to load photo:",
      error
    );


    alert(
      "Unable to load this photo. Please try another one."
    );

  }

}


// ======================================================
// PHOTO COMPRESSION
// ======================================================

function compressImage(file) {

  return new Promise(
    (
      resolve,
      reject
    ) => {

      const reader =
        new FileReader();


      reader.onerror =
        reject;


      reader.onload =
        () => {

          const image =
            new Image();


          image.onerror =
            reject;


          image.onload =
            () => {

              const maxDimension =
                1200;


              let width =
                image.width;


              let height =
                image.height;


              if (
                width >
                  maxDimension ||
                height >
                  maxDimension
              ) {

                const scale =
                  Math.min(
                    maxDimension /
                      width,

                    maxDimension /
                      height
                  );


                width =
                  Math.round(
                    width *
                      scale
                  );


                height =
                  Math.round(
                    height *
                      scale
                  );

              }


              const canvas =
                document.createElement(
                  "canvas"
                );


              canvas.width =
                width;


              canvas.height =
                height;


              const context =
                canvas.getContext(
                  "2d"
                );


              context.drawImage(
                image,
                0,
                0,
                width,
                height
              );


              const compressed =
                canvas.toDataURL(
                  "image/jpeg",
                  0.70
                );


              resolve(
                compressed
              );

            };


          image.src =
            reader.result;

        };


      reader.readAsDataURL(
        file
      );

    }
  );

}


// ======================================================
// SAVE / UPDATE LOG
// ======================================================

function saveCurrentLog() {

  if (!currentType) {
    return;
  }


  const chosenDate =
    new Date(
      logDateTime.value
    );


  if (
    Number.isNaN(
      chosenDate.getTime()
    )
  ) {

    alert(
      "Please enter a valid date and time."
    );

    return;

  }


  const log = {

    id:
      editingLogId ||
      generateID(),

    type:
      currentType,

    date:
      chosenDate.toISOString(),

    remarks:
      remarks.value.trim()

  };


  // ====================================================
  // MILK
  // ====================================================

  if (
    currentType ===
    "milk"
  ) {

    log.formulaBrand =
      document.getElementById(
        "formulaBrand"
      ).value;


    log.water =
      numberValue(
        "waterAmount"
      );


    log.totalMade =
      numberValue(
        "madeAmount"
      );


    log.babyDrank =
      numberValue(
        "drankAmount"
      );


    log.leftover =
      Math.max(
        0,
        Number(
          log.totalMade || 0
        ) -
        Number(
          log.babyDrank || 0
        )
      );

  }


  // ====================================================
  // POO
  // ====================================================

  if (
    currentType ===
    "poo"
  ) {

    log.color =
      document.getElementById(
        "pooColor"
      ).value;


    log.volume =
      document.getElementById(
        "diaperVolume"
      ).value;


    log.photo =
      selectedPhoto;

  }


  // ====================================================
  // PEE
  // ====================================================

  if (
    currentType ===
    "pee"
  ) {

    log.color =
      document.getElementById(
        "urineColor"
      ).value;


    log.volume =
      document.getElementById(
        "diaperVolume"
      ).value;


    log.photo =
      selectedPhoto;

  }


  // ====================================================
  // SLEEP
  // ====================================================

  if (
    currentType ===
    "sleep"
  ) {

    const sleepEndElement =
      document.getElementById(
        "sleepEnd"
      );


    if (
      !sleepEndElement.value
    ) {

      alert(
        "Please enter wake-up time."
      );

      return;

    }


    const endDate =
      new Date(
        sleepEndElement.value
      );


    const startDate =
      chosenDate;


    if (
      endDate <=
      startDate
    ) {

      alert(
        "Wake-up time must be after sleep start."
      );

      return;

    }


    log.sleepType =
      document.getElementById(
        "sleepType"
      ).value;


    log.sleepEnd =
      endDate.toISOString();


    log.sleepLocation =
      document.getElementById(
        "sleepLocation"
      ).value;


    log.sleepMinutes =
      Math.round(
        (
          endDate -
          startDate
        ) /
        60000
      );

  }


  // ====================================================
  // WEIGHT
  // ====================================================

  if (
    currentType ===
    "weight"
  ) {

    log.weight =
      numberValue(
        "babyWeight"
      );

  }


  // ====================================================
  // UPDATE EXISTING
  // ====================================================

  if (editingLogId) {

    const index =
      logs.findIndex(
        item =>
          item.id ===
          editingLogId
      );


    if (
      index !== -1
    ) {

      logs[index] =
        log;

    } else {

      logs.push(log);

    }

  }


  // ====================================================
  // ADD NEW
  // ====================================================

  else {

    logs.push(log);

  }


  // Sort immediately

  sortLogsNewestFirst();


  saveLogs();


  closeModal();


  renderAll();

}


// ======================================================
// SORT LOGS
// Newest date/time first
// ======================================================

function sortLogsNewestFirst() {

  logs.sort(
    (
      a,
      b
    ) => {

      const dateA =
        new Date(
          a.date
        ).getTime();


      const dateB =
        new Date(
          b.date
        ).getTime();


      return (
        dateB -
        dateA
      );

    }
  );

}


// ======================================================
// NUMBER INPUT
// ======================================================

function numberValue(id) {

  const element =
    document.getElementById(id);


  if (
    !element ||
    element.value === ""
  ) {

    return null;

  }


  const value =
    Number(
      element.value
    );


  if (
    Number.isNaN(value)
  ) {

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
    document.getElementById(
      "historyList"
    );


  container.innerHTML = "";


  // Always sort
  // before showing history

  const sortedLogs =
    [...logs].sort(
      (
        a,
        b
      ) =>

        new Date(
          b.date
        ) -

        new Date(
          a.date
        )
    );


  if (
    !sortedLogs.length
  ) {

    container.innerHTML =
      `
        <div class="empty-state">

          <div style="font-size:34px;">
            🗓️
          </div>

          <p>
            <strong>
              No logs yet
            </strong>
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


  sortedLogs.forEach(
    log => {

      const row =
        document.createElement(
          "div"
        );


      row.className =
        "history-row";


      row.innerHTML =
        `
          <div class="history-icon">

            ${iconForType(
              log.type
            )}

          </div>


          <div>

            <div class="history-title-row">

              <span class="history-title">

                ${capitalize(
                  log.type
                )}

              </span>


              <span class="history-time">

                ${formatDateTime(
                  log.date
                )}

              </span>

            </div>


            <div class="history-detail">

              ${historyDetail(
                log
              )}

            </div>


            ${
              log.photo

                ? `
                  <img
                    src="${log.photo}"
                    class="history-photo"
                    alt="${escapeHTML(
                      log.type
                    )} photo"
                  />
                `

                : ""
            }


            ${
              log.remarks

                ? `
                  <div
                    class="history-remark"
                  >
                    ${escapeHTML(
                      log.remarks
                    )}
                  </div>
                `

                : ""
            }

          </div>


          <div class="history-actions">

            <button
              class="edit-log"
              data-id="${log.id}"
              aria-label="Edit log"
              title="Edit"
            >
              ✏️
            </button>


            <button
              class="delete-log"
              data-id="${log.id}"
              aria-label="Delete log"
              title="Delete"
            >
              🗑️
            </button>

          </div>
        `;


      container.appendChild(
        row
      );

    }
  );


  // EDIT BUTTONS

  container
    .querySelectorAll(
      ".edit-log"
    )
    .forEach(
      button => {

        button
          .addEventListener(
            "click",
            () => {

              editLog(
                button.dataset.id
              );

            }
          );

      }
    );


  // DELETE BUTTONS

  container
    .querySelectorAll(
      ".delete-log"
    )
    .forEach(
      button => {

        button
          .addEventListener(
            "click",
            () => {

              deleteLog(
                button.dataset.id
              );

            }
          );

      }
    );

}


// ======================================================
// HISTORY DETAILS
// ======================================================

function historyDetail(log) {

  if (
    log.type ===
    "milk"
  ) {

    return `
      ${escapeHTML(
        log.formulaBrand ||
        "Formula"
      )}

      · Made
      ${displayNumber(
        log.totalMade
      )} ml

      · Drank
      ${displayNumber(
        log.babyDrank
      )} ml

      · Left
      ${displayNumber(
        log.leftover
      )} ml
    `;

  }


  if (
    log.type ===
    "poo"
  ) {

    return `
      Colour:
      ${escapeHTML(
        log.color || "—"
      )}

      · Volume:
      ${escapeHTML(
        log.volume || "—"
      )}
    `;

  }


  if (
    log.type ===
    "pee"
  ) {

    return `
      Colour:
      ${escapeHTML(
        log.color || "—"
      )}

      · Volume:
      ${escapeHTML(
        log.volume || "—"
      )}
    `;

  }


  if (
    log.type ===
    "sleep"
  ) {

    return `
      ${escapeHTML(
        log.sleepType ||
        "Sleep"
      )}

      · ${durationText(
        log.sleepMinutes || 0
      )}

      · ${escapeHTML(
        log.sleepLocation ||
        "—"
      )}
    `;

  }


  if (
    log.type ===
    "weight"
  ) {

    return `
      ${displayNumber(
        log.weight
      )} kg
    `;

  }


  return "";

}


// ======================================================
// TODAY SUMMARY
// ======================================================

function renderSummary() {

  const todayLogs =
    logs.filter(
      log =>
        isToday(
          log.date
        )
    );


  const milkLogs =
    todayLogs.filter(
      log =>
        log.type ===
        "milk"
    );


  const peeLogs =
    todayLogs.filter(
      log =>
        log.type ===
        "pee"
    );


  const pooLogs =
    todayLogs.filter(
      log =>
        log.type ===
        "poo"
    );


  const sleepLogs =
    todayLogs.filter(
      log =>
        log.type ===
        "sleep"
    );


  const totalMilk =
    milkLogs.reduce(
      (
        sum,
        log
      ) =>
        sum +
        Number(
          log.babyDrank ||
          0
        ),

      0
    );


  const totalSleep =
    sleepLogs.reduce(
      (
        sum,
        log
      ) =>
        sum +
        Number(
          log.sleepMinutes ||
          0
        ),

      0
    );


  const latestWeight =
    [...logs]
      .sort(
        (
          a,
          b
        ) =>
          new Date(
            b.date
          ) -
          new Date(
            a.date
          )
      )
      .find(
        log =>
          log.type ===
          "weight"
      );


  document
    .getElementById(
      "summaryMilkFeeds"
    )
    .textContent =
      milkLogs.length;


  document
    .getElementById(
      "summaryMilkAmount"
    )
    .textContent =
      `${displayNumber(
        totalMilk
      )} ml`;


  document
    .getElementById(
      "summaryPee"
    )
    .textContent =
      peeLogs.length;


  document
    .getElementById(
      "summaryPoo"
    )
    .textContent =
      pooLogs.length;


  document
    .getElementById(
      "summarySleep"
    )
    .textContent =
      durationText(
        totalSleep
      );


  document
    .getElementById(
      "summaryWeight"
    )
    .textContent =
      latestWeight

        ? `${displayNumber(
            latestWeight.weight
          )} kg`

        : "—";

}


// ======================================================
// DELETE ONE LOG
// ======================================================

function deleteLog(id) {

  const log =
    logs.find(
      item =>
        item.id === id
    );


  if (!log) {
    return;
  }


  const confirmed =
    confirm(
      `Delete this ${capitalize(
        log.type
      )} log?`
    );


  if (!confirmed) {
    return;
  }


  logs =
    logs.filter(
      item =>
        item.id !== id
    );


  saveLogs();

  renderAll();

}


// ======================================================
// JSON BACKUP
// ======================================================

async function exportBackup() {

  if (!logs.length) {

    alert(
      "No logs to export."
    );

    return;

  }


  const backup = {

    version: 4,

    exportedAt:
      new Date()
        .toISOString(),

    logs

  };


  const jsonText =
    JSON.stringify(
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

    alert(
      "No logs to export."
    );

    return;

  }


  const sortedLogs =
    [...logs].sort(
      (
        a,
        b
      ) =>
        new Date(
          b.date
        ) -
        new Date(
          a.date
        )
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


  const rows =
    sortedLogs.map(
      log => {

        const date =
          new Date(
            log.date
          );


        return [

          log.id || "",

          log.type || "",

          date
            .toLocaleDateString(),

          date
            .toLocaleTimeString(),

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

            ? new Date(
                log.sleepEnd
              )
                .toLocaleString()

            : "",

          log.sleepMinutes ?? "",

          log.sleepLocation || "",

          log.weight ?? "",

          log.remarks || "",

          log.photo
            ? "Yes"
            : "No"

        ];

      }
    );


  const csvContent =

    [
      headers,
      ...rows
    ]

      .map(
        row =>

          row

            .map(
              value =>
                csvEscape(
                  value
                )
            )

            .join(",")

      )

      .join("\r\n");


  const fileName =
    `AbigaleLog-${dateFileName()}.csv`;


  await shareOrDownloadTextFile(

    "\uFEFF" +
      csvContent,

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

    const file =
      new File(

        [content],

        fileName,

        {
          type:
            mimeType
        }

      );


    if (

      navigator.share &&

      navigator.canShare &&

      navigator.canShare(
        {
          files:
            [file]
        }
      )

    ) {

      await navigator.share(
        {

          title:
            shareTitle,

          files:
            [file]

        }
      );


      return;

    }

  } catch (error) {

    if (
      error.name ===
      "AbortError"
    ) {

      return;

    }


    console.error(
      "File share failed:",
      error
    );

  }


  // Desktop / browser fallback

  const blob =
    new Blob(

      [content],

      {
        type:
          mimeType
      }

    );


  const url =
    URL.createObjectURL(
      blob
    );


  const link =
    document.createElement(
      "a"
    );


  link.href =
    url;


  link.download =
    fileName;


  document.body
    .appendChild(
      link
    );


  link.click();


  link.remove();


  setTimeout(
    () => {

      URL.revokeObjectURL(
        url
      );

    },

    60000
  );

}


// ======================================================
// CSV ESCAPE
// ======================================================

function csvEscape(value) {

  const text =
    String(
      value ?? ""
    );


  if (

    text.includes(",") ||

    text.includes('"') ||

    text.includes("\n") ||

    text.includes("\r")

  ) {

    return `"${text.replaceAll(
      '"',
      '""'
    )}"`;

  }


  return text;

}


// ======================================================
// IMPORT JSON BACKUP
// ======================================================

function importBackup(event) {

  const file =
    event.target
      .files[0];


  if (!file) {
    return;
  }


  const reader =
    new FileReader();


  reader.onload =
    () => {

      try {

        const data =
          JSON.parse(
            reader.result
          );


        const importedLogs =
          Array.isArray(
            data
          )

            ? data

            : data.logs;


        if (
          !Array.isArray(
            importedLogs
          )
        ) {

          throw new Error(
            "Invalid backup"
          );

        }


        const confirmed =
          confirm(
            `Import ${importedLogs.length} logs? This will replace the current data.`
          );


        if (!confirmed) {

          event.target.value =
            "";

          return;

        }


        logs =
          importedLogs;


        sortLogsNewestFirst();


        saveLogs();


        renderAll();


        alert(
          "Backup imported successfully."
        );

      } catch (error) {

        console.error(
          error
        );


        alert(
          "This backup file is not valid."
        );

      }


      event.target.value =
        "";

    };


  reader.readAsText(
    file
  );

}


// ======================================================
// DATE HELPERS
// ======================================================

function isToday(
  dateString
) {

  const date =
    new Date(
      dateString
    );


  const today =
    new Date();


  return (

    date.getFullYear() ===
      today.getFullYear() &&

    date.getMonth() ===
      today.getMonth() &&

    date.getDate() ===
      today.getDate()

  );

}


// ======================================================
// DURATION
// ======================================================

function durationText(
  minutes
) {

  const safeMinutes =
    Math.max(
      0,
      Number(
        minutes || 0
      )
    );


  const hours =
    Math.floor(
      safeMinutes /
      60
    );


  const remainder =
    safeMinutes %
    60;


  return (
    `${hours}h ${remainder}m`
  );

}


// ======================================================
// DISPLAY NUMBER
// ======================================================

function displayNumber(
  value
) {

  if (

    value === null ||

    value === undefined ||

    Number.isNaN(
      Number(value)
    )

  ) {

    return "0";

  }


  return Number(
    value
  ).toLocaleString(

    undefined,

    {
      maximumFractionDigits:
        2
    }

  );

}


// ======================================================
// ICON
// ======================================================

function iconForType(
  type
) {

  const icons = {

    milk:
      "🍼",

    poo:
      "💩",

    pee:
      "💧",

    sleep:
      "🌙",

    weight:
      "⚖️"

  };


  return (
    icons[type] ||
    "•"
  );

}


// ======================================================
// CAPITALIZE
// ======================================================

function capitalize(
  value
) {

  if (!value) {
    return "";
  }


  return (

    value
      .charAt(0)
      .toUpperCase() +

    value
      .slice(1)

  );

}


// ======================================================
// DATE/TIME DISPLAY
// ======================================================

function formatDateTime(
  value
) {

  const date =
    new Date(
      value
    );


  return date
    .toLocaleString(

      undefined,

      {

        day:
          "numeric",

        month:
          "short",

        hour:
          "2-digit",

        minute:
          "2-digit"

      }

    );

}


// ======================================================
// CONVERT DATE TO datetime-local
// ======================================================

function toLocalDateTimeInput(
  date
) {

  const offset =
    date
      .getTimezoneOffset();


  const local =
    new Date(

      date.getTime() -

      offset *
      60 *
      1000

    );


  return local

    .toISOString()

    .slice(
      0,
      16
    );

}


// ======================================================
// EXPORT DATE
// ======================================================

function dateFileName() {

  return new Date()

    .toISOString()

    .slice(
      0,
      10
    );

}


// ======================================================
// GENERATE ID
// ======================================================

function generateID() {

  if (
    crypto.randomUUID
  ) {

    return crypto
      .randomUUID();

  }


  return (

    `${Date.now()}-${Math.random()}`

  );

}


// ======================================================
// HTML SAFETY
// ======================================================

function escapeHTML(
  value
) {

  return String(
    value ?? ""
  )

    .replaceAll(
      "&",
      "&amp;"
    )

    .replaceAll(
      "<",
      "&lt;"
    )

    .replaceAll(
      ">",
      "&gt;"
    )

    .replaceAll(
      '"',
      "&quot;"
    )

    .replaceAll(
      "'",
      "&#039;"
    );

}


// ======================================================
// START APP
// ======================================================

renderAll();
