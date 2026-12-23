
// Масиви даних
let tasks = [];
let habits = [];
let habitLogs = [];
let currentFilter = "all";

// Елементи сторінки
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");

const habitForm = document.getElementById("habitForm");
const habitInput = document.getElementById("habitInput");
const habitList = document.getElementById("habitList");

// Виведення повідомлень про помилки
function showError(error) {
    const message = document.getElementById("message");
    message.textContent = "Помилка: " + error.message;
    message.className = "error";
    console.error(error);
}

// Отримання поточної дати
function getToday() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Відображення дати
function showDate() {
    const date = new Date();

    document.getElementById("currentDate").textContent =
        date.toLocaleDateString("uk-UA", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.querySelectorAll("#weekDays span").forEach(day => {
        day.classList.toggle(
            "today",
            Number(day.dataset.day) === date.getDay()
        );
    });
}

// Перевірка авторизації
async function init() {
    try {
        const { data, error } = await db.auth.getUser();

        if (error || !data.user) {
            window.location.href = "login.html";
            return;
        }

        document.getElementById("userEmail").textContent =
            data.user.email;

        showDate();
        await loadData();

    } catch (error) {
        showError(error);
    }
}

// Завантаження даних із Supabase
async function loadData() {

    const results = await Promise.all([
        db.from("tasks")
            .select("*")
            .order("id"),

        db.from("habits")
            .select("*")
            .order("id"),

        db.from("habit_logs")
            .select("*")
            .eq("completed_date", getToday())
    ]);

    for (const result of results) {
        if (result.error) {
            throw result.error;
        }
    }

    tasks = results[0].data;
    habits = results[1].data;
    habitLogs = results[2].data;

    renderTasks();
    renderHabits();
    updateStatistics();
}

// Виконання операції з базою даних
async function changeData(query) {
    try {
        const { error } = await query;

        if (error) {
            throw error;
        }

        await loadData();

        document.getElementById("message").textContent = "";

        return true;

    } catch (error) {
        showError(error);
        renderTasks();
        renderHabits();
        return false;
    }
}

// Додавання завдання
taskForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const title = taskInput.value.trim();

    if (title === "") return;

    const button = taskForm.querySelector("button");
    button.disabled = true;

    const success = await changeData(
        db.from("tasks").insert({
            title: title,
            completed: false
        })
    );

    if (success) {
        taskInput.value = "";
    }

    button.disabled = false;
});

// Зміна стану завдання
async function toggleTask(id, completed) {
    await changeData(
        db.from("tasks")
            .update({ completed: completed })
            .eq("id", id)
    );
}

// Видалення завдання
async function deleteTask(id) {
    await changeData(
        db.from("tasks")
            .delete()
            .eq("id", id)
    );
}

// Редагування завдання
async function editTask(task) {

    const title = prompt(
        "Введи нову назву завдання:",
        task.title
    );

    if (title === null || title.trim() === "") return;

    await changeData(
        db.from("tasks")
            .update({ title: title.trim().slice(0, 120) })
            .eq("id", task.id)
    );
}

// Відображення списку завдань
function renderTasks() {

    taskList.innerHTML = "";

    let filteredTasks = tasks;

    if (currentFilter === "active") {
        filteredTasks = tasks.filter(task => !task.completed);
    }

    if (currentFilter === "completed") {
        filteredTasks = tasks.filter(task => task.completed);
    }

    document.getElementById("emptyTasks").hidden =
        filteredTasks.length > 0;

    filteredTasks.forEach(task => {

        const li = document.createElement("li");

        if (task.completed) {
            li.classList.add("completed");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.setAttribute("aria-label", task.title);

        checkbox.onchange = function() {
            checkbox.disabled = true;
            toggleTask(task.id, checkbox.checked);
        };

        const title = document.createElement("span");
        title.textContent = task.title;

        const editButton = document.createElement("button");
        editButton.textContent = "✎";
        editButton.className = "edit-btn";
        editButton.title = "Редагувати";

        editButton.onclick = function() {
            editTask(task);
        };

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "×";
        deleteButton.className = "delete-btn";
        deleteButton.title = "Видалити";

        deleteButton.onclick = function() {
            deleteButton.disabled = true;
            deleteTask(task.id);
        };

        li.append(
            checkbox,
            title,
            editButton,
            deleteButton
        );

        taskList.appendChild(li);
    });
}

// Фільтрація завдань
document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", function() {

        currentFilter = button.dataset.filter;

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        renderTasks();
    });
});

// Додавання звички
habitForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const title = habitInput.value.trim();

    if (title === "") return;

    const button = habitForm.querySelector("button");
    button.disabled = true;

    const success = await changeData(
        db.from("habits").insert({
            title: title
        })
    );

    if (success) {
        habitInput.value = "";
    }

    button.disabled = false;
});

// Позначення звички виконаною
async function toggleHabit(id, completed) {

    const today = getToday();

    if (completed) {

        await changeData(
            db.from("habit_logs").insert({
                habit_id: id,
                completed_date: today
            })
        );

    } else {

        await changeData(
            db.from("habit_logs")
                .delete()
                .eq("habit_id", id)
                .eq("completed_date", today)
        );
    }
}

// Видалення звички
async function deleteHabit(id) {

    await changeData(
        db.from("habits")
            .delete()
            .eq("id", id)
    );
}

// Перевірка виконання звички
function isHabitCompleted(id) {

    return habitLogs.some(log =>
        log.habit_id === id &&
        log.completed_date === getToday()
    );
}

// Відображення звичок
function renderHabits() {

    habitList.innerHTML = "";

    document.getElementById("emptyHabits").hidden =
        habits.length > 0;

    habits.forEach(habit => {

        const li = document.createElement("li");

        const completed = isHabitCompleted(habit.id);

        if (completed) {
            li.classList.add("completed");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = completed;
        checkbox.setAttribute("aria-label", habit.title);

        checkbox.onchange = function() {
            checkbox.disabled = true;
            toggleHabit(habit.id, checkbox.checked);
        };

        const title = document.createElement("span");
        title.textContent = habit.title;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "×";
        deleteButton.className = "delete-btn";
        deleteButton.title = "Видалити";

        deleteButton.onclick = function() {
            deleteButton.disabled = true;
            deleteHabit(habit.id);
        };

        li.append(checkbox, title, deleteButton);

        habitList.appendChild(li);
    });
}

// Оновлення статистики
function updateStatistics() {

    const total = tasks.length;

    const completed =
        tasks.filter(task => task.completed).length;

    const remaining = total - completed;

    const percent = total === 0
        ? 0
        : Math.round(completed / total * 100);

    document.getElementById("totalTasks").textContent = total;

    document.getElementById("completedTasks").textContent =
        completed;

    document.getElementById("remainingTasks").textContent =
        remaining;

    document.getElementById("progressPercent").textContent =
        percent + "%";

    document.getElementById("progressValue").textContent =
        percent + "%";

    document.getElementById("progressBar").style.width =
        percent + "%";

    document.getElementById("progressText").textContent =
        `Виконано ${completed} з ${total} завдань`;

    // Статистика звичок
    const completedHabits = habits.filter(habit =>
        isHabitCompleted(habit.id)
    ).length;

    const habitPercent = habits.length === 0
        ? 0
        : Math.round(completedHabits / habits.length * 100);

    document.getElementById("habitProgress").textContent =
        `Сьогодні виконано: ${completedHabits} з ${habits.length}`;

    document.getElementById("habitProgressBar").style.width =
        habitPercent + "%";
}

// Вихід з облікового запису
document.getElementById("logout").onclick = async function() {

    const { error } = await db.auth.signOut();

    if (error) {
        showError(error);
        return;
    }

    window.location.href = "login.html";
};

// Запуск програми
init();
