const API_URL =
  "https://script.google.com/macros/s/AKfycbwfGjgbWmWtSiYkajKBvwftwccn4d0sjz6DwTPTH-NwhOOePsB2Z95Zxy3Q3zf7muf7/exec";

  async function loadUserGroups() {
    const params = new URLSearchParams(window.location.search);
    const selectedAcronym = params.get("school");

    const schoolName = document.querySelector("#selectedSchool");
    const schoolIcon = document.querySelector("#selectedSchoolIcon");
    const userGroups = document.querySelector("#userGroups");
    const reportList = document.querySelector("#reportList");

    if (!schoolName || !schoolIcon) return;
    
    if (!selectedAcronym) {
        schoolName.textContent = "No school selected";
        return;
    }

    const acronym = selectedAcronym.trim().toUpperCase();

    try {
        const response = await fetch(
            `${API_URL}?t=${Date.now()}`);

        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`);
        }

        const result = await response.json();
        const schools = result.DataSteward || [];
        const userGroupReports = result.UserGroupReports || [];

        const selectedSchool = schools.find(row =>
            String(row.acronym || "").trim().toUpperCase() === acronym);

        if (!selectedSchool) {
            schoolName.textContent = "School Not Found";
            schoolIcon.src = "images/graduation-hat.png";
            return;
        }

        schoolName.textContent = selectedSchool.name || acronym;

        if (selectedSchool.image) {
            schoolIcon.src = selectedSchool.image || "";
            schoolIcon.alt = selectedSchool.name || "";
        }

        const schoolReports = userGroupReports.filter(row => {
            const schoolUserGroup = String(row.usergroup || "").trim();
            return schoolUserGroup.slice(0, 3).toUpperCase() === acronym;
        });

        const groups = [...new Map(
            schoolReports.map(row => {
                const schooluserGroup = String(row.usergroup || "").trim();
                const groupDescription = schoolUserGroup.includes("_")
                    ? schoolUserGroup.split("_")[1]
                    : schoolUserGroup;

                return [groupDescription, toUpperCase(), {
                    value: schoolUserGroup,
                    label: groupDescription,
                }];
            })
        ).values()];

        userGroups.innerHTML = "";
    
        if (groups.length === 0) {
            userGroups.innerHTML = "<option value=''>No user groups found</option>";
            if (reportList) reportList.innerHTML = "";
            return;
        }

        groups.forEach(group => {
            const option = document.createElement("option");
            option.value = group.value;
            option.textContent = group.label;
            userGroups.appendChild(option);
        });

    } catch (error) {  
        console.error("Could not load school data:", error);
        schoolName.textContent = "Error loading school data";
    }
}

document.addEventListener("DOMContentLoaded", loadUserGroups);