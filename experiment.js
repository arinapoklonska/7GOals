
 // Генерація тестових даних
function generateData(size) {

    const tasks = new Uint8Array(size);

    for (let i = 0; i < size; i++) {
        tasks[i] = Math.random() < 0.5 ? 0 : 1;
    }

    return tasks;
}

// Послідовний алгоритм
function sequentialCalculation(tasks) {

    let completed = 0;

    for (let i = 0; i < tasks.length; i++) {

        if (tasks[i] === 1) {
            completed++;
        }
    }

    return {
        total: tasks.length,
        completed: completed
    };
}

// Паралельний алгоритм
async function parallelCalculation(tasks, workerCount) {

    // Код, який виконуватиметься у кожному воркері
    const workerCode = `
        self.onmessage = function(event) {

            const tasks = event.data;
            let completed = 0;

            for (let i = 0; i < tasks.length; i++) {

                if (tasks[i] === 1) {
                    completed++;
                }
            }

            self.postMessage({
                total: tasks.length,
                completed: completed
            });
        };
    `;

    // Створення скрипту воркера в пам'яті
    const blob = new Blob(
        [workerCode],
        { type: "application/javascript" }
    );

    const workerURL = URL.createObjectURL(blob);

    // Визначення розміру частини масиву
    const chunkSize = Math.ceil(
        tasks.length / workerCount
    );

    const promises = [];
    const workers = [];

    try {

        for (let i = 0; i < workerCount; i++) {

            const start = i * chunkSize;

            const end = Math.min(
                start + chunkSize,
                tasks.length
            );

            // Виділення частини масиву
            const chunk = tasks.slice(start, end);

            // Створення Web Worker
            const worker = new Worker(workerURL);

            workers.push(worker);

            const promise = new Promise((resolve, reject) => {

                // Отримання результату
                worker.onmessage = function(event) {
                    resolve(event.data);
                };

                // Обробка помилок
                worker.onerror = function(event) {

                    console.error("Помилка воркера:", event);

                    reject(new Error(
                        event.message || "Помилка Web Worker"
                    ));
                };

                worker.onmessageerror = function() {

                    reject(new Error(
                        "Помилка передавання даних"
                    ));
                };

                // Передавання частини масиву воркеру
                worker.postMessage(chunk, [chunk.buffer]);
            });

            promises.push(promise);
        }

        // Очікування завершення всіх воркерів
        const results = await Promise.all(promises);

        let total = 0;
        let completed = 0;

        // Об'єднання часткових результатів
        results.forEach(result => {

            total += result.total;
            completed += result.completed;
        });

        return {
            total: total,
            completed: completed
        };

    } finally {

        // Завершення роботи воркерів
        workers.forEach(worker => worker.terminate());

        // Звільнення пам'яті
        URL.revokeObjectURL(workerURL);
    }
}

// Визначення медіани вимірювань
function median(values) {

    const sorted = [...values].sort((a, b) => a - b);

    return sorted[Math.floor(sorted.length / 2)];
}

// Запуск експерименту
document.getElementById("runExperiment").onclick =
    async function() {

    const button = this;

    const status =
        document.getElementById("experimentStatus");

    // Отримання параметрів експерименту
    const size = Number(
        document.getElementById("dataSize").value
    );

    const workerCount = Number(
        document.getElementById("workerCount").value
    );

    button.disabled = true;

    status.textContent = "Виконуються обчислення...";

    try {

        // Перевірка підтримки Web Workers
        if (typeof Worker === "undefined") {

            throw new Error(
                "Браузер не підтримує Web Workers"
            );
        }

        // Генерація однакових даних для обох алгоритмів
        const tasks = generateData(size);

        const sequentialTimes = [];
        const parallelTimes = [];

        let sequentialResult;
        let parallelResult;

        // Попередній запуск послідовного алгоритму
        sequentialCalculation(tasks);

        // П'ять повторних вимірювань
        for (let i = 0; i < 5; i++) {

            // Послідовне обчислення
            const startSequential = performance.now();

            sequentialResult =
                sequentialCalculation(tasks);

            const endSequential = performance.now();

            sequentialTimes.push(
                endSequential - startSequential
            );

            // Паралельне обчислення
            const startParallel = performance.now();

            parallelResult =
                await parallelCalculation(tasks, workerCount);

            const endParallel = performance.now();

            parallelTimes.push(
                endParallel - startParallel
            );

            // Перевірка правильності результатів
            if (
                sequentialResult.total !== parallelResult.total ||
                sequentialResult.completed !== parallelResult.completed
            ) {

                throw new Error(
                    "Результати алгоритмів не збігаються!"
                );
            }
        }

        // Визначення медіанного часу виконання
        const sequentialTime = median(sequentialTimes);
        const parallelTime = median(parallelTimes);

        const validTimes =
            sequentialTime > 0 && parallelTime > 0;

        // Розрахунок коефіцієнта прискорення
        const speedup = validTimes
            ? sequentialTime / parallelTime
            : null;

        // Розрахунок коефіцієнта ефективності
        const efficiency = validTimes
            ? speedup / workerCount * 100
            : null;

        const speedupText = validTimes
            ? speedup.toFixed(4)
            : "—";

        const efficiencyText = validTimes
            ? efficiency.toFixed(2)
            : "—";

        // Відображення часу послідовного алгоритму
        document.getElementById("sequentialTime").textContent =
            sequentialTime.toFixed(3);

        // Відображення часу паралельного алгоритму
        document.getElementById("parallelTime").textContent =
            parallelTime.toFixed(3);

        // Відображення прискорення
        document.getElementById("speedup").textContent =
            speedupText;

        // Відображення ефективності
        document.getElementById("efficiency").textContent =
            validTimes ? efficiencyText + "%" : "—";

        // Відображення результатів підрахунку
        document.getElementById("calculationResult").textContent =
            `Усього завдань: ${sequentialResult.total}. ` +
            `Виконано: ${sequentialResult.completed}. ` +
            `Не виконано: ${
                sequentialResult.total -
                sequentialResult.completed
            }. Результати алгоритмів збігаються.`;

        // Формування висновку
        let conclusion;

        if (!validTimes) {

            conclusion =
                "Тривалість обчислення занадто мала для " +
                "точного вимірювання. Збільш кількість записів.";

        } else if (speedup > 1) {

            conclusion =
                "Паралельний алгоритм виконав обчислення швидше.";

        } else if (speedup < 1) {

            conclusion =
                "Послідовний алгоритм виявився швидшим. " +
                "Додаткові витрати на створення Web Workers, " +
                "розподіл та передавання даних перевищили " +
                "виграш від розпаралелювання.";

        } else {

            conclusion =
                "Обидва алгоритми мають однаковий час виконання.";
        }

        document.getElementById("conclusion").textContent =
            conclusion;

        // Створення нового рядка таблиці
        const row = document.createElement("tr");

        const values = [
            size.toLocaleString("uk-UA"),
            workerCount,
            sequentialTime.toFixed(3),
            parallelTime.toFixed(3),
            speedupText,
            efficiencyText
        ];

        // Заповнення комірок таблиці
        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        });

        // Додавання результатів до історії вимірювань
        document.getElementById("resultsBody").appendChild(row);

        status.textContent =
            "Експеримент завершено. Виконано 5 вимірювань.";

    } catch (error) {

        status.textContent = "Помилка: " + error.message;

        console.error(error);

    } finally {

        button.disabled = false;
    }
};
