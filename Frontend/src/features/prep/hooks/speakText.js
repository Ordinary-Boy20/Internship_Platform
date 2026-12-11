// Reads text aloud with the browser's built-in voice. Resolves when it finishes, fails, or after a
// safety timeout, so the interview never gets stuck if the browser has no voice.
export function canSpeak() {
    return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance !== "undefined";
}

export function speakText(text, { lang = "en-IN", rate = 0.95 } = {}) {
    return new Promise((resolve) => {
        if (!canSpeak()) { resolve(); return; }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = rate;
        let done = false;
        const finish = () => { if (!done) { done = true; clearTimeout(timer); resolve(); } };
        // Roughly 2.5 words a second plus a margin
        const timer = setTimeout(finish, 4000 + text.split(/\s+/).length * 500);
        utterance.onend = finish;
        utterance.onerror = finish;
        window.speechSynthesis.speak(utterance);
    });
}

export function stopSpeaking() {
    if (canSpeak()) window.speechSynthesis.cancel();
}
