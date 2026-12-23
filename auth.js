
// Отримання форм
const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");


// Виведення повідомлень
function showMessage(text, isError) {

    const message = document.getElementById("message");

    message.textContent = text;
    message.className = isError ? "error" : "success";
}


// Реєстрація користувача
if (registerForm) {

    registerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword =
            document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {

            showMessage("Паролі не збігаються!", true);
            return;
        }

        const button = registerForm.querySelector("button");
        button.disabled = true;

        try {

            const { data, error } = await db.auth.signUp({
                email: email,
                password: password,
                options: {
                    emailRedirectTo:
                        new URL("login.html", window.location.href).href
                }
            });

            if (error) {
                throw error;
            }

            if (data.session) {

                window.location.href = "index.html";

            } else {

                showMessage(
                    "Перевір електронну пошту для підтвердження реєстрації.",
                    false
                );
            }

        } catch (error) {

            showMessage("Помилка: " + error.message, true);

        } finally {

            button.disabled = false;
        }
    });
}


// Вхід користувача
if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const button = loginForm.querySelector("button");
        button.disabled = true;

        try {

            const { error } = await db.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                throw error;
            }

            window.location.href = "index.html";

        } catch (error) {

            showMessage("Помилка входу: " + error.message, true);

        } finally {

            button.disabled = false;
        }
    });
}

