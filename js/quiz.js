const questions = window.BelajarPasData.questions;
let state = BelajarPas.read();
if (!Array.isArray(state.answers) || state.answers.length !== questions.length) {
  state = { answers: Array(questions.length).fill(null), currentQuestion: 0 };
  BelajarPas.write(state);
}

let currentQuestion = Math.min(Math.max(Number(state.currentQuestion) || 0, 0), questions.length - 1);
const answerList = document.querySelector("#answer-list");
const questionTitle = document.querySelector("#question-title");
const nextButton = document.querySelector("#next-question");

function renderQuestion() {
  const question = questions[currentQuestion];
  questionTitle.textContent = question.text;
  document.querySelector("#question-count").textContent = `PERTANYAAN ${currentQuestion + 1} DARI ${questions.length}`;
  document.querySelector("#progress-fill").style.width = `${((currentQuestion + 1) / questions.length) * 100}%`;
  document.querySelector(".progress-track").setAttribute("aria-valuenow", String(currentQuestion + 1));
  document.querySelector("#previous-question").disabled = currentQuestion === 0;
  nextButton.disabled = state.answers[currentQuestion] === null;
  nextButton.innerHTML = currentQuestion === questions.length - 1 ? "Selesai <span aria-hidden=\"true\">→</span>" : "Lanjut <span aria-hidden=\"true\">→</span>";
  document.querySelector("#selection-status").textContent = state.answers[currentQuestion] === null ? "Pilih jawaban untuk lanjut" : "Jawaban tersimpan";
  answerList.replaceChildren();

  question.options.forEach((label, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `answer-option${state.answers[currentQuestion] === index ? " is-selected" : ""}`;
    button.setAttribute("aria-pressed", String(state.answers[currentQuestion] === index));
    button.innerHTML = `<span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${label}</span><span class="option-check" aria-hidden="true">✓</span>`;
    button.addEventListener("click", () => {
      state.answers[currentQuestion] = index;
      state.currentQuestion = currentQuestion;
      BelajarPas.write(state);
      renderQuestion();
      answerList.querySelectorAll(".answer-option")[index].focus();
    });
    answerList.append(button);
  });
}

document.querySelector("#previous-question").addEventListener("click", () => {
  if (currentQuestion === 0) return;
  currentQuestion--;
  state.currentQuestion = currentQuestion;
  BelajarPas.write(state);
  renderQuestion();
  questionTitle.focus({ preventScroll: true });
});

nextButton.addEventListener("click", () => {
  if (state.answers[currentQuestion] === null) return;
  if (currentQuestion < questions.length - 1) {
    currentQuestion++;
    state.currentQuestion = currentQuestion;
    BelajarPas.write(state);
    renderQuestion();
    questionTitle.focus({ preventScroll: true });
    return;
  }
  if (state.answers.some(answer => answer === null)) {
    currentQuestion = state.answers.findIndex(answer => answer === null);
    state.currentQuestion = currentQuestion;
    BelajarPas.write(state);
    renderQuestion();
    return;
  }
  state.currentQuestion = currentQuestion;
  BelajarPas.write(state);
  location.href = "finish.html";
});

renderQuestion();
