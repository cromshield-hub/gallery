// Replaying the current sentence also works on devices without native pause.
export class KoreanVoice {
  token = 0

  stop() {
    this.token++
    clearTimeout(this.timer)
    window.speechSynthesis?.cancel()
  }

  speak(text, next, onSilent) {
    this.stop()
    const token = this.token
    const finish = () => {
      if (this.token !== token) return
      this.stop()
      next()
    }
    const captions = () => {
      if (this.token !== token) return
      this.stop()
      onSilent()
      this.timer = setTimeout(next, Math.max(3500, text.length * 155))
    }
    const synth = window.speechSynthesis
    if (!synth || !window.SpeechSynthesisUtterance) return captions()
    const speech = new window.SpeechSynthesisUtterance(text)
    speech.lang = 'ko-KR'
    speech.volume = this.volume ?? 1
    speech.rate = 0.93
    const voices = synth.getVoices()
    const korean = voices.find(voice => voice.lang.startsWith('ko'))
    if (voices.length && !korean) return captions()
    if (korean) speech.voice = korean
    speech.onend = finish
    speech.onerror = captions
    speech.onstart = () => {
      if (token === this.token) clearTimeout(this.timer)
    }
    this.timer = setTimeout(captions, 3500)
    synth.speak(speech)
  }
}
