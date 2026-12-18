const API_URL =
  "https://script.google.com/macros/s/AKfycbwfGjgbWmWtSiYkajKBvwftwccn4d0sjz6DwTPTH-NwhOOePsB2Z95Zxy3Q3zf7muf7/exec";

const GROUP_FIELD = "User Group";   // UserGroupReports: e.g. "law_finance-admin"
const REPORT_FIELD = "Report";     // UserGroupReports: the report name

const params = new URLSearchParams(window.location.search);
const selectedAcronym = (params.get("school") || "").trim().toUpperCase();

const schoolName = document.querySelector("#schoolName");
const schoolImage = document.querySelector("#schoolImage");
const modeRadios = document.querySelectorAll('input[name="reviewBy"]');
const reportField = document.querySelector("#reportField");
const groupField = document.querySelector("#groupField");
const reportSelect = document.querySelector("#reportSelect");
const groupSelect = document.querySelector("#groupSelect");
const resultsHeading = document.querySelector("#resultsHeading");
const resultList = document.querySelector("#resultList");
const pageStatus = document.querySelector("#pageStatus");

let schoolRows = [];   // UserGroupReports rows for the selected school

// Keep the school on the nav links so it isn't lost when moving between pages
function keepSchoolOnLinks() {
  if (!selectedAcronym) return;

  document.querySelectorAll(".nav-item").forEach(link => {
    const destination = new URL(link.href);
    destination.searchParams.set("school", selectedAcronym);
    link.href = destination.toString();
  });
}

function setStatus(message, type) {
  pageStatus.textContent = message;
  pageStatus.className = "form-status" + (type ? ` is-${type}` : "");
}

function disablePage(message) {
  setStatus(message, "error");
  document.querySelectorAll("input, select").forEach(el => { el.disabled = true; });
}

function cleanText(value) {
  return String(value || "").trim();
}

function groupLabel(value) {
  const description = value.includes("_")
    ? value.substring(value.lastIndexOf("_") + 1)
    : value;
  return description.replace(/[-_]+/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function currentMode() {
  return document.querySelector('input[name="reviewBy"]:checked').value;
}

async function loadPage() {
  if (!selectedAcronym) {
    schoolName.textContent = "No school selected";
    disablePage("Go back to Schools and choose a school first.");
    return;
  }

  try {
    const response = await fetch(`${API_URL}?t=${Date.now()}`);

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    const result = await response.json();

    const school = (result.DataSteward || []).find(row =>
      cleanText(row.acronym).toUpperCase() === selectedAcronym
    );

    if (!school) {
      schoolName.textContent = "School not found";
      disablePage("Go back to Schools and choose a school first.");
      return;
    }

    schoolName.textContent = school.name;
    document.title = `${school.name}: ${document.title}`;

    if (school.image) {
      schoolImage.src = school.image;
      schoolImage.hidden = false;
    }

    schoolRows = (result.UserGroupReports || []).filter(row =>
      cleanText(row[GROUP_FIELD]).toUpperCase().startsWith(selectedAcronym + "_")
    );

    fillReports();
    fillGroups();
    showResults();
  } catch (error) {
    console.error("Could not load page data:", error);
    schoolName.textContent = "Could not load school";
    disablePage("This page could not be loaded. Please try again later.");
  }
}

function fillSelect(select, items, placeholderText) {
  select.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = items.length ? placeholderText : "None found";
  select.appendChild(placeholder);

  items.forEach(item => {
    const option = document.createElement("option");
    option.value = item.value;
    option.textContent = item.label;
    select.appendChild(option);
  });

  if (items.length === 0) select.disabled = true;
}

function fillReports() {
  const reports = [...new Set(schoolRows.map(row => cleanText(row[REPORT_FIELD])).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .map(name => ({ value: name, label: name }));

  fillSelect(reportSelect, reports, "Select a report");
}

function fillGroups() {
  const groups = [...new Map(
    schoolRows
      .map(row => cleanText(row[GROUP_FIELD]))
      .filter(Boolean)
      .map(value => [value.toUpperCase(), { value, label: groupLabel(value) }])
  ).values()].sort((a, b) => a.label.localeCompare(b.label));

  fillSelect(groupSelect, groups, "Select a user group");
}

function addItem(text, isMessage) {
  const item = document.createElement("li");
  item.textContent = text;
  if (isMessage) item.className = "report-empty";
  resultList.appendChild(item);
}

// Report chosen   -> list the user groups that can view it
// User group chosen -> list the reports that group can view
function showResults() {
  resultList.innerHTML = "";

  if (currentMode() === "report") {
    resultsHeading.textContent = "User Groups";

    if (!reportSelect.value) {
      addItem("Select a report to see which user groups can view it.", true);
      return;
    }

    const groups = [...new Map(
      schoolRows
        .filter(row => cleanText(row[REPORT_FIELD]) === reportSelect.value)
        .map(row => cleanText(row[GROUP_FIELD]))
        .map(value => [value.toUpperCase(), groupLabel(value)])
    ).values()].sort((a, b) => a.localeCompare(b));

    if (groups.length === 0) {
      addItem("No user groups found for this report.", true);
      return;
    }

    groups.forEach(label => addItem(label, false));
  } else {
    resultsHeading.textContent = "Reports";

    if (!groupSelect.value) {
      addItem("Select a user group to see the reports it can view.", true);
      return;
    }

    const reports = [...new Set(
      schoolRows
        .filter(row => cleanText(row[GROUP_FIELD]) === groupSelect.value)
        .map(row => cleanText(row[REPORT_FIELD]))
        .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));

    if (reports.length === 0) {
      addItem("No reports found for this user group.", true);
      return;
    }

    reports.forEach(name => addItem(name, false));
  }
}

// The radio button decides which dropdown is shown
function updateMode() {
  const byReport = currentMode() === "report";

  reportField.hidden = !byReport;
  groupField.hidden = byReport;

  reportSelect.value = "";
  groupSelect.value = "";

  showResults();
}

modeRadios.forEach(radio => radio.addEventListener("change", updateMode));
reportSelect.addEventListener("change", showResults);
groupSelect.addEventListener("change", showResults);

keepSchoolOnLinks();
loadPage();
