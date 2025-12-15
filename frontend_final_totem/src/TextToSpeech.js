export const speakText = (text) => {
  if (!text) return;

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "es-ES";
  utter.rate = 1;
  utter.pitch = 1;
  utter.volume = 1;

  // Elige una voz española si existe
  const voices = speechSynthesis.getVoices();
  const spanish = voices.find(v => v.lang === "es-ES");
  if (spanish) utter.voice = spanish;

  speechSynthesis.cancel(); 
  speechSynthesis.speak(utter);
};
