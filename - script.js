
let rows = 50;
let cols = 15;

const savedData = localStorage.getItem("excelWorkbook");

let data = savedData ? JSON.parse(savedData) : {
    A1: "Product",
    B1: "Sales",
    A2: "Apple",
    B2: "100",
    A3: "Banana",
    B3: "200",
    A4: "Mango",
    B4: "300",
    A5: "Orange",
    B5: "150",
    A6: "Grapes",
    B6: "250"
};

let selectedRow = 0;
let selectedCol = 0;
let myChart = null;
let formatting = {};

// Convert column number to Excel letters
function colName(number) {
    let name = "";

    while (number >= 0) {
        name = String.fromCharCode(number % 26 + 65) + name;
        number = Math.floor(number / 26) - 1;
    }

    return name;
}

function cellKey(row, col) {
    return colName(col) + (row + 1);
}

// Convert Excel column letters to number
function colNumber(letters) {
    let result = 0;

    for (const letter of letters) {
        result = result * 26 + letter.charCodeAt(0) - 64;
    }

    return result - 1;
}

// Calculate cell values and formulas
function calculate(row, col, visited = new Set()) {
    const key = cellKey(row, col);
    const raw = String(data[key] ?? "");

    if (!raw.startsWith("=")) {
        if (raw.trim() !== "" && !isNaN(raw)) {
            return Number(raw);
        }

        return raw;
    }

    if (visited.has(key)) return "#CYCLE!";

    visited.add(key);

    let formula = raw.slice(1).toUpperCase();

    // SUM, AVERAGE, MIN and MAX
    formula = formula.replace(
        /(SUM|AVERAGE|MIN|MAX)\(([A-Z]+\d+):([A-Z]+\d+)\)/g,
        (match, operation, start, end) => {
            const a = start.match(/^([A-Z]+)(\d+)$/);
            const b = end.match(/^([A-Z]+)(\d+)$/);

            const startCol = colNumber(a[1]);
            const endCol = colNumber(b[1]);
            const startRow = Number(a[2]) - 1;
            const endRow = Number(b[2]) - 1;

            let values = [];

            for (let r = Math.min(startRow, endRow);
                 r <= Math.max(startRow, endRow); r++) {

                for (let c = Math.min(startCol, endCol);
                     c <= Math.max(startCol, endCol); c++) {

                    const value = calculate(r, c, new Set(visited));

                    if (typeof value === "number") {
                        values.push(value);
                    }
                }
            }

            if (!values.length) return "0";

            if (operation === "SUM") {
                return values.reduce((a, b) => a + b, 0);
            }

            if (operation === "AVERAGE") {
                return values.reduce((a, b) => a + b, 0) / values.length;
            }

            if (operation === "MIN") return Math.min(...values);

            return Math.max(...values);
        }
    );

    // Replace individual cell references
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

    // Allow basic mathematical expressions only
    if (!/^[0-9+\-*/().\s]+$/.test(formula)) {
        return "#ERROR!";
    }

    try {
        const result = Function(
            '"use strict"; return (' + formula + ')'
        )();

        return Number.isFinite(result) ? result : "#ERROR!";
    } catch {
        return "#ERROR!";
    }
}

// Save workbook in browser
function saveData() {
    localStorage.setItem("excelWorkbook", JSON.stringify(data));
}

// Draw spreadsheet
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
                        aria-label="${key}"
                    >
                </td>
            `;
        }

        html += "</tr>";
    }

    html += "</tbody>";
    table.innerHTML = html;
    updateSelectedCell();
}

// Update formula bar
function updateSelectedCell() {
    const key = cellKey(selectedRow, selectedCol);

    document.getElementById("cellName").value = key;
    document.getElementById("formulaBar").value = data[key] ?? "";
}

// Refresh calculated values without replacing the active input
function refreshCells() {
    document.querySelectorAll("#spreadsheet input").forEach(input => {
        const r = Number(input.dataset.row);
        const c = Number(input.dataset.col);

        if (r === selectedRow && c === selectedCol) return;

        input.value = calculate(r, c);
    });

    saveData();
    updateChart();
}

// Select a cell
document.getElementById("spreadsheet").addEventListener("focusin", event => {
    if (event.target.tagName !== "INPUT") return;

    selectedRow = Number(event.target.dataset.row);
    selectedCol = Number(event.target.dataset.col);

    updateSelectedCell();
});

// Edit cells
document.getElementById("spreadsheet").addEventListener("input", event => {
    if (event.target.tagName !== "INPUT") return;

    selectedRow = Number(event.target.dataset.row);
    selectedCol = Number(event.target.dataset.col);

    const key = cellKey(selectedRow, selectedCol);

    data[key] = event.target.value;

    updateSelectedCell();
    refreshCells();
});

// Edit using formula bar
document.getElementById("formulaBar").addEventListener("input", event => {
    const key = cellKey(selectedRow, selectedCol);

    data[key] = event.target.value;

    const cell = document.querySelector(
        `[data-row="${selectedRow}"][data-col="${selectedCol}"]`
    );

    if (cell) cell.value = event.target.value;

    refreshCells();
});

// Add row
function addRow() {
    rows++;
    renderSheet();
}

// Add column
function addColumn() {
    cols++;
    renderSheet();
}

// Basic formatting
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

    if (type === "color") {
        cell.style.color =
            cell.style.color === "red" ? "#222" : "red";
    }
}

// Read a spreadsheet range such as A2:A6
function readRange(range) {
    const match = range.trim().toUpperCase().match(
        /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/
    );

    if (!match) return null;

    const startCol = colNumber(match[1]);
    const startRow = Number(match[2]) - 1;
    const endCol = colNumber(match[3]);
    const endRow = Number(match[4]) - 1;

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

// Create graph
function createChart() {
    const labels = readRange(
        document.getElementById("labelRange").value
    );

    const values = readRange(
        document.getElementById("valueRange").value
    );

    if (!labels || !values || labels.length !== values.length) {
        alert("Please enter valid ranges with the same number of cells.");
        return;
    }

    const validData = labels.map((label, index) => ({
        label: String(label),
        value: values[index]
    })).filter(item =>
        item.label !== "" &&
        typeof item.value === "number"
    );

    if (!validData.length) {
        alert("No valid graph data found. Enter labels and numbers first.");
        return;
    }

    const type = document.getElementById("chartType").value;

    if (myChart) {
        myChart.destroy();
    }

    myChart = new Chart(
        document.getElementById("myChart"),
        {
            type: type,

            data: {
                labels: validData.map(item => item.label),

                datasets: [{
                    label: "Spreadsheet Data",
                    data: validData.map(item => item.value),

                    backgroundColor: [
                        "#107c41",
                        "#4285f4",
                        "#fbbc04",
                        "#ea4335",
                        "#9b59b6",
                        "#ff8c42",
                        "#26a69a"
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
                    legend: {
                        display: true
                    }
                },

                scales: ["pie", "doughnut"].includes(type)
                    ? {}
                    : {
                        y: {
                            beginAtZero: true
                        }
                    }
            }
        }
    );
}

// Update existing graph after editing data
function updateChart() {
    if (!myChart) return;

    const labels = readRange(
        document.getElementById("labelRange").value
    );

    const values = readRange(
        document.getElementById("valueRange").value
    );

    if (!labels || !values || labels.length !== values.length) return;

    const validData = labels.map((label, index) => ({
        label: String(label),
        value: values[index]
    })).filter(item =>
        item.label !== "" &&
        typeof item.value === "number"
    );

    myChart.data.labels = validData.map(item => item.label);
    myChart.data.datasets[0].data = validData.map(item => item.value);

    myChart.update();
}

// Export spreadsheet as CSV
function downloadCSV() {
    let lines = [];

    for (let r = 0; r < rows; r++) {
        let line = [];

        for (let c = 0; c < cols; c++) {
            const value = calculate(r, c);
            line.push(
                '"' + String(value).replace(/"/g, '""') + '"'
            );
        }

        lines.push(line.join(","));
    }

    const blob = new Blob(
        ["\uFEFF" + lines.join("\r\n")],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
        (document.getElementById("fileName").value || "Workbook") + ".csv";

    link.click();
    URL.revokeObjectURL(url);
}

// Start a new workbook
function newWorkbook() {
    if (!confirm("Create a new workbook? Your current data will be cleared.")) {
        return;
    }

    data = {};
    rows = 50;
    cols = 15;

    if (myChart) {
        myChart.destroy();
        myChart = null;
    }

    saveData();
    renderSheet();

    document.getElementById("status").textContent = "New workbook";
}

// Initialize
renderSheet();
