const words = [
  {
    venetian: "ciao",
    correct: "hello",
    options: ["hello", "market", "boat", "friend"],
    fact: "One of the most famous Venetian greetings, later adopted all over Italy.",
  },
  {
    venetian: "xe",
    correct: "is",
    options: ["is", "goes", "eats", "sings"],
    fact: "In Venetian, 'xe' often works like the Italian verb for 'is' depending on context.",
  },
  {
    venetian: "fioi",
    correct: "children",
    options: ["children", "flowers", "coins", "roads"],
    fact: "You'll hear this word in familiar speech when talking about kids or young people.",
  },
  {
    venetian: "caneva",
    correct: "wine cellar",
    options: ["wine cellar", "school bag", "old bridge", "window"],
    fact: "A 'caneva' is tied to food, drink, and old Venetian everyday life.",
  },
  {
    venetian: "schei",
    correct: "money",
    options: ["money", "shoes", "letters", "rain"],
    fact: "'Schei' is still widely recognized in northern Italy as slang for cash.",
  },
  {
    venetian: "bacaro",
    correct: "small tavern",
    options: ["small tavern", "fishing net", "island church", "mask maker"],
    fact: "Bacari are classic Venetian places for cicchetti and a quick drink.",
  },
  {
    venetian: "mona",
    correct: "fool",
    options: ["fool", "moon", "cat", "storm"],
    fact: "This is a famous Venetian insult, so it is best learned carefully.",
  },
  {
    venetian: "ndemo",
    correct: "let's go",
    options: ["let's go", "I don't know", "sit down", "good night"],
    fact: "You might hear this when a group is ready to move.",
  },
  {
    venetian: "ombra",
    correct: "glass of wine",
    options: ["glass of wine", "shadow", "fishing boat", "street lamp"],
    fact: "In Venice, asking for an 'ombra' often means ordering a small wine.",
  },
  {
    venetian: "foresto",
    correct: "outsider",
    options: ["outsider", "fisherman", "teacher", "uncle"],
    fact: "Traditionally, it refers to someone from outside Venice.",
  },
];

const totalRounds = words.length;
const scoreEl = document.getElementById("score");
const streakEl = document.getElementById("streak");
const roundEl = document.getElementById("round");
const totalRoundsEl = document.getElementById("total-rounds");
const wordEl = document.getElementById("question-word");
const factEl = document.getElementById("fact");
const choicesEl = document.getElementById("choices");
const feedbackEl = document.getElementById("feedback");
const bestScoreTextEl = document.getElementById("best-score-text");
const nextButton = document.getElementById("next-button");
const restartButton = document.getElementById("restart-button");

let audioContext;
let roundIndex = 0;
let score = 0;
let streak = 0;
let answered = false;
let bestScore = Number(localStorage.getItem("venetian-quiz-best-score") || 0);
let quizWords = [];

totalRoundsEl.textContent = String(totalRounds);

function shuffle(list) {
  const copy = [...list];

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

function updateHeader() {
  scoreEl.textContent = String(score);
  streakEl.textContent = String(streak);
  roundEl.textContent = String(Math.min(roundIndex + 1, totalRounds));
  bestScoreTextEl.textContent = `Best score: ${bestScore}/${totalRounds}`;
}

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return null;
  }

  if (!audioContext) {
    audioContext = new AudioContextClass();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  return audioContext;
}

function playToneSequence(tones) {
  const context = getAudioContext();

  if (!context) {
    return;
  }

  const startAt = context.currentTime;

  tones.forEach((tone, index) => {
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    const toneStart = startAt + index * tone.delay;
    const toneEnd = toneStart + tone.duration;

    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(tone.frequency, toneStart);

    gainNode.gain.setValueAtTime(0.0001, toneStart);
    gainNode.gain.exponentialRampToValueAtTime(tone.volume, toneStart + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, toneEnd);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start(toneStart);
    oscillator.stop(toneEnd);
  });
}

function playCorrectSound() {
  playToneSequence([
    { frequency: 587.33, duration: 0.12, delay: 0.13, type: "triangle", volume: 0.14 },
    { frequency: 783.99, duration: 0.18, delay: 0.13, type: "triangle", volume: 0.16 },
  ]);
}

function playWrongSound() {
  playToneSequence([
    { frequency: 220, duration: 0.16, delay: 0.12, type: "sawtooth", volume: 0.09 },
    { frequency: 164.81, duration: 0.22, delay: 0.12, type: "sawtooth", volume: 0.08 },
  ]);
}

function lockChoices() {
  const choiceButtons = document.querySelectorAll(".choice");
  choiceButtons.forEach((button) => {
    button.disabled = true;
  });
}

function handleChoice(selectedOption) {
  if (answered) {
    return;
  }

  answered = true;
  nextButton.disabled = false;

  const currentWord = quizWords[roundIndex];
  const isCorrect = selectedOption === currentWord.correct;
  const choiceButtons = document.querySelectorAll(".choice");

  choiceButtons.forEach((button) => {
    const option = button.dataset.option;

    if (option === currentWord.correct) {
      button.classList.add("correct");
    } else if (option === selectedOption) {
      button.classList.add("wrong");
    }
  });

  if (isCorrect) {
    score += 1;
    streak += 1;
    playCorrectSound();
    feedbackEl.textContent = `Correct. "${currentWord.venetian}" means "${currentWord.correct}".`;
    feedbackEl.className = "feedback good";
  } else {
    streak = 0;
    playWrongSound();
    feedbackEl.textContent = `Not this time. "${currentWord.venetian}" means "${currentWord.correct}".`;
    feedbackEl.className = "feedback bad";
  }

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("venetian-quiz-best-score", String(bestScore));
  }

  updateHeader();
  lockChoices();
}

function renderRound() {
  const currentWord = quizWords[roundIndex];
  answered = false;
  nextButton.disabled = true;
  feedbackEl.textContent = "Choose the best answer.";
  feedbackEl.className = "feedback";
  wordEl.textContent = currentWord.venetian;
  factEl.textContent = currentWord.fact;
  choicesEl.innerHTML = "";

  shuffle(currentWord.options).forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.dataset.option = option;
    button.innerHTML = `
      <span class="choice-title">${option}</span>
      <span class="choice-note">Tap to choose this meaning.</span>
    `;
    button.addEventListener("click", () => handleChoice(option));
    choicesEl.appendChild(button);
  });

  updateHeader();
}

function finishGame() {
  wordEl.textContent = score >= 7 ? "Bravissimo!" : "Game Over";
  factEl.textContent =
    score >= 7
      ? "You have a strong ear for Venetian words."
      : "Play again and the dialect will start feeling more familiar.";
  choicesEl.innerHTML = "";
  feedbackEl.textContent = `Final score: ${score}/${totalRounds}.`;
  feedbackEl.className = "feedback";
  nextButton.disabled = true;
  roundEl.textContent = String(totalRounds);
}

function goToNextRound() {
  if (!answered) {
    return;
  }

  roundIndex += 1;

  if (roundIndex >= totalRounds) {
    finishGame();
    return;
  }

  renderRound();
}

function startGame() {
  roundIndex = 0;
  score = 0;
  streak = 0;
  answered = false;
  quizWords = shuffle(words);
  renderRound();
}

nextButton.addEventListener("click", goToNextRound);
restartButton.addEventListener("click", startGame);

updateHeader();
startGame();
