const state = BelajarPas.read();
if (!Array.isArray(state.answers) || state.answers.some(answer => answer === null)) {
  location.replace("index.html");
}

document.querySelector("#finish-form").addEventListener("submit", event => {
  event.preventDefault();
  const name = document.querySelector("#name").value.trim();
  const email = document.querySelector("#email").value.trim();
  const error = document.querySelector("#form-error");
  error.textContent = "";
  if (!name) {
    error.textContent = "Isi nama panggilanmu dulu.";
    document.querySelector("#name").focus();
    return;
  }
  if (!email || !document.querySelector("#email").validity.valid) {
    error.textContent = "Masukkan alamat email dengan format yang benar.";
    document.querySelector("#email").focus();
    return;
  }
  BelajarPas.write({ name });
  location.href = "result.html";
});
