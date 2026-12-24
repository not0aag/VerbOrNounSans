import { ACHIEVEMENTS } from "../game/achievements.ts";
import { dailyDeck, emojiGrid, shareText } from "../game/daily.ts";
import { finishRun, currentPlayerLevel, recordAnswer } from "../game/progress.ts";
import {
  accuracy,
  CLASSIC_LEVEL_SIZE,
  comboMultiplier,
  playerLevelFromXp,
} from "../game/scoring.ts";
import {
  advanceSession,
  answerCurrent,
  createSession,
  tickTimer,
  useHint,
  wordsForClassicLevel,
  type SessionState,
} from "../game/session.ts";
import { dueCards, masteryPercent, todayIso } from "../game/srs.ts";
import {
  exportSave,
  importSave,
  loadSave,
  persistSave,
} from "../game/storage.ts";
import type { GameMode, LexiconEntry, LexiconFile, SaveData, WordType } from "../shared/types.ts";
import { fetchLexicon } from "./api.ts";
import { AudioBus } from "./audio.ts";
import { speakSanskrit } from "./speech.ts";

type ViewName = "home" | "play" | "practice" | "stats" | "settings" | "results";

const MODE_COPY: Record<GameMode, { title: string; blurb: string }> = {
  classic: { title: "Classic", blurb: "Three lives, six themed levels, five insights to rise." },
  timeAttack: { title: "Time Attack", blurb: "Sixty seconds. Combos multiply every clean streak." },
  survival: { title: "Survival", blurb: "One mistake ends the run. How far can viveka go?" },
  daily: { title: "Daily Challenge", blurb: "Ten shared words, seeded by today's date." },
  practice: { title: "Practice", blurb: "Flashcards with IAST, gloss, grammar, and examples." },
  review: { title: "Review", blurb: "Spaced repetition for due and previously missed words." },
  sentence: { title: "Sentence", blurb: "Classify the highlighted word inside a short Sanskrit line." },
};

export class SabdavivekaApp {
  private lexicon: LexiconFile | null = null;
  private save: SaveData = loadSave();
  private audio = new AudioBus();
  private view: ViewName = "home";
  private session: SessionState | null = null;
  private timer: number | null = null;
  private feedback = "";
  private feedbackKind: "ok" | "bad" | "" = "";
  private revealed = false;
  private practiceIndex = 0;
  private keyHandler = (event: KeyboardEvent) => this.onKey(event);
  private touchStartX = 0;

  async start(): Promise<void> {
    this.applyChrome();
    this.bindChrome();
    document.addEventListener("keydown", this.keyHandler);
    try {
      this.lexicon = await fetchLexicon();
      this.render();
    } catch (error) {
      this.viewEl().innerHTML = `<section class="panel"><h2>Could not load the lexicon</h2><p>${String(error)}</p></section>`;
    }
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }

  private viewEl(): HTMLElement {
    return document.getElementById("view") as HTMLElement;
  }

  private live(message: string): void {
    const live = document.getElementById("live");
    if (live) live.textContent = message;
  }

  private persist(): void {
    persistSave(this.save);
    this.applyChrome();
  }

  private applyChrome(): void {
    document.documentElement.dataset.theme = this.save.settings.theme;
    this.audio.configure(this.save.settings.soundEnabled, this.save.settings.volume);
    const soundBtn = document.getElementById("sound-btn");
    if (soundBtn) {
      soundBtn.setAttribute("aria-pressed", String(this.save.settings.soundEnabled));
      soundBtn.textContent = this.save.settings.soundEnabled ? "♪" : "Muted";
      soundBtn.classList.toggle("is-muted", !this.save.settings.soundEnabled);
    }
    const meta = document.getElementById("topbar-meta");
    if (meta) {
      meta.innerHTML = `<span class="pill">Level ${currentPlayerLevel(this.save)}</span>
        <span class="pill">${this.save.stats.xp} XP</span>
        <span class="pill">🔥 ${this.save.stats.dailyStreak}</span>`;
    }
  }

  private bindChrome(): void {
    document.getElementById("home-btn")?.addEventListener("click", () => this.goHome());
    document.getElementById("theme-btn")?.addEventListener("click", () => {
      const order: SaveData["settings"]["theme"][] = ["manuscript", "light", "dark"];
      const next = order[(order.indexOf(this.save.settings.theme) + 1) % order.length];
      this.save.settings.theme = next;
      this.persist();
    });
    document.getElementById("sound-btn")?.addEventListener("click", () => {
      this.save.settings.soundEnabled = !this.save.settings.soundEnabled;
      this.persist();
    });
  }

  private goHome(): void {
    this.stopTimer();
    this.session = null;
    this.view = "home";
    this.render();
  }

  private words(): LexiconEntry[] {
    return this.lexicon?.words ?? [];
  }

  private maxLevel(): number {
    return this.lexicon?.levels.length ?? 6;
  }

  private startMode(mode: GameMode): void {
    const all = this.words();
    let pool = all;
    if (mode === "classic" || mode === "sentence") {
      pool = wordsForClassicLevel(all, 1, this.maxLevel());
    } else if (mode === "daily") {
      pool = dailyDeck(all, todayIso());
    } else if (mode === "review") {
      const due = new Set(dueCards(this.save.srs).map((card) => card.id));
      const missed = new Set(this.save.mistakes);
      pool = all.filter((word) => due.has(word.id) || missed.has(word.id));
      if (pool.length === 0) pool = all.slice(0, 12);
    } else if (mode === "practice") {
      this.practiceIndex = 0;
      this.revealed = false;
      this.view = "practice";
      this.render();
      return;
    }
    this.session = createSession({ mode, words: pool, maxLevel: this.maxLevel() });
    this.feedback = "";
    this.feedbackKind = "";
    this.view = "play";
    this.render();
    if (mode === "timeAttack") this.startTimer();
    this.announceWord();
  }

  private startTimer(): void {
    this.stopTimer();
    this.timer = window.setInterval(() => {
      if (!this.session) return;
      this.session = tickTimer(this.session);
      if (this.session.over) {
        this.finishCurrentRun();
        return;
      }
      this.render();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private announceWord(): void {
    const word = this.session?.current;
    if (!word) return;
    this.live(`${word.word}, ${word.iast}. Classify as noun or verb.`);
    speakSanskrit(word.word, this.save.settings.speechEnabled);
  }

  private onKey(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    if (key === "escape") {
      this.goHome();
      return;
    }
    if (this.view === "practice") {
      if (key === " " || key === "enter") {
        event.preventDefault();
        this.revealed = !this.revealed;
        this.render();
      }
      if (key === "arrowright") this.shiftPractice(1);
      if (key === "arrowleft") this.shiftPractice(-1);
      return;
    }
    if (this.view !== "play" || !this.session) return;
    if (this.session.locked && (key === "enter" || key === " ")) {
      event.preventDefault();
      this.continueAfterFeedback();
      return;
    }
    if (key === "n") this.guess("noun");
    if (key === "v") this.guess("verb");
    if (key === "h") this.hint();
    if (key === "t") {
      this.save.settings.showIast = !this.save.settings.showIast;
      this.persist();
      this.render();
    }
    if (key === "p") speakSanskrit(this.session.current?.word ?? "", this.save.settings.speechEnabled);
  }

  private guess(type: WordType): void {
    if (!this.session || this.session.locked || this.session.over) return;
    const current = this.session.current;
    if (!current) return;
    const previousLevel = this.session.level;
    this.session = answerCurrent(this.session, type);
    const correct = current.type === type;
    this.save = recordAnswer(this.save, current, correct, this.session.hintUsed);
    this.persist();
    this.feedbackKind = correct ? "ok" : "bad";
    this.feedback = correct
      ? `Sādhu! ${current.word} is a ${current.type}.`
      : `${current.word} is a ${current.type}. ${current.hint}`;
    this.live(this.feedback);
    this.audio.play(correct ? "correct" : "wrong");
    if (correct && this.session.level > previousLevel) {
      this.audio.play("levelUp");
      this.session = {
        ...this.session,
        source: wordsForClassicLevel(this.words(), this.session.level, this.maxLevel()),
        deck: [],
      };
    }
    if (this.session.over) {
      this.render();
      window.setTimeout(() => this.finishCurrentRun(), 700);
      return;
    }
    this.render();
    if (this.session.mode === "timeAttack" || this.session.mode === "survival" || this.session.mode === "daily") {
      window.setTimeout(() => this.continueAfterFeedback(), 1100);
    }
  }

  private hint(): void {
    if (!this.session || this.session.over) return;
    this.session = useHint(this.session);
    this.audio.play("hint");
    this.feedback = this.session.current?.hint ?? "";
    this.feedbackKind = "";
    this.live(`Hint: ${this.feedback}`);
    if (this.session.over) {
      this.finishCurrentRun();
      return;
    }
    this.render();
  }

  private continueAfterFeedback(): void {
    if (!this.session || this.session.over) return;
    this.session = advanceSession(this.session);
    this.feedback = "";
    this.feedbackKind = "";
    this.render();
    this.announceWord();
  }

  private finishCurrentRun(): void {
    if (!this.session) return;
    this.stopTimer();
    const session = this.session;
    const dailyCompleted = session.mode === "daily";
    this.save = finishRun(
      this.save,
      session.mode,
      session.score,
      session.correct,
      session.incorrect,
      session.maxStreak,
      { perfectLevel: session.perfectLevel, dailyCompleted },
    );
    if (session.mode === "daily") {
      this.save.daily = {
        date: todayIso(),
        score: session.correct,
        total: session.answers.length,
        grid: emojiGrid(session.answers),
        completed: true,
      };
    }
    this.persist();
    this.audio.play(session.won ? "levelUp" : "gameOver");
    this.view = "results";
    this.render();
    if (session.won) this.burstConfetti();
  }

  private burstConfetti(): void {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.getElementById("confetti");
    if (!layer) return;
    layer.innerHTML = "";
    for (let i = 0; i < 80; i += 1) {
      const piece = document.createElement("div");
      piece.className = "confetti";
      piece.style.setProperty("--fall-duration", `${Math.random() * 2 + 2}s`);
      piece.style.setProperty("--fall-delay", `${Math.random() * 0.6}s`);
      piece.style.setProperty("--left-pos", `${Math.random() * 100}%`);
      piece.style.background = `hsl(${Math.random() * 40 + 20}, 80%, 55%)`;
      layer.appendChild(piece);
    }
  }

  private shiftPractice(delta: number): void {
    const total = this.words().length;
    this.practiceIndex = (this.practiceIndex + delta + total) % total;
    this.revealed = false;
    this.render();
  }

  private render(): void {
    const root = this.viewEl();
    if (this.view === "home") root.innerHTML = this.homeView();
    if (this.view === "play") root.innerHTML = this.playView();
    if (this.view === "practice") root.innerHTML = this.practiceView();
    if (this.view === "stats") root.innerHTML = this.statsView();
    if (this.view === "settings") root.innerHTML = this.settingsView();
    if (this.view === "results") root.innerHTML = this.resultsView();
    this.bindView();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  private homeView(): string {
    const modes: GameMode[] = ["classic", "timeAttack", "survival", "daily", "practice", "review", "sentence"];
    return `<section class="hero rise">
        <p class="kicker">संस्कृतव्याकरण · interactive drill</p>
        <h1>Tell nāman from ākhyāta.</h1>
        <p class="lede">Śabdaviveka keeps the original noun-versus-verb challenge and turns it into a Sanskrit studio: Devanagari, IAST, English glosses, grammar notes, streaks, and spaced repetition.</p>
        <div class="chip-row">
          <span class="pill">${this.words().length} words</span>
          <span class="pill">${this.maxLevel()} themes</span>
          <span class="pill">${this.save.achievements.length} badges</span>
        </div>
      </section>
      <div class="hub-grid">
        <section class="mode-grid">
          ${modes
            .map(
              (mode) => `<button class="mode-card" data-mode="${mode}" type="button">
                <strong>${MODE_COPY[mode].title}</strong>
                <span>${MODE_COPY[mode].blurb}</span>
              </button>`,
            )
            .join("")}
        </section>
        <aside class="panel">
          <h2>How to play</h2>
          <p class="muted">Nouns name; verbs act. Sanskrit verbs in this deck appear as present third-person singular forms such as पठति.</p>
          <div class="keys">
            <span><kbd>N</kbd> noun</span>
            <span><kbd>V</kbd> verb</span>
            <span><kbd>H</kbd> hint</span>
            <span><kbd>T</kbd> IAST</span>
            <span><kbd>P</kbd> speak</span>
          </div>
          <div class="footer-actions" style="margin-top:1rem">
            <button class="ghost-btn" data-view="stats" type="button">Stats</button>
            <button class="ghost-btn" data-view="settings" type="button">Settings</button>
          </div>
        </aside>
      </div>`;
  }

  private playView(): string {
    const session = this.session;
    const word = session?.current;
    if (!session || !word) return `<section class="panel"><p>No active round.</p></section>`;
    const progress = session.mode === "classic" || session.mode === "sentence"
      ? ((session.correct % CLASSIC_LEVEL_SIZE) / CLASSIC_LEVEL_SIZE) * 100
      : session.mode === "daily"
        ? (session.answers.length / session.source.length) * 100
        : Math.min(100, session.correct * 4);
    const highlighted = word.example.sanskrit.replace(word.word, `<mark>${word.word}</mark>`);
    const prompt = session.mode === "sentence"
      ? `<p class="example sentence-prompt"><strong>${highlighted}</strong><br>${word.example.iast}<br><span class="muted">${word.example.english}</span></p>
         <p class="muted">Classify the highlighted word</p>`
      : `<div class="word-art"><img src="${word.image}" alt="" /></div>
         <h2 class="deva">${word.word}</h2>
         ${this.save.settings.showIast ? `<p class="iast">${word.iast}</p>` : ""}
         ${this.save.settings.showGloss || session.hintUsed ? `<p class="gloss">${word.english}</p>` : ""}`;

    return `<section class="play-layout rise">
      <div class="hud">
        <span class="pill">${MODE_COPY[session.mode].title}</span>
        <span class="pill">Score ${session.score}</span>
        <span class="pill">Streak ${session.streak} · x${comboMultiplier(session.streak)}</span>
        ${session.mode === "classic" || session.mode === "sentence" ? `<span class="pill">Lives ${session.lives}</span><span class="pill">Level ${session.level}</span>` : ""}
        ${session.mode === "timeAttack" ? `<span class="pill">Time ${session.timeLeft}s</span>` : ""}
        ${session.mode === "daily" ? `<span class="pill">${session.answers.length}/${session.source.length}</span>` : ""}
      </div>
      <div class="progress" aria-hidden="true"><span style="width:${progress}%"></span></div>
      <article class="word-card ${this.feedbackKind === "bad" ? "shake" : this.feedbackKind === "ok" ? "pulse" : ""}" id="word-card">
        ${prompt}
        ${this.feedback ? `<p class="feedback ${this.feedbackKind}">${this.feedback}</p>` : ""}
        ${session.locked ? `<p class="grammar-compact">${word.grammarNote}</p>` : ""}
        ${session.locked && session.mode !== "sentence" ? `<div class="example"><strong>${word.grammarNote}</strong><br>${word.example.sanskrit}<br><span class="muted">${word.example.english}</span></div>` : ""}
        ${session.locked && session.mode === "sentence" ? `<div class="example"><strong>${word.grammarNote}</strong></div>` : ""}
      </article>
      <div class="answer-dock">
      <div class="answers">
        <button class="answer-btn noun-btn" data-guess="noun" type="button">Noun <small>नाम · N · swipe left</small></button>
        <button class="answer-btn verb-btn" data-guess="verb" type="button">Verb <small>क्रिया · V · swipe right</small></button>
      </div>
      <div class="toolbar">
        <button class="ghost-btn" data-action="hint" type="button">${session.mode === "classic" || session.mode === "sentence" ? "Hint · costs a life (H)" : "Hint (H)"}</button>
        <button class="ghost-btn" data-action="speak" type="button">Pronounce (P)</button>
        <button class="ghost-btn" data-action="iast" type="button">Toggle IAST (T)</button>
        ${session.locked ? `<button class="primary-btn" data-action="next" type="button">Next word</button>` : ""}
        <button class="ghost-btn" data-action="home" type="button">Leave</button>
      </div>
      </div>
    </section>`;
  }

  private practiceView(): string {
    const word = this.words()[this.practiceIndex];
    if (!word) return `<section class="panel"><p>Lexicon unavailable.</p></section>`;
    const mastery = masteryPercent(this.save.srs[word.id]);
    return `<section class="play-layout rise">
      <div class="hud">
        <span class="pill">Practice ${this.practiceIndex + 1}/${this.words().length}</span>
        <span class="pill">${word.themeLabel}</span>
        <span class="pill">Mastery ${mastery}%</span>
      </div>
      <article class="word-card">
        <div class="word-art"><img src="${word.image}" alt="" /></div>
        <h2 class="deva">${word.word}</h2>
        <p class="iast">${word.iast}</p>
        ${
          this.revealed
            ? `<p class="gloss">${word.english} · ${word.type}${word.gender ? ` · ${word.gender}` : ""}${word.dhatu ? ` · √${word.dhatu}` : ""}</p>
               <p>${word.explanation}</p>
               <div class="example"><strong>${word.example.sanskrit}</strong><br>${word.example.iast}<br>${word.example.english}</div>`
            : `<p class="muted">Press space or tap Reveal to study the gloss and grammar.</p>`
        }
      </article>
      <div class="toolbar">
        <button class="ghost-btn" data-action="prev-card" type="button">Previous</button>
        <button class="primary-btn" data-action="reveal" type="button">${this.revealed ? "Hide" : "Reveal"}</button>
        <button class="ghost-btn" data-action="next-card" type="button">Next</button>
        <button class="ghost-btn" data-action="speak-practice" type="button">Pronounce</button>
      </div>
    </section>`;
  }

  private statsView(): string {
    const days = Array.from({ length: 28 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (27 - index));
      const iso = date.toISOString().slice(0, 10);
      return `<span class="${this.save.stats.calendar.includes(iso) ? "on" : ""}" title="${iso}"></span>`;
    }).join("");
    return `<section class="panel rise">
      <h2>Sādhana ledger</h2>
      <div class="stats-grid">
        <article class="stat-card"><strong>${this.save.stats.xp}</strong><div class="muted">XP · player level ${playerLevelFromXp(this.save.stats.xp)}</div></article>
        <article class="stat-card"><strong>${accuracy(this.save.stats.correct, this.save.stats.incorrect)}%</strong><div class="muted">Lifetime accuracy</div></article>
        <article class="stat-card"><strong>${this.save.stats.bestStreak}</strong><div class="muted">Best streak</div></article>
        <article class="stat-card"><strong>${this.save.stats.dailyStreak}</strong><div class="muted">Day streak</div></article>
      </div>
      <h3>Last 28 days</h3>
      <div class="calendar">${days}</div>
      <h3>Achievements</h3>
      <div class="chip-row">${ACHIEVEMENTS.map((item) => `<span class="pill">${this.save.achievements.includes(item.id) ? "●" : "○"} ${item.title}</span>`).join("")}</div>
      <h3>Recent runs</h3>
      <div class="mistake-list">${
        this.save.leaderboard
          .slice(0, 8)
          .map((run) => `<article><strong>${run.mode}</strong> · ${run.score} · ${run.accuracy}% · streak ${run.maxStreak}</article>`)
          .join("") || "<p class='muted'>No runs yet.</p>"
      }</div>
      <div class="footer-actions" style="margin-top:1rem"><button class="ghost-btn" data-action="home" type="button">Back</button></div>
    </section>`;
  }

  private settingsView(): string {
    const s = this.save.settings;
    return `<section class="sheet rise">
      <h2>Settings</h2>
      <div class="settings-grid">
        <label>Theme
          <select id="setting-theme">
            <option value="manuscript" ${s.theme === "manuscript" ? "selected" : ""}>Manuscript</option>
            <option value="light" ${s.theme === "light" ? "selected" : ""}>Light</option>
            <option value="dark" ${s.theme === "dark" ? "selected" : ""}>Dark</option>
          </select>
        </label>
        <label>Volume
          <input id="setting-volume" type="range" min="0" max="1" step="0.05" value="${s.volume}" />
        </label>
        <label><input id="setting-iast" type="checkbox" ${s.showIast ? "checked" : ""} /> Show IAST by default</label>
        <label><input id="setting-gloss" type="checkbox" ${s.showGloss ? "checked" : ""} /> Show English gloss during drills</label>
        <label><input id="setting-speech" type="checkbox" ${s.speechEnabled ? "checked" : ""} /> Speak words with the Web Speech API</label>
      </div>
      <div class="footer-actions" style="margin-top:1rem">
        <button class="ghost-btn" data-action="export" type="button">Export progress</button>
        <button class="ghost-btn" data-action="import" type="button">Import progress</button>
        <button class="ghost-btn" data-action="home" type="button">Back</button>
      </div>
    </section>`;
  }

  private resultsView(): string {
    const session = this.session;
    if (!session) return this.homeView();
    const share = session.mode === "daily" && this.save.daily
      ? `<p class="example">${shareText(this.save.daily.date, this.save.daily.score, this.save.daily.total, this.save.daily.grid)}</p>`
      : "";
    return `<section class="panel rise">
      <p class="kicker">${session.won ? "vijaya" : "abhyāsa"}</p>
      <h2>${session.won ? "The round is complete." : "The round has ended."}</h2>
      <div class="stats-grid">
        <article class="stat-card"><strong>${session.score}</strong><div class="muted">Score</div></article>
        <article class="stat-card"><strong>${accuracy(session.correct, session.incorrect)}%</strong><div class="muted">Accuracy</div></article>
        <article class="stat-card"><strong>${session.maxStreak}</strong><div class="muted">Best streak</div></article>
      </div>
      ${share}
      <h3>Mistakes to review</h3>
      <div class="mistake-list">${
        session.mistakes
          .map(
            (word) => `<article><strong class="mistake-word">${word.word}</strong> · ${word.iast} · ${word.type}<br><span class="muted">${word.hint}</span></article>`,
          )
          .join("") || "<p class='muted'>No mistakes this round.</p>"
      }</div>
      <div class="footer-actions" style="margin-top:1rem">
        <button class="primary-btn" data-mode="${session.mode}" type="button">Play again</button>
        <button class="ghost-btn" data-mode="review" type="button">Review misses</button>
        <button class="ghost-btn" data-action="home" type="button">Home</button>
      </div>
    </section>`;
  }

  private bindView(): void {
    this.viewEl().querySelectorAll<HTMLElement>("[data-mode]").forEach((button) => {
      button.addEventListener("click", () => this.startMode(button.dataset.mode as GameMode));
    });
    this.viewEl().querySelectorAll<HTMLElement>("[data-view]").forEach((button) => {
      button.addEventListener("click", () => {
        this.view = button.dataset.view as ViewName;
        this.render();
      });
    });
    this.viewEl().querySelectorAll<HTMLElement>("[data-guess]").forEach((button) => {
      button.addEventListener("click", () => this.guess(button.dataset.guess as WordType));
    });
    this.viewEl().querySelector("[data-action='hint']")?.addEventListener("click", () => this.hint());
    this.viewEl().querySelector("[data-action='speak']")?.addEventListener("click", () => {
      speakSanskrit(this.session?.current?.word ?? "", this.save.settings.speechEnabled);
    });
    this.viewEl().querySelector("[data-action='iast']")?.addEventListener("click", () => {
      this.save.settings.showIast = !this.save.settings.showIast;
      this.persist();
      this.render();
    });
    this.viewEl().querySelector("[data-action='next']")?.addEventListener("click", () => this.continueAfterFeedback());
    this.viewEl().querySelector("[data-action='home']")?.addEventListener("click", () => this.goHome());
    this.viewEl().querySelector("[data-action='reveal']")?.addEventListener("click", () => {
      this.revealed = !this.revealed;
      this.render();
    });
    this.viewEl().querySelector("[data-action='next-card']")?.addEventListener("click", () => this.shiftPractice(1));
    this.viewEl().querySelector("[data-action='prev-card']")?.addEventListener("click", () => this.shiftPractice(-1));
    this.viewEl().querySelector("[data-action='speak-practice']")?.addEventListener("click", () => {
      speakSanskrit(this.words()[this.practiceIndex]?.word ?? "", this.save.settings.speechEnabled);
    });
    this.viewEl().querySelector("[data-action='export']")?.addEventListener("click", () => {
      const blob = new Blob([exportSave(this.save)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sabdaviveka-progress.json";
      link.click();
      URL.revokeObjectURL(url);
    });
    this.viewEl().querySelector("[data-action='import']")?.addEventListener("click", () => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "application/json";
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        if (!file) return;
        this.save = importSave(await file.text());
        this.persist();
        this.render();
      });
      input.click();
    });

    const theme = document.getElementById("setting-theme") as HTMLSelectElement | null;
    theme?.addEventListener("change", () => {
      this.save.settings.theme = theme.value as SaveData["settings"]["theme"];
      this.persist();
    });
    const volume = document.getElementById("setting-volume") as HTMLInputElement | null;
    volume?.addEventListener("input", () => {
      this.save.settings.volume = Number(volume.value);
      this.persist();
    });
    (document.getElementById("setting-iast") as HTMLInputElement | null)?.addEventListener("change", (event) => {
      this.save.settings.showIast = (event.target as HTMLInputElement).checked;
      this.persist();
    });
    (document.getElementById("setting-gloss") as HTMLInputElement | null)?.addEventListener("change", (event) => {
      this.save.settings.showGloss = (event.target as HTMLInputElement).checked;
      this.persist();
    });
    (document.getElementById("setting-speech") as HTMLInputElement | null)?.addEventListener("change", (event) => {
      this.save.settings.speechEnabled = (event.target as HTMLInputElement).checked;
      this.persist();
    });

    const card = document.getElementById("word-card");
    card?.addEventListener("touchstart", (event) => {
      this.touchStartX = event.changedTouches[0]?.clientX ?? 0;
    }, { passive: true });
    card?.addEventListener("touchend", (event) => {
      const dx = (event.changedTouches[0]?.clientX ?? 0) - this.touchStartX;
      if (Math.abs(dx) < 50) return;
      this.guess(dx < 0 ? "noun" : "verb");
    });
  }
}
