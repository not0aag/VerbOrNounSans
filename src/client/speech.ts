export function speakSanskrit(text: string, enabled: boolean): void {
  if (!enabled || typeof speechSynthesis === "undefined") return;
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  utterance.voice =
    voices.find((voice) => voice.lang.toLowerCase().startsWith("sa")) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith("hi")) ??
    null;
  utterance.lang = utterance.voice?.lang ?? "hi-IN";
  utterance.rate = 0.86;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}
