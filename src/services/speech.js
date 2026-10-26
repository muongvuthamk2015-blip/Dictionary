/** English pronunciation through the browser's Web Speech API (US Female Voice prioritized). */
(function () {
  'use strict';

  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let cachedVoice = null;

  // Known high-quality US Female voices across Windows, Edge, Chrome, iOS/macOS, Android
  const US_FEMALE_PATTERNS = [
    /jenny/i,               // Microsoft Jenny Online (Natural) - en-US
    /aria/i,                // Microsoft Aria Online (Natural) - en-US
    /zira/i,                // Microsoft Zira Desktop - en-US (Standard on Windows 10 & 11)
    /google us english/i,   // Google US English (Natural female on Chrome)
    /samantha/i,            // Apple Samantha - en-US (macOS / iOS)
    /allison/i,             // Apple Allison - en-US
    /ava/i,                 // Apple Ava - en-US
    /susan/i,               // Apple Susan - en-US
    /victoria/i,            // Apple Victoria - en-US
    /kendra/i,              // Amazon / Android Kendra - en-US
    /kimberly/i,            // Amazon / Android Kimberly - en-US
    /salli/i                // Amazon / Android Salli - en-US
  ];

  const MALE_PATTERNS = /david|mark|guy|george|male|richard|james|christopher|stefan|ravi/i;

  function findBestUSFemaleVoice() {
    if (!supported) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    // 1. Match specific American Female voices
    for (const pattern of US_FEMALE_PATTERNS) {
      const match = voices.find(
        (v) => pattern.test(v.name) && (/^en[-_]us$/i.test(v.lang) || v.lang.toLowerCase().startsWith('en'))
      );
      if (match) return match;
    }

    // 2. Match voice whose name explicitly includes "female" and lang is en-US
    const explicitFemaleUS = voices.find(
      (v) => /^en[-_]us$/i.test(v.lang) && /female/i.test(v.name)
    );
    if (explicitFemaleUS) return explicitFemaleUS;

    // 3. Any en-US voice that does NOT contain male indicators
    const nonMaleUS = voices.find(
      (v) => /^en[-_]us$/i.test(v.lang) && !MALE_PATTERNS.test(v.name)
    );
    if (nonMaleUS) return nonMaleUS;

    // 4. Any en-US voice
    const anyUS = voices.find((v) => /^en[-_]us$/i.test(v.lang));
    if (anyUS) return anyUS;

    // 5. Any English voice
    return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || null;
  }

  function getVoice() {
    if (!cachedVoice) {
      cachedVoice = findBestUSFemaleVoice();
    }
    return cachedVoice;
  }

  if (supported && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', function () {
      cachedVoice = findBestUSFemaleVoice();
    });
  } else if (supported && 'onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = function () {
      cachedVoice = findBestUSFemaleVoice();
    };
  }

  function speak(text) {
    if (!supported || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';

      const voice = getVoice();
      if (voice) {
        utterance.voice = voice;
        // Natural American female rate & pitch
        utterance.rate = 0.88;
        utterance.pitch = 1.05;
      } else {
        // Fallback pitch adjustment to simulate natural female pitch
        utterance.rate = 0.88;
        utterance.pitch = 1.25;
      }

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis error:', err);
    }
  }

  window.KD.speech = { supported, speak, getVoice };
})();
