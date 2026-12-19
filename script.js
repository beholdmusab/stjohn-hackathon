const form = document.querySelector("#registrationForm");

if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(form).entries());
    localStorage.setItem("stjhacks-registration", JSON.stringify(data));

    const successMessage = document.querySelector("#successMessage");
    if (successMessage) {
      successMessage.textContent = `You’re registered, ${data.firstName}! Keep an eye on your school email for team and event updates.`;
      successMessage.classList.add("visible");
      successMessage.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    form.reset();
  });
}
