const CSV_URL = "Class%20survey.csv";

const columns = {
  section: "Section",
  sleep: "Hours of sleep last night",
  drinks: "Tea, coffee or neither",
  food: "Biryani, dosa or pizza, if you could only eat one forever?",
  language: "Favourite programming language",
  git: "How familiar are you with Git",
  ai: "Do you already use AI tools for coding?",
  team: "Favourite IPL team",
  music: "How do you listen to music?",
};

const responseColumns = [
  ["Section", columns.section],
  ["Sleep (hours)", columns.sleep],
  ["Tea / coffee", columns.drinks],
  ["Food pick", columns.food],
  ["Programming language", columns.language],
  ["Git familiarity", columns.git],
  ["AI for coding", columns.ai],
  ["IPL team", columns.team],
  ["Music apps", columns.music],
];

let surveyRows = [];
let selectedSection = "all";
let answerSearch = "";

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        value += character;
      }
    } else if (character === '"' && value.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(value);
      value = "";
    } else if (character === "\n" || character === "\r") {
      row.push(value);
      value = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      if (character === "\r" && text[index + 1] === "\n") index += 1;
    } else {
      value += character;
    }
  }

  if (value.length > 0 || row.length > 0) {
    row.push(value);
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  }

  if (quoted) throw new Error("The survey CSV contains an unclosed quoted field.");
  if (rows.length === 0) throw new Error("The survey CSV has no header row.");

  const headers = rows[0].map((header) => header.replace(/^\uFEFF/, "").trim());
  return rows.slice(1).map((cells) =>
    Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""])),
  );
}

function clean(value) {
  return (value ?? "").trim().toLowerCase();
}

function countValues(values) {
  const counts = new Map();
  for (const value of values) {
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()].sort((left, right) =>
    right[1] - left[1] || left[0].localeCompare(right[0]),
  );
}

function pretty(value) {
  const names = {
    "amazon music": "Amazon Music",
    "apple music": "Apple Music",
    csk: "CSK",
    kkr: "KKR",
    pbks: "PBKS",
    rcb: "RCB",
    "youtube music": "YouTube Music",
  };
  if (names[value]) return names[value];
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function parseNumber(value) {
  const match = (value ?? "").trim().match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function chart(entries, formatValue = (count) => count) {
  if (entries.length === 0) {
    return '<p class="card-footnote">No valid answers for this question.</p>';
  }
  const largest = Math.max(...entries.map(([, value]) => value), 1);
  return `<div class="bar-list">${entries.map(([label, value]) => `
    <div class="bar-item">
      <span class="bar-label" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
      <span class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:${Math.max(3, value / largest * 100)}%"></span></span>
      <span class="bar-value">${escapeHtml(String(formatValue(value)))}</span>
    </div>`).join("")}</div>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function card(number, title, subtitle, content, tag = "CLASS RESULTS") {
  return `<article class="result-card">
    <div class="card-topline"><span class="card-number">QUESTION ${String(number).padStart(2, "0")}</span><span class="card-tag">${tag}</span></div>
    <h3>${title}</h3>
    <p class="card-subtitle">${subtitle}</p>
    ${content}
  </article>`;
}

function stats(items) {
  return `<div class="stat-row">${items.map(([value, label]) => `
    <div class="stat"><strong>${escapeHtml(String(value))}</strong><span>${escapeHtml(label)}</span></div>
  `).join("")}</div>`;
}

function aiChart(entries, total) {
  if (!total) return chart(entries, (percentage) => `${percentage.toFixed(1)}%`);

  const yesShare = entries[0][1];
  const sometimesShare = entries[1][1];
  return `<div class="ai-chart">
    <div class="donut-chart" role="img" aria-label="AI use: ${entries.map(([label, value]) => `${label} ${value.toFixed(1)}%`).join(", ")}"
      style="--yes-share:${yesShare}%;--sometimes-share:${sometimesShare}%">
      <span>${total}<small>answers</small></span>
    </div>
    ${chart(entries, (percentage) => `${percentage.toFixed(1)}%`)}
  </div>`;
}

function getFilteredRows() {
  return selectedSection === "all"
    ? surveyRows
    : surveyRows.filter((row) => clean(row[columns.section]) === selectedSection);
}

function renderResponseTable(rows) {
  const matchingRows = rows.filter((row) =>
    responseColumns.some(([, column]) => clean(row[column]).includes(answerSearch)),
  );
  document.querySelector("#response-count-label").textContent =
    `Showing ${matchingRows.length} of ${rows.length} responses in this view.`;
  document.querySelector("#response-table-head").innerHTML =
    `<tr>${responseColumns.map(([label]) => `<th scope="col">${escapeHtml(label)}</th>`).join("")}</tr>`;
  document.querySelector("#response-table-body").innerHTML = matchingRows.length
    ? matchingRows.map((row) =>
      `<tr>${responseColumns.map(([, column]) => `<td>${escapeHtml(row[column])}</td>`).join("")}</tr>`,
    ).join("")
    : `<tr><td class="empty-table" colspan="${responseColumns.length}">No matching responses.</td></tr>`;
}

function csvCell(value) {
  const text = String(value);
  const safeText = /^[\s\u0000-\u001f]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

function downloadCsv(filename, rows) {
  const contents = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function downloadSummary() {
  const rows = [["Question", "Metric", "Value", "Section"]];
  const sectionName = selectedSection === "all" ? "All sections" : `Section ${selectedSection}`;
  for (const resultCard of document.querySelectorAll(".result-card")) {
    const question = resultCard.querySelector("h3").textContent;
    for (const item of resultCard.querySelectorAll(".stat")) {
      rows.push([question, item.querySelector("span").textContent, item.querySelector("strong").textContent, sectionName]);
    }
    for (const item of resultCard.querySelectorAll(".bar-item")) {
      rows.push([question, item.querySelector(".bar-label").textContent, item.querySelector(".bar-value").textContent, sectionName]);
    }
  }
  downloadCsv(`class-wrapped-results-${selectedSection}.csv`, rows);
}

function downloadResponses() {
  const rows = getFilteredRows().filter((row) =>
    responseColumns.some(([, column]) => clean(row[column]).includes(answerSearch)),
  );
  downloadCsv(`class-survey-responses-${selectedSection}.csv`, [
    responseColumns.map(([label]) => label),
    ...rows.map((row) => responseColumns.map(([, column]) => row[column])),
  ]);
}

function setupTheme() {
  const root = document.documentElement;
  const button = document.querySelector("#theme-toggle");
  const icon = document.querySelector("#theme-icon");
  const label = document.querySelector("#theme-label");

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const nextTheme = theme === "dark" ? "light" : "dark";
    button.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
    icon.textContent = theme === "dark" ? "☼" : "☾";
    label.textContent = `${nextTheme[0].toUpperCase()}${nextTheme.slice(1)} mode`;
  }

  applyTheme(localStorage.getItem("class-wrapped-theme") === "light" ? "light" : "dark");
  button.addEventListener("click", () => {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("class-wrapped-theme", nextTheme);
    applyTheme(nextTheme);
  });
}

function render(rows) {
  const results = document.querySelector("#results");
  const responseCount = document.querySelector("#response-count");
  const summaryCopy = document.querySelector("#summary-copy");
  const status = document.querySelector("#status");

  responseCount.textContent = rows.length.toLocaleString();
  summaryCopy.textContent = selectedSection === "all"
    ? `responses across ${new Set(rows.map((row) => clean(row[columns.section])).filter(Boolean)).size} sections. Every answer is part of the picture.`
    : `responses from Section ${selectedSection}. Every answer is part of the picture.`;

  const drinks = countValues(rows.map((row) => clean(row[columns.drinks])));
  const food = countValues(rows.map((row) => clean(row[columns.food])));

  const sleepBySection = new Map();
  let sleepSkipped = 0;
  for (const row of rows) {
    const raw = row[columns.sleep] ?? "";
    if (!raw.trim()) continue;
    const hours = parseNumber(raw);
    if (hours === null || hours < 0 || hours > 24) {
      sleepSkipped += 1;
      continue;
    }
    const section = clean(row[columns.section]);
    if (!section) continue;
    const values = sleepBySection.get(section) ?? [];
    values.push(hours);
    sleepBySection.set(section, values);
  }
  const sleepEntries = [...sleepBySection.entries()]
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([section, values]) => [`Section ${section}`, values.reduce((sum, value) => sum + value, 0) / values.length]);
  const sleepContent = chart(sleepEntries, (average) => `${average.toFixed(1)} hrs`)
    + `<p class="card-footnote">Blank responses omitted. ${sleepSkipped} non-blank response${sleepSkipped === 1 ? "" : "s"} skipped (not numeric or outside 0–24 hours).</p>`;

  const gitValues = rows.map((row) => (row[columns.git] ?? "").trim())
    .filter((value) => /^[1-5]$/.test(value))
    .map(Number);
  const gitCounts = new Map([1, 2, 3, 4, 5].map((score) => [String(score), 0]));
  gitValues.forEach((value) => gitCounts.set(String(value), gitCounts.get(String(value)) + 1));
  const gitAverage = gitValues.reduce((sum, value) => sum + value, 0) / (gitValues.length || 1);
  const gitContent = stats([
    [gitAverage.toFixed(1), "AVERAGE / 5"],
    [gitValues.length ? median(gitValues) : "—", "MEDIAN"],
    [gitValues.length, "VALID ANSWERS"],
  ]) + chart([...gitCounts.entries()].map(([score, count]) => [`Score ${score}`, count]));

  const appCounts = new Map();
  for (const row of rows) {
    const cell = clean(row[columns.music]);
    const apps = new Set(cell.split(/[;,]/).map((app) => app.trim()).filter(Boolean));
    for (const app of apps) appCounts.set(app, (appCounts.get(app) ?? 0) + 1);
  }
  const musicEntries = [...appCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([app, count]) => [pretty(app), count]);

  const languageAliases = new Map([["py", "python"]]);
  const languages = countValues(rows.map((row) => {
    const answer = clean(row[columns.language]);
    return languageAliases.get(answer) ?? answer;
  })).slice(0, 5).map(([answer, count]) => [pretty(answer), count]);

  const teamAliases = new Map([
    ["chennai super kings", "chennai super kings"],
    ["csk", "chennai super kings"],
    ["royal challengers bengaluru", "royal challengers bengaluru"],
    ["royal challengers bangalore", "royal challengers bengaluru"],
    ["rcb", "royal challengers bengaluru"],
    ["punjab kings", "punjab kings"],
    ["pbks", "punjab kings"],
    ["kolkata knight riders", "kolkata knight riders"],
    ["kkr", "kolkata knight riders"],
    ["mumbai indians", "mumbai indians"],
    ["mi", "mumbai indians"],
    ["delhi capitals", "delhi capitals"],
    ["dc", "delhi capitals"],
    ["rajasthan royals", "rajasthan royals"],
    ["rr", "rajasthan royals"],
    ["sunrisers hyderabad", "sunrisers hyderabad"],
    ["srh", "sunrisers hyderabad"],
    ["gujarat titans", "gujarat titans"],
    ["gt", "gujarat titans"],
    ["lucknow super giants", "lucknow super giants"],
    ["lsg", "lucknow super giants"],
  ]);
  const teams = countValues(rows.map((row) => {
    const answer = clean(row[columns.team]);
    return teamAliases.get(answer) ?? answer;
  })).slice(0, 3).map(([answer, count]) => [pretty(answer), count]);

  const aiOptions = ["yes", "sometimes", "no"];
  const aiCounts = new Map(aiOptions.map((option) => [option, 0]));
  for (const row of rows) {
    const answer = clean(row[columns.ai]);
    if (aiCounts.has(answer)) aiCounts.set(answer, aiCounts.get(answer) + 1);
  }
  const aiTotal = [...aiCounts.values()].reduce((sum, count) => sum + count, 0);
  const aiEntries = aiOptions.map((option) => [
    pretty(option),
    aiTotal ? aiCounts.get(option) / aiTotal * 100 : 0,
  ]);

  results.innerHTML = [
    card(1, "Tea, coffee or neither?", "The most popular pick, after cleaning spaces and casing.", chart(drinks.map(([answer, count]) => [pretty(answer), count]))),
    card(2, "Biryani, dosa or pizza?", "What would we happily eat forever?", chart(food.map(([answer, count]) => [pretty(answer), count]))),
    card(3, "Which section sleeps the most?", "Average hours of sleep last night, grouped by section.", sleepContent, "HOURS / SECTION"),
    card(4, "How comfortable are we with Git?", "A 1–5 scale: the class average, middle score and spread.", gitContent, "1–5 SCALE"),
    card(5, "Which music app wins?", "Number of students who selected each app. Multi-select answers count once per app.", chart(musicEntries.map(([app, count]) => [app, count]))),
    card(6, "The class's favourite language?", "Our top five free-text answers. “py” is grouped with Python.", chart(languages)),
    card(7, "Which IPL team has the most fans?", "Top three teams, with common short names grouped together.", chart(teams)),
    card(8, "Who already uses AI for coding?", "Share of valid Yes / Sometimes / No answers.", aiChart(aiEntries, aiTotal), "VALID ANSWERS"),
  ].join("");

  renderResponseTable(rows);
  status.textContent = "";
}

function setupDashboard() {
  const sectionFilter = document.querySelector("#section-filter");
  const sections = [...new Set(surveyRows.map((row) => clean(row[columns.section])).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  sectionFilter.innerHTML = `<option value="all">All sections</option>${sections.map((section) =>
    `<option value="${escapeHtml(section)}">Section ${escapeHtml(pretty(section))}</option>`,
  ).join("")}`;
  sectionFilter.addEventListener("change", () => {
    selectedSection = sectionFilter.value;
    render(getFilteredRows());
  });

  document.querySelector("#response-search").addEventListener("input", (event) => {
    answerSearch = clean(event.target.value);
    renderResponseTable(getFilteredRows());
  });
  document.querySelector("#download-summary").addEventListener("click", downloadSummary);
  document.querySelector("#download-responses").addEventListener("click", downloadResponses);
}

async function loadSurvey() {
  const status = document.querySelector("#status");
  try {
    const response = await fetch(CSV_URL);
    if (!response.ok) throw new Error(`Could not load the survey CSV (HTTP ${response.status}).`);
    surveyRows = parseCsv(await response.text());
    const missingColumns = [...Object.values(columns), ...responseColumns.map(([, column]) => column)]
      .filter((column, index, list) => list.indexOf(column) === index)
      .filter((column) => !(column in (surveyRows[0] ?? {})));
    if (missingColumns.length) {
      throw new Error(`The CSV is missing expected column${missingColumns.length === 1 ? "" : "s"}: ${missingColumns.join(", ")}`);
    }
    setupDashboard();
    render(surveyRows);
  } catch (error) {
    status.textContent = `${error.message} Start a local web server in the csv-parser folder to view the dashboard.`;
    status.classList.add("error");
  }
}

setupTheme();
loadSurvey();
