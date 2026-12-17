import { useCallback, useEffect, useRef, useState } from "react";
import { LANGUAGES } from "../translations";

export function useVoice({ language = "en", rate = 1.0 } = {}) {
  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const speechSynthesisSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const recognitionSupported = Boolean(SpeechRecognition);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef(null);

  const langMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (onTranscript) => {
      if (!SpeechRecognition) {
        setVoiceError("Speech recognition is not supported in this browser.");
        return;
      }
      setVoiceError("");
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = langMeta.speechCode;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onerror = (event) => {
          setIsListening(false);
          if (event.error !== "aborted") {
            setVoiceError(`Voice input error: ${event.error}`);
          }
        };
        recognition.onresult = (event) => {
          const text = event.results?.[0]?.[0]?.transcript || "";
          if (text && onTranscript) {
            onTranscript(text);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setIsListening(false);
        setVoiceError("Unable to start microphone. Please use text input.");
      }
    },
    [SpeechRecognition, langMeta.speechCode]
  );

  const stopSpeaking = useCallback(() => {
    if (speechSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [speechSynthesisSupported]);

  const speak = useCallback(
    (text) => {
      if (!speechSynthesisSupported || !text) return;
      window.speechSynthesis.cancel();
      // Strip decorative symbols for cleaner speech
      const cleanText = text.replace(/[📊💡🛡️🔐•]/g, " ");
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = langMeta.speechCode;
      utterance.rate = rate;

      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith(language.toLowerCase())
      );
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [speechSynthesisSupported, langMeta.speechCode, language, rate]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    recognitionSupported,
    speechSynthesisSupported,
    isListening,
    isSpeaking,
    voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
