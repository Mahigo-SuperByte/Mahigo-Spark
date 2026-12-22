import type { EmotionCue } from '../types';

interface MahirinoMascotProps {
  mood?: EmotionCue | 'thinking' | 'listening';
  size?: number;
  className?: string;
  animate?: boolean;
}

/**
 * Mahirino — Alphabet Mascot for Mahigo Spark.
 * White letter "M" with a crisp blue outline and an expressive face that reacts to emotional cues.
 */
export function MahirinoMascot({
  mood = 'neutral',
  size = 48,
  className = '',
  animate = true,
}: MahirinoMascotProps) {
  const isThinking = mood === 'thinking';
  const isListening = mood === 'listening';
  const isExcited = mood === 'excited';
  const isHappy = mood === 'happy' || mood === 'grateful' || isExcited;
  const isSad = mood === 'sad';
  const isEmpathetic = mood === 'frustrated' || mood === 'stressed';
  const isCurious = mood === 'curious';

  const animClass = animate
    ? isThinking
      ? 'animate-mahirino-think'
      : 'animate-mahirino-float'
    : '';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${animClass} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {isListening && (
        <span
          className="absolute inset-0 rounded-2xl border-2 border-blue-500/70 opacity-75 animate-ping"
          style={{ animationDuration: '1.6s' }}
        />
      )}
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Mahirino mascot"
      >
        {/* Subtle outer drop highlight for dark/light contrast */}
        <path
          d="M13 80V22C13 14.5 21.8 10.6 27.3 15.6L50 36.2L72.7 15.6C78.2 10.6 87 14.5 87 22V80C87 84.4 83.4 88 79 88H68C63.6 88 60 84.4 60 80V49.5L53.4 55.6C51.5 57.3 48.5 57.3 46.6 55.6L40 49.5V80C40 84.4 36.4 88 32 88H21C16.6 88 13 84.4 13 80Z"
          fill="#1D4ED8"
          transform="translate(0 3)"
          opacity="0.22"
        />

        {/* White M body with crisp Mahirino Blue outline */}
        <path
          d="M13 78V22C13 14.5 21.8 10.6 27.3 15.6L50 36.2L72.7 15.6C78.2 10.6 87 14.5 87 22V78C87 82.4 83.4 86 79 86H68C63.6 86 60 82.4 60 78V48L53.4 54.1C51.5 55.8 48.5 55.8 46.6 54.1L40 48V78C40 82.4 36.4 86 32 86H21C16.6 86 13 82.4 13 78Z"
          fill="#FFFFFF"
          stroke="#2563EB"
          strokeWidth="6"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Soft inner top-edge blue accent */}
        <path
          d="M19.5 23.5C19.5 19.6 24.1 17.6 27 20.2L50 41L73 20.2C75.9 17.6 80.5 19.6 80.5 23.5"
          stroke="#93C5FD"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Expressive Eyes anchored on the lower center bridge of the M */}
        <g className={animate && !isThinking ? 'animate-mahirino-blink' : ''}>
          {isExcited ? (
            <>
              <path d="M29 63L33.5 58.5L38 63" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M62 63L66.5 58.5L71 63" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : isSad ? (
            <>
              <circle cx="33.5" cy="63" r="3.4" fill="#0F172A" />
              <circle cx="66.5" cy="63" r="3.4" fill="#0F172A" />
              <path d="M28 57.5L37 55" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M72 57.5L63 55" stroke="#2563EB" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : isEmpathetic ? (
            <>
              <circle cx="33.5" cy="62" r="3.6" fill="#0F172A" />
              <circle cx="66.5" cy="62" r="3.6" fill="#0F172A" />
              <circle cx="34.8" cy="60.6" r="1.2" fill="#FFFFFF" />
              <circle cx="67.8" cy="60.6" r="1.2" fill="#FFFFFF" />
              <path d="M28.5 55.5L37.5 57" stroke="#2563EB" strokeWidth="2.3" strokeLinecap="round" />
              <path d="M71.5 55.5L62.5 57" stroke="#2563EB" strokeWidth="2.3" strokeLinecap="round" />
            </>
          ) : isThinking ? (
            <>
              <circle cx="34.5" cy="60.5" r="3.5" fill="#0F172A" />
              <circle cx="67.5" cy="60.5" r="3.5" fill="#0F172A" />
              <circle cx="35.8" cy="59.2" r="1.2" fill="#FFFFFF" />
              <circle cx="68.8" cy="59.2" r="1.2" fill="#FFFFFF" />
            </>
          ) : isCurious ? (
            <>
              <circle cx="33.5" cy="61.5" r="3.9" fill="#0F172A" />
              <circle cx="66.5" cy="61.5" r="3.9" fill="#0F172A" />
              <circle cx="34.9" cy="60" r="1.35" fill="#FFFFFF" />
              <circle cx="67.9" cy="60" r="1.35" fill="#FFFFFF" />
              <path d="M28.5 54.5Q33.5 51.5 38 54" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="33.5" cy="62" r="3.7" fill="#0F172A" />
              <circle cx="66.5" cy="62" r="3.7" fill="#0F172A" />
              <circle cx="34.9" cy="60.6" r="1.3" fill="#FFFFFF" />
              <circle cx="67.9" cy="60.6" r="1.3" fill="#FFFFFF" />
            </>
          )}
        </g>

        {/* Soft rosy cheeks on friendly / happy / grateful states */}
        {(isHappy || mood === 'neutral' || mood === 'calm') && (
          <>
            <ellipse cx="25.5" cy="68.5" rx="4.2" ry="2.4" fill="#60A5FA" opacity="0.45" />
            <ellipse cx="74.5" cy="68.5" rx="4.2" ry="2.4" fill="#60A5FA" opacity="0.45" />
          </>
        )}

        {/* Expressive Mouth */}
        {isExcited ? (
          <path
            d="M42.5 68.5C44.5 76.5 55.5 76.5 57.5 68.5Z"
            fill="#2563EB"
            stroke="#1D4ED8"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        ) : isHappy ? (
          <path
            d="M42 68.5C44.8 74.2 55.2 74.2 58 68.5"
            stroke="#2563EB"
            strokeWidth="3.3"
            strokeLinecap="round"
          />
        ) : isSad ? (
          <path
            d="M43 74C45.5 70 54.5 70 57 74"
            stroke="#2563EB"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ) : isEmpathetic ? (
          <path
            d="M43.5 71.5H56.5"
            stroke="#2563EB"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ) : isThinking ? (
          <circle cx="50" cy="72" r="2.7" stroke="#2563EB" strokeWidth="2.8" />
        ) : isCurious ? (
          <ellipse cx="50" cy="72" rx="3.2" ry="3.8" stroke="#2563EB" strokeWidth="2.6" />
        ) : (
          <path
            d="M43.5 69.5C46 73 54 73 56.5 69.5"
            stroke="#2563EB"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}
      </svg>
    </div>
  );
}
