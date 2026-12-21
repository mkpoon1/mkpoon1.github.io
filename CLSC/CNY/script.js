// Paste your Apps Script web app URL here (see README)
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyI3qAPpsrZR5x7SPXfuHjdPaxCXZjcnjJt9xEcqPKT4b2cDXPE08aTDWg8iqD_VBFIkg/exec";
const $ = id => document.getElementById(id);
const LABELS = ["Family", "Students", "Tickets", "Review"];
const GRADES = ["PreK", "K", "1", "2", "3", "4", "5", "6", "7/8", "9/10", "11/12", "Bilingual 1", "Bilingual 2", "Bilingual 6", "Cantonese 1", "Cantonese 2/3"];
const LOW = g => ["PreK", "K", "1", "2", "3"].includes(g);
let page = 0,
    n = 0,
    adult = 0,
    child = 0,
    tiny = 0,
    b1 = 0,
    b3 = 0;

function fillNs() {
    const s = $("ns"),
        v = s.value,
        st = role() != "No";
    s.length = 1;
    if (st) s.add(new Option(0, 0));
    for (let i = 1; i <= 8; i++) s.add(new Option(i, i));
    if ([...s.options].some(o => o.value == v)) s.value = v;
    else {
        s.value = "";
        s.onchange()
    }
}
fillNs();
document.querySelectorAll("[name=staff]").forEach(r => r.onchange = fillNs);

function grades() {
    return [...document.querySelectorAll(".gsel")].map(s => s.value)
}

function calc() {
    const g = grades();
    const k = g.filter(x => x && LOW(x)).length;
    return {
        k,
        extra: n ? 2 * n : 2,
        total: 3 * n
    }
}

function steps() {
    $("steps").innerHTML = LABELS.map((l, i) => `<div class="${i==page?'on':i<page?'done':''}">${i+1}. ${l}</div>`).join("")
}

function show(p) {
    page = p;
    document.querySelectorAll(".pg").forEach((e, i) => e.classList.toggle("on", i == p));
    $("back").style.visibility = p == 0 || p == 4 ? "hidden" : "visible";
    $("next").style.display = p == 4 ? "none" : "";
    $("next").textContent = p == 3 ? "Submit" : "Next";
    steps();
    if (p == 2) tix();
    if (p == 3) prev();
    scrollTo(0, 0)
}
$("ns").onchange = () => {
    n = +$("ns").value || 0;
    $("grades").innerHTML = Array.from({
        length: n
    }, (_, i) => `<div class="f"><label class="q req">Student ${i+1} – grade</label><select class="gsel"><option value="">Choose</option>${GRADES.map(g=>`<option>${g}</option>`).join("")}</select></div>`).join("") + (n ? '<div class="err" id="e-gr"></div>' : "")
};

function tix() {
    const c = calc();
    if (adult < c.k) adult = c.k;
    while (adult + child + tiny > c.extra && child + tiny > 0) {
        child > 0 ? child-- : tiny--
    }
    $("rules").innerHTML = n == 0 ? `<p>No students registered. You may get up to <b>${c.extra}</b> tickets of any type.</p>` : `<p><b>${n}</b> student ticket${n>1?"s":""} have been included (one per student).</p><p>Up to <b>${c.extra}</b> additional ticket${c.extra>1?"s":""} (two per student) · maximum <b>${c.total}</b> total.</p>` + (c.k ? `<p class="bad">${c.k} student${c.k>1?"s are":" is"} in grade 3 or below, so at least <b>${c.k}</b> additional ticket${c.k>1?"s":""} must be an adult ticket.</p>` : "");
    $("adult").textContent = adult;
    $("child").textContent = child;
    $("tiny").textContent = tiny;
    $("b1").textContent = b1;
    $("b3").textContent = b3;
    const m = money();
    $("compbox").style.display = m.comp ? "" : "none";
    $("compbox").innerHTML = `<p>As a <b>${role()}</b> you receive <b>${m.comp}</b> complimentary ticket${m.comp>1?"s":""} for any ticket type, applied automatically to your highest-priced tickets${m.free<m.comp?" (add tickets to use all of them)":""}.</p>`;
    $("tot").innerHTML = `<p>Tickets: $${m.tk}${m.disc?` − $${m.disc} complimentary`:""}</p><p>Bingo: $${m.bg}</p><p><b>Grand total: $${m.total}</b></p>`
}

function role() {
    return document.querySelector("[name=staff]:checked")?.value || "No"
}

function money() {
    const comp = ({
            Teacher: 1,
            BOD: 2
        })[role()] || 0,
        fa = Math.min(comp, adult),
        fc = Math.min(comp - fa, child),
        free = fa + fc,
        tk = adult * 25 + child * 15,
        disc = fa * 25 + fc * 15,
        bg = b1 * 10 + b3 * 25;
    return {
        comp,
        free,
        tk,
        disc,
        bg,
        total: tk - disc + bg
    }
}

function tixRows() {
    const m = money(),
        f = x => "$" + x;
    return [
        ["Student tickets (" + n + ")", "Free"],
        ["Adult, 10+ × " + adult, f(adult * 25)],
        ["Child, 4–9 × " + child, f(child * 15)],
        ["Age 3 & under × " + tiny, "Free"], ...(m.comp ? [
            ["Complimentary (" + role() + ")", "−" + f(m.disc)]
        ] : []), ["Bingo, 3 games × " + b1, f(b1 * 10)],
        ["Bingo, 9 games × " + b3, f(b3 * 25)],
        ["Grand total", f(m.total)]
    ]
}
document.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
    const c = calc(),
        t = b.dataset.t,
        d = +b.dataset.d,
        s = {
            adult,
            child,
            tiny,
            b1,
            b3
        };
    s[t] += d;
    if (s[t] < 0) return;
    if (s.adult < c.k) {
        $("e-tix").textContent = `At least ${c.k} adult ticket${c.k>1?"s":""} required (student in grade 3 or below).`;
        return
    }
    if (s.adult + s.child + s.tiny > c.extra) {
        $("e-tix").textContent = `Limit is ${c.extra} additional tickets (2 per student).`;
        return
    }
    ({
        adult,
        child,
        tiny,
        b1,
        b3
    } = s);
    $("e-tix").textContent = "";
    tix()
});

function esc(s) {
    return s.replace(/[&<>"]/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;"
    } [c]))
}

function prev() {
    const g = grades();
    const staff = document.querySelector("[name=staff]:checked")?.value || "";
    const rows = [
        ["Email", $("email").value],
        ["CLSC Family ID", $("fid").value],
        ["Name", $("fn").value + " " + $("ln").value],
        ["CLSC role", staff],
        ["Students", n],
        ...g.map((x, i) => [`Student ${i+1} grade`, x]), ...tixRows()
    ];
    $("preview").innerHTML = "<table>" + rows.map(r => `<tr><td>${r[0]}</td><td>${esc(String(r[1]))}</td></tr>`).join("") + "</table>"
}

function setErr(id, m) {
    $(id).textContent = m;
    return !m
}

function valid(p) {
    let ok = true;
    if (p == 0) {
        const e = $("email").value.trim();
        ok &= setErr("e-email", /^\S+@\S+\.\S+$/.test(e) ? "" : "Enter a valid email.");
        ok &= setErr("e-fid", $("fid").value.trim() ? "" : "Required.");
        ok &= setErr("e-fn", $("fn").value.trim() ? "" : "Required.");
        ok &= setErr("e-ln", $("ln").value.trim() ? "" : "Required.");
        ok &= setErr("e-staff", document.querySelector("[name=staff]:checked") ? "" : "Required.")
    }
    if (p == 1) {
        ok &= setErr("e-ns", $("ns").value !== "" ? "" : "Select the number of students.");
        if (n) ok &= setErr("e-gr", grades().every(Boolean) ? "" : "Select a grade for every student.")
    }
    if (p == 2) {
        const c = calc();
        ok = adult >= c.k && adult + child + tiny <= c.extra;
        setErr("e-tix", ok ? "" : `Need at least ${c.k} adult ticket(s) and no more than ${c.extra} additional.`)
    }
    return !!ok
}
$("next").onclick = () => {
    if (!valid(page)) return;
    if (page == 3) {
        submit();
        return
    }
    show(page + 1)
};

function busy(on) {
    const btn = $("next");
    btn.disabled = on;
    $("back").disabled = on;
    btn.classList.toggle("busy", on);
    btn.textContent = on ? "Submitting…" : "Submit";
}

function submit() {
    if (SCRIPT_URL.startsWith("PASTE")) {
        $("e-sub").textContent = "Form not connected yet (set SCRIPT_URL in script.js).";
        return
    }
    busy(true);
    $("e-sub").textContent = "";
    fetch(SCRIPT_URL, {
            method: "POST",
            body: JSON.stringify({
                email: $("email").value.trim(),
                familyId: $("fid").value.trim(),
                firstName: $("fn").value.trim(),
                lastName: $("ln").value.trim(),
                role: role(),
                grades: grades(),
                adult,
                child,
                tiny,
                b1,
                b3
            })
        })
        .then(r => r.json().then(j => ({
            ok: j.ok,
            j
        }))).then(({
            ok,
            j
        }) => {
            busy(false);
            if (!ok) {
                $("e-sub").textContent = j.error || "Submission failed.";
                return
            }
            $("final").innerHTML = $("preview").innerHTML;
            show(4)
        })
        .catch(() => {
            busy(false);
            $("e-sub").textContent = "Could not reach the server. Please try again."
        })
}

$("back").onclick = () => show(page - 1);
const MENU_URL = "",
    BANNER_SRC = "";
if (MENU_URL) {
    const mn = $("menu");
    mn.href = MENU_URL;
    mn.target = "_blank";
    mn.rel = "noopener";
    mn.textContent = "View the luncheon menu"
}
if (BANNER_SRC) $("banner").innerHTML = `<img src="${BANNER_SRC}" alt="CLSC Lunar New Year">`;
show(0);