
let rows = 50;
let cols = 15;

let data = JSON.parse(localStorage.getItem("excelWorkbook")) || {
    A1: "Product",
    B1: "Sales"
};

let selectedRow = 0;
let selectedCol = 0;
let myChart = null;

// Convert column number to Excel letters
function colName(n) {
    let name = "";
    while (n >= 0) {
        name = String.fromCharCode(n % 26 + 65) + name;
        n = Math.floor(n / 26) - 1;
    }
    return name;
}

function colNumber(letters) {
    let result = 0;
    for (const letter of letters) {
        result = result * 26 + letter.charCodeAt(0) - 64;
    }
    return result - 1;
}

function cellKey(r, c) {
    return colName(c) + (r + 1);
}

// Calculate formulas
function calculate(r, c, visited = new Set()) {
    const key = cellKey(r, c);
    const raw = String(data[key] ?? "");

    if (!raw.startsWith("=")) {
        if (raw.trim() !== "" && !isNaN(raw)) return Number(raw);
        return raw;
    }

    if (visited.has(key)) return "#CYCLE!";
    visited.add(key);

    let formula = raw.slice(1).toUpperCase();

    formula = formula.replace(
        /(SUM|AVERAGE|MIN|MAX)\(([A-Z]+\d+):([A-Z]+\d+)\)/g,
        (match, operation, start, end) => {
            const a = start.match(/^([A-Z]+)(\d+)$/);
            const b = end.match(/^([A-Z]+)(\d+)$/);

            const values = [];

            for (let r = Math.min(+a[2], +b[2]) - 1;
                 r <= Math.max(+a[2], +b[2]) - 1; r++) {
                for (let c = Math.min(colNumber(a[1]), colNumber(b[1]));
                     c <= Math.max(colNumber(a[1]), colNumber(b[1])); c++) {
                    const value = calculate(r, c, new Set(visited));
                    if (typeof value === "number") values.push(value);
                }
            }

            if (!values.length) return "0";
            if (operation === "SUM") return values.reduce((a, b) => a + b, 0);
            if (operation === "AVERAGE") return values.reduce((a, b) => a + b, 0) / values.length;
            if (operation === "MIN") return Math.min(...values);
            return Math.max(...values);
        }
    );

    formula = formula.replace(
        /\b([A-Z]+)(\d+)\b/g,
        (match, letters, number) => {
            const value = calculate(
                Number(number) - 1,
                colNumber(letters),
                new Set(visited)
            );
            return typeof value === "number" ? value : 0;
        }
    );

    if (!/^[0-9+\-*/().\s]+$/.test(formula)) return "#ERROR!";

    try {
        const result = Function('"use strict";return (' + formula + ')')();
        return Number.isFinite(result) ? result : "#ERROR!";
    } catch {
        return "#ERROR!";
    }
}

// Save data
function saveData() {
    localStorage.setItem("excelWorkbook", JSON.stringify(data));
}

// Display spreadsheet
function renderSheet() {
    const table = document.getElementById("spreadsheet");

    let html = "<thead><tr><th></th>";

    for (let c = 0; c < cols; c++) {
        html += `<th>${colName(c)}</th>`;
    }

    html += "</tr></thead><tbody>";

    for (let r = 0; r < rows; r++) {
        html += `<tr><th>${r + 1}</th>`;

        for (let c = 0; c < cols; c++) {
            const key = cellKey(r, c);
            const value = calculate(r, c);

            const safe = String(value)
                .replace(/&/g, "&amp;")
                .replace(/"/g, "&quot;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;");

            html += `
                <td>
                    <input
                        data-row="${r}"
                        data-col="${c}"
                        value="${safe}"
                        autocomplete="off"
                    >
                </td>
            `;
        }

        html += "</tr>";
    }

    html += "</tbody>";
    table.innerHTML = html;
    updateFormulaBar();
}

// Update selected cell information
function updateFormulaBar() {
    const key = cellKey(selectedRow, selectedCol);

    document.getElementById("cellName").value = key;
    document.getElementById("formulaBar").value = data[key] ?? "";
}

// Select a cell
document.getElementById("spreadsheet").addEventListener("focusin", e => {
    if (e.target.tagName !== "INPUT") return;

    selectedRow = Number(e.target.dataset.row);
    selectedCol = Number(e.target.dataset.col);

    updateFormulaBar();
});

// Enter data directly into cells
document.getElementById("spreadsheet").addEventListener("input", e => {
    if (e.target.tagName !== "INPUT") return;

    selectedRow = Number(e.target.dataset.row);
    selectedCol = Number(e.target.dataset.col);

    const key = cellKey(selectedRow, selectedCol);

    data[key] = e.target.value;

    updateFormulaBar();
    saveData();
    updateCalculatedCells();
});

// Update formula bar
document.getElementById("formulaBar").addEventListener("input", e => {
    const key = cellKey(selectedRow, selectedCol);
    data[key] = e.target.value;

    const cell = document.querySelector(
        `[data-row="${selectedRow}"][data-col="${selectedCol}"]`
    );

    if (cell) cell.value = e.target.value;

    saveData();
    updateCalculatedCells();
});

// Refresh formulas and graph without removing typed inputs
function updateCalculatedCells() {
    document.querySelectorAll("#spreadsheet input").forEach(input => {
        const r = Number(input.dataset.row);
        const c = Number(input.dataset.col);

        if (r === selectedRow && c === selectedCol) return;

        input.value = calculate(r, c);
    });

    updateChart();
}

// Add more rows
function addRow() {
    rows++;
    renderSheet();
}

// Add more columns
function addColumn() {
    cols++;
    renderSheet();
}

// Format selected cell
function formatCell(type) {
    const cell = document.querySelector(
        `[data-row="${selectedRow}"][data-col="${selectedCol}"]`
    );

    if (!cell) return;

    if (type === "bold") {
        cell.style.fontWeight =
            cell.style.fontWeight === "bold" ? "normal" : "bold";
    }

    if (type === "italic") {
        cell.style.fontStyle =
            cell.style.fontStyle === "italic" ? "normal" : "italic";
    }

    if (type === "underline") {
        cell.style.textDecoration =
            cell.style.textDecoration === "underline" ? "none" : "underline";
    }

    if (["left", "center", "right"].includes(type)) {
        cell.style.textAlign = type;
    }
}

// Read a range such as A2:A10
function readRange(range) {
    const match = range.trim().toUpperCase().match(
        /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/
    );

    if (!match) return null;

    const startCol = colNumber(match[1]);
    const endCol = colNumber(match[3]);
    const startRow = Number(match[2]) - 1;
    const endRow = Number(match[4]) - 1;

    if (
        startCol >= cols || endCol >= cols ||
        startRow < 0 || endRow < 0 ||
        startRow >= rows || endRow >= rows
    ) return null;

    const values = [];

    for (let r = Math.min(startRow, endRow);
         r <= Math.max(startRow, endRow); r++) {
        for (let c = Math.min(startCol, endCol);
             c <= Math.max(startCol, endCol); c++) {
            values.push(calculate(r, c));
        }
    }

    return values;
}

// Create graph from spreadsheet data
function createChart() {
    const labels = readRange(document.getElementById("labelRange").value);
    const values = readRange(document.getElementById("valueRange").value);

    if (!labels || !values || labels.length !== values.length) {
        alert("Enter valid ranges with the same number of cells.");
        return;
    }

    const valid = labels.map((label, i) => ({
        label: String(label),
        value: values[i]
    })).filter(item =>
        item.label.trim() !== "" &&
        typeof item.value === "number" &&
        Number.isFinite(item.value)
    );

    if (!valid.length) {
        alert("Please enter product names and numeric sales data.");
        return;
    }

    if (myChart) myChart.destroy();

    const type = document.getElementById("chartType").value;

    myChart = new Chart(document.getElementById("myChart"), {
        type,

        data: {
            labels: valid.map(item => item.label),
            datasets: [{
                label: "Sales",
                data: valid.map(item => item.value),
                backgroundColor: [
                    "#107c41", "#4285f4", "#fbbc04",
                    "#ea4335", "#9b59b6", "#ff8c42",
                    "#26a69a", "#795548"
                ],
                borderColor: "#107c41",
                borderWidth: 2,
                tension: 0.3
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true }
            },
            scales: ["pie", "doughnut"].includes(type)
                ? {}
                : { y: { beginAtZero: true } }
        }
    });
}

// Update graph when data changes
function updateChart() {
    if (!myChart) return;

    const labels = readRange(document.getElementById("labelRange").value);
    const values = readRange(document.getElementById("valueRange").value);

    if (!labels || !values || labels.length !== values.length) return;

    const valid = labels.map((label, i) => ({
        label: String(label),
        value: values[i]
    })).filter(item =>
        item.label.trim() !== "" &&
        typeof item.value === "number" &&
        Number.isFinite(item.value)
    );

    myChart.data.labels = valid.map(item => item.label);
    myChart.data.datasets[0].data = valid.map(item => item.value);
    myChart.update();
}

// Export CSV
function downloadCSV() {
    let lines = [];

    for (let r = 0; r < rows; r++) {
        let line = [];

        for (let c = 0; c < cols; c++) {
            const value = calculate(r, c);
            line.push('"' + String(value).replace(/"/g, '""') + '"');
        }

        lines.push(line.join(","));
    }

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
        type: "text/csv;charset=utf-8;"
    });

    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.href = url;
    link.download = "My-Workbook.csv";
    link.click();

    URL.revokeObjectURL(url);
}

// Create new workbook
function newWorkbook() {
    if (!confirm("Clear all spreadsheet data?")) return;

    data = {};
    rows = 50;
    cols = 15;

    if (myChart) {
        myChart.destroy();
        myChart = null;
    }

    saveData();
    renderSheet();
}

// Start website
renderSheet();
