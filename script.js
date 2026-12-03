/* =========================================================
   CONFIGURATION: change these values 💗
   ========================================================= */
const CONFIG = {
  herName: "Beautiful",              // <-- HER NAME shown on the first screen
  yourName: "Kent",                  // signed at the end of the letter
  music: "assets/music/music.mp3",    // put your song in /assets/music
  formspreeEndpoint: "https://formspree.io/f/xljnrbnw"
};

/* ===== State ===== */
const state = {
  step: 0,
  completed: false,                  // gates the final pages
  answers: {}
};

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ===== Questions ===== */
const QUESTIONS = [
  { key: "name",  type: "text", title: "What is your name?", hint: "I'd love to know how you'd introduce yourself.", placeholder: "Type your name here...", min: 2 },
  { key: "color", type: "color", title: "What is your favorite color?", hint: "Pick one of these, or choose your own." },
  { key: "food",  type: "text", title: "What is your favorite food?", hint: "So I know what to treat you to. 😋", placeholder: "Tell me your favorite food...", min: 2 },
  { key: "song",  type: "text", title: "What song do you never get tired of? 🎧", hint: "The one you'd play on repeat.", placeholder: "Song or artist...", min: 2 },
  { key: "place", type: "text", title: "Where would you love to travel someday? ✈️", hint: "Anywhere in the world.", placeholder: "Your dream destination...", min: 2 },
  { key: "happy", type: "textarea", title: "What makes you really happy? ☺️", hint: "Big things, tiny things, anything.", placeholder: "The things that make you smile...", min: 3 },
  { key: "dream", type: "textarea", title: "What is something you dream of or are working toward? ✨", hint: "I'd love to cheer you on.", placeholder: "Your goals and dreams...", min: 3 },
  { key: "message", type: "textarea", title: "What is something you want to say about Kent? 🥺", hint: "Take your time. I'm really listening.", placeholder: "Anything you want to say...", min: 3 }
];
const DEFAULTS = () => Object.fromEntries(QUESTIONS.map(q => [q.key, q.type === "color" ? "#FF69B4" : ""]));
state.answers = DEFAULTS();
const COLORS = ["#FF69B4", "#FFB6C1", "#DB2777", "#C084FC", "#60A5FA", "#34D399", "#FBBF24", "#F87171"];

/* ===== Screens ===== */
function showScreen(name) {
  // Lock: final pages are unreachable until the questionnaire is done
  if (["transition", "letter", "thanks"].includes(name) && !state.completed) name = "welcome";
  const current = $(".screen.active");
  const next = $("#screen-" + name);
  if (!next || current === next) return;
  const swap = () => {
    current && current.classList.remove("active", "leaving");
    next.classList.add("active");
    window.scrollTo(0, 0);
  };
  if (current) { current.classList.add("leaving"); setTimeout(swap, 380); } else swap();
}

/* ===== Personalization ===== */
function applyNames() {
  $$("[data-her-name]").forEach(e => e.textContent = CONFIG.herName);
  $$("[data-his-name]").forEach(e => e.textContent = CONFIG.yourName);
  $$("[data-answer-name]").forEach(e => e.textContent = state.answers.name.trim() || CONFIG.herName);
}

/* ===== Questionnaire ===== */
function isAuthorizedOwnerName(name) {
  const normalized = name.toLowerCase().trim().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ");
  const words = normalized.split(" ").filter(Boolean);

  return normalized.includes("jhanna del rosario") ||
    words.includes("jhanna") ||
    words.includes("jha") ||
    words.includes("shantal");
}

function renderQuestion(back = false) {
  const q = QUESTIONS[state.step];
  const body = $("#qBody");
  const val = state.answers[q.key];
  let field = "";
  if (q.type === "text") field = `<input type="text" id="field" maxlength="60" placeholder="${q.placeholder}" value="${val.replace(/"/g, "&quot;")}" autocomplete="off">`;
  if (q.type === "textarea") field = `<textarea id="field" maxlength="800" placeholder="${q.placeholder}"></textarea>`;
  if (q.type === "color") {
    field = `<div class="swatches">${COLORS.map(c => `<button type="button" class="swatch ${c === val ? "sel" : ""}" data-color="${c}" style="background:${c}" aria-label="${c}"></button>`).join("")}
      <input type="color" id="picker" value="${val}" aria-label="Custom color"></div>`;
  }
  body.className = "q-body" + (back ? " back" : "");
  body.innerHTML = `<h3>${q.title}</h3><p class="q-hint">${q.hint}</p>${field}`;
  void body.offsetWidth; // restart animation
  if (q.type === "textarea") $("#field").value = val;

  if (q.type === "color") {
    $$(".swatch").forEach(s => s.onclick = () => setColor(s.dataset.color));
    $("#picker").oninput = e => setColor(e.target.value);
  } else {
    if (window.matchMedia("(hover:hover)").matches) $("#field").focus({ preventScroll: true }); // skip on phones so the keyboard does not jump up
    $("#field").addEventListener("keydown", e => { if (e.key === "Enter" && q.type === "text") nextStep(); });
  }
  $("#bar").style.width = (state.step / QUESTIONS.length * 100) + "%";
  $("#progressText").textContent = `Question ${state.step + 1} of ${QUESTIONS.length}`;
  $("#backBtn").style.visibility = state.step === 0 ? "hidden" : "visible";
  $("#nextBtn").textContent = state.step === QUESTIONS.length - 1 ? "Finish 💗" : "Next";
  showError("");
}

function setColor(c) {
  state.answers.color = c;
  $$(".swatch").forEach(s => s.classList.toggle("sel", s.dataset.color === c));
  $("#picker").value = c;
}

function showError(msg) {
  const e = $("#qError");
  e.textContent = msg;
  e.classList.remove("shake");
  if (msg) { void e.offsetWidth; e.classList.add("shake"); }
}

/* Validate + save the current answer. Returns true if OK. */
function saveCurrent() {
  const q = QUESTIONS[state.step];
  if (q.type === "color") return true;
  const v = $("#field").value.trim();
  if (v.length < q.min) {
    showError(q.type === "textarea" ? "Please write a little something (at least a few letters)." : "Please fill this in before continuing.");
    $("#field").focus({ preventScroll: true });
    return false;
  }
  if (state.step === 0 && !isAuthorizedOwnerName(v)) {
    showError("Sorry, that name isn't authorized. Please leave a nice message instead. 💌");
    $("#field").focus({ preventScroll: true });
    return false;
  }
  state.answers[q.key] = v;
  return true;
}

function nextStep() {
  if (!saveCurrent()) return;

  if (state.step === 0 && !isAuthorizedOwnerName(state.answers.name)) {
    showError("you are not jhanna. who are you to enter this place without the permission of the owner of the website");
    $("#field").focus({ preventScroll: true });
    return;
  }

  if (state.step < QUESTIONS.length - 1) { state.step++; renderQuestion(); }
  else finishQuiz();
}
function prevStep() {
  if (state.step === 0) return;
  const q = QUESTIONS[state.step];
  if (q.type !== "color") state.answers[q.key] = $("#field").value.trim(); // keep draft
  state.step--; renderQuestion(true);
}

function finishQuiz() {
  state.completed = true;

  const payload = new FormData();
  payload.append("name", state.answers.name);
  payload.append("favorite_color", state.answers.color);
  payload.append("favorite_food", state.answers.food);
  payload.append("favorite_song", state.answers.song);
  payload.append("dream_destination", state.answers.place);
  payload.append("what_makes_happy", state.answers.happy);
  payload.append("dream_or_goal", state.answers.dream);
  payload.append("message_for_kent", state.answers.message);
  payload.append("submitted_at", new Date().toISOString());

  fetch(CONFIG.formspreeEndpoint, {
    method: "POST",
    body: payload,
    headers: { "Accept": "application/json" }
  }).catch(() => {
    // Keep the website usable even if email delivery is temporarily unavailable.
  });

  $("#bar").style.width = "100%";
  applyNames();
  document.documentElement.style.setProperty("--pick", state.answers.color);
  $("#doneOverlay").classList.add("show");
  burst(24);
  setTimeout(() => showScreen("transition"), 2000);
}

/* ===== Envelope ===== */
function openEnvelope() {
  const env = $("#envelope");
  if (env.classList.contains("open")) return;
  env.classList.add("open");
  burst(16);
  setTimeout(() => $("#envWrap").classList.add("gone"), 1200);
  setTimeout(() => {
    $("#envWrap").style.display = "none";
    $("#letter").hidden = false;
    window.scrollTo(0, 0);
  }, 1700);
}

/* ===== Hearts, cursor, music ===== */
const EMOJI = ["💗", "💕", "💖", "🌸", "✨", "🎀"];
function spawnHeart(x) {
  const h = document.createElement("span");
  h.className = "heart";
  h.textContent = EMOJI[Math.floor(Math.random() * EMOJI.length)];
  h.style.left = (x ?? Math.random() * 100) + "vw";
  h.style.fontSize = (14 + Math.random() * 26) + "px";
  h.style.animationDuration = (7 + Math.random() * 7) + "s";
  $("#hearts").appendChild(h);
  h.addEventListener("animationend", () => h.remove());
}
function burst(n) { for (let i = 0; i < n; i++) setTimeout(() => spawnHeart(), i * 50); }

function initCursor() {
  if (!window.matchMedia("(hover:hover) and (pointer:fine)").matches) return; // desktop only
  let last = 0;
  document.addEventListener("mousemove", e => {
    const now = Date.now();
    if (now - last < 60) return;
    last = now;
    const t = document.createElement("span");
    t.className = "trail";
    t.textContent = "💗";
    t.style.left = e.clientX + 8 + "px";
    t.style.top = e.clientY + 8 + "px";
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 800);
  });
}

const audio = new Audio(CONFIG.music);
audio.loop = true; audio.volume = 0.5;
function setMusic(on) {
  const btn = $("#musicBtn");
  if (!on) { audio.pause(); btn.classList.add("off"); return; }
  audio.play().then(() => btn.classList.remove("off")).catch(() => btn.classList.add("off")); // fails quietly if no file
}

/* ===== Replay ===== */
function replay() {
  state.step = 0; state.completed = false;
  state.answers = DEFAULTS();
  document.documentElement.style.setProperty("--pick", "#FF69B4");
  $("#doneOverlay").classList.remove("show");
  $("#envelope").classList.remove("open");
  $("#envWrap").classList.remove("gone");
  $("#envWrap").style.display = "";
  $("#letter").hidden = true;
  applyNames();
  showScreen("name");
}

/* ===== Init ===== */
document.addEventListener("DOMContentLoaded", () => {
  applyNames();
  $("#musicBtn").classList.add("off");
  setInterval(() => spawnHeart(), 900);
  burst(8);
  initCursor();

  $("#openBtn").onclick = () => { setMusic(true); burst(14); showScreen("welcome"); };
  $("#startBtn").onclick = () => { renderQuestion(); showScreen("quiz"); };
  $("#nextBtn").onclick = nextStep;
  $("#backBtn").onclick = prevStep;
  $("#readBtn").onclick = () => showScreen("letter");
  $("#envelope").onclick = openEnvelope;
  $("#finishBtn").onclick = () => { burst(20); showScreen("thanks"); };
  $("#replayBtn").onclick = replay;
  $("#musicBtn").onclick = () => setMusic(audio.paused);
});