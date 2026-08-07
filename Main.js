async function exportCSV() {
  if (!logs.length) {
    alert("No logs to export.");
    return;
  }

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

  const rows = logs.map(log => {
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

  const csvContent = [
    headers,
    ...rows
  ]
    .map(row =>
      row
        .map(value => csvEscape(value))
        .join(",")
    )
    .join("\r\n");

  const fileName = `AbigaleLog-${dateFileName()}.csv`;

  const file = new File(
    ["\uFEFF" + csvContent],
    fileName,
    {
      type: "text/csv;charset=utf-8"
    }
  );

  // iPhone / Android share sheet
  if (
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: "AbigaleLog CSV",
        text: "Baby log CSV export",
        files: [file]
      });

      return;
    } catch (error) {
      if (error.name === "AbortError") {
        return;
      }

      console.error("Share failed:", error);
    }
  }

  // Fallback for desktop browsers
  const blob = new Blob(
    ["\uFEFF" + csvContent],
    {
      type: "text/csv;charset=utf-8"
    }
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
  }, 1000);
}
