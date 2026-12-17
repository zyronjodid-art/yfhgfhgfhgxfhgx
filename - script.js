
let myChart = null;

function createChart() {
    const labels = [];
    const values = [];

    // Column A = Labels
    // Column B = Numbers
    for (let r = 1; r < rows; r++) {
        const label = calculate(r, 0);
        const value = calculate(r, 1);

        if (label !== "" && value !== "" &&
            !isNaN(Number(value))) {
            labels.push(String(label));
            values.push(Number(value));
        }
    }

    if (labels.length === 0) {
        alert("Enter labels in column A and numbers in column B first.");
        return;
    }

    const type = document.getElementById("chartType").value;
    const ctx = document.getElementById("myChart");

    if (myChart) {
        myChart.destroy();
    }

    myChart = new Chart(ctx, {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                label: "Spreadsheet Data",
                data: values,
                backgroundColor: [
                    "#107c41",
                    "#4285f4",
                    "#fbbc04",
                    "#ea4335",
                    "#9b59b6",
                    "#ff8c42"
                ],
                borderColor: "#107c41",
                borderWidth: 2,
                fill: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true
                }
            }
        }
    });
}
