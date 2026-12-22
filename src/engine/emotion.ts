import type { EmotionCue } from '../types';

export interface EmotionAnalysis {
  cue: EmotionCue;
  label: string;
  intensity: number;
  toneInstruction: string;
  mascotMood: EmotionCue;
}

const EMOTION_PATTERNS: Array<{
  cue: EmotionCue;
  label: string;
  keywords: RegExp[];
  toneInstruction: string;
}> = [
  {
    cue: 'grateful',
    label: 'Grateful',
    keywords: [/\b(thank(s| you)|appreciate|grateful|thx|cheers)\b/i, /ধন্যবাদ|gracias|merci|danke|ありがとう|감사|谢谢|شكرا|obrigad/i],
    toneInstruction: 'Acknowledge warmly without overdoing it, and offer the next helpful step.',
  },
  {
    cue: 'frustrated',
    label: 'Frustrated',
    keywords: [
      /\b(frustrat(ed|ing)|annoy(ed|ing)|angry|mad|furious|hate|broken|stuck|useless|stupid|terrible|worst|ugh|wtf|doesn'?t work|not working)\b/i,
      /রাগ|বিরক্ত|enojad|énerv|wütend/i,
    ],
    toneInstruction: 'Be calm, empathetic, and direct. Acknowledge the friction briefly and jump straight into fixing the problem.',
  },
  {
    cue: 'stressed',
    label: 'Stressed',
    keywords: [
      /\b(stress(ed|ful)|overwhelm(ed|ing)|anxious|panic|worried|scared|nervous|deadline|urgent|exhausted|burn(ed)? ?out|can'?t sleep)\b/i,
      /চিন্তিত|ভয়|nervios|stressé/i,
    ],
    toneInstruction: 'Keep the tone grounding, steady, and concise. Break the solution into small, manageable steps.',
  },
  {
    cue: 'sad',
    label: 'Down / Sad',
    keywords: [
      /\b(sad|depressed|lonely|cry(ing)?|heartbroken|miss(ing)?|hurt|hopeless|down|upset|grief|sorry to hear)\b/i,
      /দুঃখ|মন খারাপ|triste|traurig/i,
    ],
    toneInstruction: 'Respond gently, honestly, and kindly. Validate their feelings first without toxic positivity.',
  },
  {
    cue: 'excited',
    label: 'Excited',
    keywords: [
      /\b(excited|hyped|thrilled|can'?t wait|yay|woohoo|omg|incredible|amazing|awesome|pumped|let'?s go|finally|won)\b/i,
      /!{2,}/,
      /দারুণ|উত্তেজিত|genial|génial/i,
    ],
    toneInstruction: 'Match their upbeat energy warmly while staying clear, practical, and direct.',
  },
  {
    cue: 'happy',
    label: 'Happy',
    keywords: [
      /\b(happy|glad|great|good|love|enjoy|fun|smile|cool|nice|wonderful|fantastic|proud|yay)\b/i,
      /খুশি|ভালো|feliz|heureux|glücklich/i,
    ],
    toneInstruction: 'Keep a friendly, positive, and genuine tone.',
  },
  {
    cue: 'curious',
    label: 'Curious',
    keywords: [
      /\b(what is|who is|where is|when did|why does|how does|how do|explain|curious|wonder|tell me about|learn|meaning of)\b/i,
      /\?$/,
      /কি|কেন|কিভাবে|qué|pourquoi|warum/i,
    ],
    toneInstruction: 'Give a clear, crisp, well-structured answer right away, then highlight one useful follow-up angle.',
  },
  {
    cue: 'calm',
    label: 'Calm',
    keywords: [/\b(calm|relaxed|peaceful|chill|meditate|quiet|steady|okay|fine|alright)\b/i],
    toneInstruction: 'Keep a relaxed, clear, conversational rhythm.',
  },
];

export function detectEmotion(text: string): EmotionAnalysis {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      cue: 'neutral',
      label: 'Neutral',
      intensity: 0,
      toneInstruction: 'Be honest, friendly, and direct.',
      mascotMood: 'neutral',
    };
  }

  let bestMatch: (typeof EMOTION_PATTERNS)[number] | null = null;
  let bestScore = 0;

  for (const pattern of EMOTION_PATTERNS) {
    let score = 0;
    for (const rx of pattern.keywords) {
      if (rx.test(trimmed)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = pattern;
    }
  }

  if (!bestMatch || bestScore === 0) {
    return {
      cue: 'neutral',
      label: 'Neutral',
      intensity: 0.2,
      toneInstruction: 'Be honest, friendly, and direct.',
      mascotMood: 'neutral',
    };
  }

  const hasExclamation = /!/.test(trimmed);
  const intensity = Math.min(1, 0.45 + bestScore * 0.25 + (hasExclamation ? 0.15 : 0));

  return {
    cue: bestMatch.cue,
    label: bestMatch.label,
    intensity: Number(intensity.toFixed(2)),
    toneInstruction: bestMatch.toneInstruction,
    mascotMood: bestMatch.cue,
  };
}

export function emotionResponsePrefix(emotion: EmotionCue): string {
  switch (emotion) {
    case 'frustrated':
      return "I hear you — that's frustrating. Let's cut straight to solving it. ";
    case 'stressed':
      return "Take a breath — we can break this down simply. ";
    case 'sad':
      return "I'm really sorry you're dealing with that. I'm right here with you. ";
    case 'excited':
      return "Love the energy! ";
    case 'grateful':
      return "You're very welcome! ";
    case 'happy':
      return "Glad to hear that! ";
    default:
      return '';
  }
}
