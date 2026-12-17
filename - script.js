
let rows = 50;
let cols = 15;
let data = {};
let selectedRow = 0;
let selectedCol = 0;

function colName(n) {
    let result = "";
    while (n >= 0) {
        result = String.fromCharCode(n % 26 + 65) + result;
        n = Math.floor(n / 26) - 1;
    }
    return result;
}

function key(r, c) {
    return colName(c) + (r + 1);
}

function calculate(r, c, visited = new Set()) {
    let cell = key(r, c);
    let value = data[cell] || "";

    if (!value.startsWith("=")) {
        return value !== "" && !isNaN(value) ? Number(value) : value;
    }

    if (visited.has(cell)) return "#CYCLE!";
    visited.add(cell);

    let formula = value.slice(1).toUpperCase();

    formula = formula.replace(
        /(SUM|AVERAGE|MIN|MAX)\(([A-Z]+\d+):([A-Z]+\d+)\)/g,
        (match, operation, start, end) => {
            let a = start.match(/^([A-Z]+)(\d+)$/);
            let b = end.match(/^([A-Z]+)(\d+)$/);

            let toCol = letters =>
                [...letters].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1;

            let values = [];

            for (let y = Math.min(+a[2], +b[2]) - 1;
                 y <= Math.max(+a[2], +b[2]) - 1; y++) {
                for (let x = Math.min(toCol(a[1]), toCol(b[1]));
                     x <= Math.max(toCol(a[1]), toCol(b[1])); x++) {
                    let v = calculate(y, x, new Set(visited));
                    if (typeof v === "number") values.push(v);
                }
            }

            if (!values.length) return 0;
            if (operation === "SUM") return values.reduce((a, b) => a + b, 0);
            if (operation === "AVERAGE") return values.reduce((a, b) => a + b, 0) / values.length;
            if (operation === "MIN") return Math.min(...values);
            return Math.max(...values);
        }
    );

    formula = formula.replace(
        /([A-Z]+)(\d+)/g,
        (match, letters, number) => {
            let col = [...letters].reduce(
                (n, x) => n * 26 + x.charCodeAt(0) - 64, 0
            ) - 1;

            let v = calculate(Number(number) - 1, col, new Set(visited));
            return typeof v === "number" ? v : 0;
        }
    );

    if (!/^[\d+\-*/().\s]+$/.test(formula)) return "#ERROR!";

    try {
        let result = Function('"use strict";return (' + formula + ')')();
        return Number.isFinite(result) ? result : "#ERROR!";
    } catch {
        return "#ERROR!";
    }
}

function render() {
    let html = "<tr><th></th>";

    for (let c = 0; c < cols; c++) {
        html += `<th>${colName(c)}</th>`;
    }

    html += "</tr>";

    for (let r = 0; r < rows; r++) {
        html += `<tr><th>${r + 1}</th>`;

        for (let c = 0; c < cols; c++) {
            let value = calculate(r, c);
            let safe = String(value)
                .replace(/&/g, "&amp;")
                .replace(/"/g, "&quot;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;");

            html += `
                <td>
                    <input data-r="${r}" data-c="${c}" value="${safe}">
                </td>
            `;
        }

        html += "</tr>";
    }

    document.getElementById("spreadsheet").innerHTML = html;
    document.getElementById("cellName").value = key(selectedRow, selectedCol);
    document.getElementById("formulaBar").value =
        data[key(selectedRow, selectedCol)] || "";
}

document.getElementById("spreadsheet").addEventListener("focusin", e => {
    if (e.target.tagName !== "INPUT") return;

    selectedRow = +e.target.dataset.r;
    selectedCol = +e.target.dataset.c;

    document.getElementById("cellName").value = key(selectedRow, selectedCol);
    document.getElementById("formulaBar").value =
        data[key(selectedRow, selectedCol)] || "";
});

document.getElementById("spreadsheet").addEventListener("input", e => {
    if (e.target.tagName !== "INPUT") return;

    selectedRow = +e.target.dataset.r;
    selectedCol = +e.target.dataset.c;

    data[key(selectedRow, selectedCol)] = e.target.value;

    document.getElementById("formulaBar").value = e.target.value;
    render();

    document.querySelector(
        `[data-r="${selectedRow}"][data-c="${selectedCol}"]`
    )?.focus();
});

document.getElementById("formulaBar").addEventListener("change", e => {
    data[key(selectedRow, selectedCol)] = e.target.value;
    render();
});

function addRow() {
    rows++;
    render();
}

function addColumn() {
    cols++;
    render();
}

function format(type) {
    let input = document.querySelector(
        `[data-r="${selectedRow}"][data-c="${selectedCol}"]`
    );

    if (!input) return;

    if (type === "bold") {
        input.style.fontWeight =
            input.style.fontWeight === "bold" ? "normal" : "bold";
    }

    if (type === "italic") {
        input.style.fontStyle =
            input.style.fontStyle === "italic" ? "normal" : "italic";
    }

    if (type === "underline") {
        input.style.textDecoration =
            input.style.textDecoration === "underline" ? "none" : "underline";
    }

    if (["left", "center", "right"].includes(type)) {
        input.style.textAlign = type;
    }
}

function downloadCSV() {
    let lines = [];

    for (let r = 0; r < rows; r++) {
        let line = [];

        for (let c = 0; c < cols; c++) {
            let value = calculate(r, c);
            line.push('"' + String(value).replace(/"/g, '""') + '"');
        }

        lines.push(line.join(","));
    }

    let blob = new Blob([lines.join("\r\n")], {
        type: "text/csv;charset=utf-8;"
    });

    let link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "My-Workbook.csv";
    link.click();
    URL.revokeObjectURL(link.href);
}

render();
