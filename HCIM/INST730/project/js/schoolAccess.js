const API_URL =
  "https://script.google.com/macros/s/AKfycbwfGjgbWmWtSiYkajKBvwftwccn4d0sjz6DwTPTH-NwhOOePsB2Z95Zxy3Q3zf7muf7/exec";

  const GROUP_FIELD = "User Group";
  const REPORT_FIELD= "Report";

  const params = new URLSearchParams(window.location.search);
  const selectedAcronym = (params.get("school") || "").trim().toUpperCase();

  const schoolName = document.querySelector("#schoolName");
  const schoolImage = document.querySelector("#schoolImage");
  const form = document.querySelector("#accessForm");
  const nameInput = document.querySelector("#requesterName");
  const emailInput = document.querySelector("#requesterEmail");
  const userGroups = document.querySelector("#userGroups");
  const addGroupButton = document.querySelector("#addGroup");
  const selectedGroupsList = document.querySelector("#selectedGroups");
  const reportList = document.querySelector("#reportList");
  const formStatus = document.querySelector("#formStatus");
  const submitButton = form.querySelector(".submit-button");

  let school = null;
  let groupReports = [];
  let requestedGroups = [];

  function keepSchoolOnLinks() {
    if (!selectedAcronym) return;

    document.querySelectorAll(".nav-item").forEach(link => {
      const destination = new URL(link.href);
      destination.searchParams.set("school", selectedAcronym);
      link.href = destination.toString(); 
    });
  }

  function setStatus(message, type) {
    formStatus.textContent = message;
    formStatus.className = "form-status" + (type ? ` is-${type}` : "");    
  }

  function disableForm(message) {
    setStatus(message, "error");
    form.querySelectorAll("input, select, button").forEach(el => 
      { el.disabled = true; });
  }

  function groupLabel(value) {
    const description = value.includes("_")
      ? value.substring(value.lastIndexOf("_") + 1)
      : value;
    return description.replace(/[-_]+/g, " ").replace(/\b\w/g, c => 
      c.toUpperCase());
  }

  async function loadPage() {
    if(!selectedAcronym) {
      schoolName.textContent = "No School Selected";
      disableForm("Please Choose a School on Prior Screen");
      return;
    }

    try {
      const response = await fetch (`${API_URL}?t=${Date.now()}`);

      if (!response.ok) {
        throw new Error(`Request Failed: ${response.status}`);
      }

      const result = await response.json();

      school = (result.DataSteward || []).find(row => 
        String(row.acronym || "").trim().toUpperCase() === selectedAcronym);

      if (!school) {
        schoolName.textContent = "School Not Found";
        disableForm("Please Choose a School on Prior Screen");
        return;
      }

      schoolName.textContent = school.name;
      document.title = `${school.name}: ${document.title}`;

      if (school.image) {
        schoolImage.src = school.image;
        schoolImage.hidden = false;
      }

      groupReports = (result.UserGroupReports || []).filter(row =>
      String(row[GROUP_FIELD] || "").trim().toUpperCase().startsWith(selectedAcronym + "_")
    );
    
    fillGroups(); 
  } catch (error) {
    console.error("Could not load page data:", error);
    schoolName.textContent = "Could not load school";
    disableForm("This page could not be loaded.");
  }
}

function fillGroups() {
  const groups = [...new Map(
    groupReports.map(row => {
      const value = String (row[GROUP_FIELD]).trim();
      return [value.toUpperCase(), { value, label: groupLabel(value) }];
    })
  ).values()].sort((a, b) => a.label.localeCompare(b.label));

userGroups.innerHTML = "";

const placeholder = document.createElement("option");
placeholder.value = "";
placeholder.textContent = groups.length ? "Select a user group" : "No user groups found";
userGroups.appendChild(placeholder);

groups.forEach(group => {
  const option = document.createElement("option");
  option.value = group.value;
  option.textContent = group.label;
  option.dataset.label = group.label;
  userGroups.appendChild(option);
});

if (groups.length === 0) {
  userGroups.disabled = true;
  addGroupButton.disabled = true;
}

}

function reportsForGroup(group) {
  const names = groupReports
    .filter(row => String(row[GROUP_FIELD] || "").trim() === group)
    .map(row => String(row[REPORT_FIELD] || "").trim())
    .filter(Boolean);

  return [...new Set(names)];
}

function addReportItem(text, isMessage) {
  const item = document.createElement("li");
  item.textContent = text;
  if (isMessage) item.className = "report-empty";
  reportList.appendChild(item);
}

function showReports() {
  reportList.innerHTML = "";

  if (!userGroups.value) {
    addReportItem("Select a user group to see its reports.", true);
    return;
  }

  const reports = reportsForGroup(userGroups.value);

  if (reports.length === 0) {
    addReportItem("No reports found for this user group.", true);
    return;
  }

  reports.forEach(report => addReportItem(report, false));
}

function isAdded(value) {
  return requestedGroups.some(group => group.value === value);
}

// Put a check mark in front of groups that are already in the request
function updateOptionMarks() {
  [...userGroups.options].forEach(option => {
    if (!option.value) return;
    option.textContent = (isAdded(option.value) ? "\u2713 " : "") + option.dataset.label;
  });
}

function renderRequestedGroups() {
  selectedGroupsList.innerHTML = "";

  if (requestedGroups.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No groups added yet.";
    selectedGroupsList.appendChild(empty);
  }

  requestedGroups.forEach(group => {
    const item = document.createElement("li");

    const label = document.createElement("span");
    label.textContent = group.label;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-group";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${group.label}`);
    remove.addEventListener("click", () => removeGroup(group.value));

    item.append(label, remove);
    selectedGroupsList.appendChild(item);
  });

  updateOptionMarks();
}

function addGroup() {
  const value = userGroups.value;

  if (!value) {
    setStatus("Select a user group, then choose Add group.", "error");
    userGroups.focus();
    return;
  }

  const label = userGroups.selectedOptions[0].dataset.label;

  if (isAdded(value)) {
    setStatus(`${label} is already in your request.`, "error");
    return;
  }

  requestedGroups.push({ value, label });
  renderRequestedGroups();

  userGroups.value = "";
  showReports();
  setStatus(`${label} added to your request.`, "success");
}

function removeGroup(value) {
  const group = requestedGroups.find(item => item.value === value);
  requestedGroups = requestedGroups.filter(item => item.value !== value);
  renderRequestedGroups();
  setStatus(group ? `${group.label} removed from your request.` : "", "");
  userGroups.focus();
}


userGroups.addEventListener("change", showReports);
addGroupButton.addEventListener("click", addGroup);

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (!school) return;

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  if (userGroups.value && !isAdded(userGroups.value)) {
    const pending = userGroups.selectedOptions[0].dataset.label;
    setStatus(`You selected ${pending} but have not added it. Choose Add group first.`, "error");
    addGroupButton.focus();
    return;
  }

  if (requestedGroups.length === 0) {
    setStatus("Add at least one user group to your request.", "error");
    userGroups.focus();
    return;
  }

  const payload = {
    action: "accessRequest",
    school: school.acronym,
    schoolName: school.name,
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    groups: requestedGroups.map(group => ({
      userGroup: group.value,
      label: group.label,
      reports: reportsForGroups (group)
    })),
    submittedAt: new Date().toISOString()
  };

  submitButton.disabled = true;
  setStatus("Submitting your request...", "");

  try {
    // text/plain avoids a CORS preflight, which Apps Script web apps do not answer
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`) ;
    }

    let result = {};
    try { result = await response.json(); } catch (e) { /* empty reply is fine */ }

    if (result.success === false || result.error) {
      throw new Error(result.error || "The request was not accepted.");
    }

    requestedGroups = [];
    form.reset();
    renderRequestedGroups();
    showReports();
    setStatus("Your request was submitted. The Data Steward will be notified.", "success");
  } catch (error) {
    console.error("Could not submit request:", error);
    setStatus("Your request could not be submitted. Please try again.", "error");
  } finally {
    submitButton.disabled = false;
  }
});

keepSchoolOnLinks();
loadPage();
