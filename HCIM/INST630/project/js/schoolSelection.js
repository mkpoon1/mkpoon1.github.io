const API_URL =
  "https://script.google.com/macros/s/AKfycbwfGjgbWmWtSiYkajKBvwftwccn4d0sjz6DwTPTH-NwhOOePsB2Z95Zxy3Q3zf7muf7/exec";

let schools = [];
let selectedAcronym = null;

const schoolList = document.querySelector("#schoolList");
const dataSteward = document.querySelector("#dataSteward");

async function loadSchools() {
    schoolList.innerHTML = '<p class="loading-message">Loading schools...</p>';

    try {
        const response = await fetch(`${API_URL}?sheet=DataSteward&t=${Date.now()}`);

        if (!response.ok) {
            throw new Error(`Request failed: ${response.status}`);
        }

        const result = await response.json();

        schools = (result.DataSteward || []).map(row => ({
            name: row.name,
            acronym: row.acronym,
            image: row.image,
            owner: row.owner,
            email: row.email
        }));

        renderSchools();
    } catch (error) {
        console.error("No Schools Loaded:", error);
        schoolList.innerHTML = '<p class="loading-message"> No Schools Loaded </p>';
    }
}

function renderSchools() {
    schoolList.innerHTML = "";

    schools.forEach((school, index) => {
        const option = document.createElement("button");

        option.className = "menu-options";
        option.type = "button";
        option.setAttribute("aria-pressed", "false");

        if (school.image) {
            const img = document.createElement("img");
            img.src=school.image;
            img.alt="";
            option.appendChild(img);
        }

        const label = document.createElement("span");
        label.textContent = school.name;
        option.appendChild(label);
        
        option.addEventListener("click", () => selectedSchool(option, school));

        schoolList.appendChild(option);
    });
}

function selectedSchool(option, school) {
    document.querySelectorAll(".menu-options").forEach(item => {
        item.classList.remove("selected");
        item.setAttribute("aria-pressed", "false");
    });

    option.classList.add("selected");
    option.setAttribute("aria-pressed", "true");
    selectedAcronym = school.acronym;

    dataSteward.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = school.name;
    dataSteward.appendChild(heading);

    addStewardLine("Data Steward", school.owner);
    addStewardLine("Email", school.email);
}

function addStewardLine(label, value) {
    const p = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}:`;
    p.append(strong, `${value || ""}`);
    dataSteward.appendChild(p);
}

/* -- store selected school for next page */
document.querySelectorAll(".nav-item").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        if (!selectedAcronym){
            alert("Please select a school first");
            return;
        }
        const destination = new URL(link.href);
        destination.searchParams.set("school", selectedAcronym);
        window.location.href=destination.toString();   
    });
});

loadSchools();