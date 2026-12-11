const state = BelajarPas.read();
if (!Array.isArray(state.answers) || state.answers.some(answer => answer === null)) {
  location.replace("index.html");
} else {
  const scores = [0, 0, 0];
  state.answers.forEach(answer => scores[answer]++);
  const highest = Math.max(...scores);
  const tiedStyles = scores.map((score, index) => score === highest ? index : -1).filter(index => index >= 0);
  const winner = tiedStyles.length === 1 ? tiedStyles[0] : tiedStyles.sort((a, b) => state.answers.lastIndexOf(b) - state.answers.lastIndexOf(a))[0];
  const result = window.BelajarPasData.styles[winner];

  document.querySelector("#result-greeting").textContent = state.name ? `Terima kasih, ${state.name}.` : "Ini ringkasan jawabanmu.";
  document.querySelector("#result-glyph").textContent = result.glyph;
  document.querySelector("#result-title").textContent = result.title;
  document.querySelector("#result-description").textContent = result.description;
  document.querySelector("#result-tip").textContent = result.tip;
  document.querySelector("#result-view").dataset.type = result.type;
}

document.querySelector("#restart-quiz").addEventListener("click", () => BelajarPas.clear());
