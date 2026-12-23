
self.onmessage = function(event) {

    const tasks = event.data;

    let completed = 0;

    // Підрахунок виконаних завдань
    for (let i = 0; i < tasks.length; i++) {

        if (tasks[i] === 1) 
            {
            completed++;
        }
    }

    // Повернення часткового результату
    self.postMessage({
        total: tasks.length,
        completed: completed
    });
};
