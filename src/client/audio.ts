export type SoundName = "correct" | "wrong" | "hint" | "levelUp" | "gameOver";

const FILES: Record<SoundName, string> = {
  correct: "/assets/sounds/correct.mp3",
  wrong: "/assets/sounds/wrong.mp3",
  hint: "/assets/sounds/hint.mp3",
  levelUp: "/assets/sounds/level-up.mp3",
  gameOver: "/assets/sounds/game-over.mp3",
};

export class AudioBus {
  private sounds = new Map<SoundName, HTMLAudioElement>();
  enabled = true;
  volume = 0.6;

  constructor() {
    (Object.keys(FILES) as SoundName[]).forEach((name) => {
      const audio = new Audio(FILES[name]);
      audio.preload = "auto";
      this.sounds.set(name, audio);
    });
  }

  configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = volume;
  }

  play(name: SoundName): void {
    if (!this.enabled) return;
    const audio = this.sounds.get(name);
    if (!audio) return;
    audio.volume = this.volume;
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  }
}
