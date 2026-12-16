import { motion, useSpring, useTransform } from 'framer-motion';
import { useEffect } from 'react';

// Paleta por estado del orbe
export const ORB_STATES = {
  connecting: { a: '#52525B', b: '#3F3F46', glow: 'rgba(161,161,170,0.25)', label: 'Llamando…' },
  listening: { a: '#14FFEC', b: '#0D9488', glow: 'rgba(20,255,236,0.45)', label: 'Te escucho…' },
  thinking: { a: '#F59E0B', b: '#B45309', glow: 'rgba(245,158,11,0.40)', label: 'Pensando…' },
  speaking: { a: '#38BDF8', b: '#8B5CF6', glow: 'rgba(139,92,246,0.45)', label: 'Hablando…' },
  waiting: { a: '#14FFEC', b: '#3F3F46', glow: 'rgba(20,255,236,0.18)', label: 'Tu turno · toca para hablar' },
  paused: { a: '#3F3F46', b: '#27272A', glow: 'rgba(63,63,70,0.25)', label: 'En pausa' },
  ended: { a: '#3F3F46', b: '#27272A', glow: 'rgba(63,63,70,0.2)', label: 'Llamada finalizada' },
};

/**
 * VoiceOrb
 * @param {string} state  connecting | listening | thinking | speaking | waiting | paused | ended
 * @param {number} energy 0..1 (pulsos reactivos a la voz del usuario)
 */
export default function VoiceOrb({ state = 'paused', energy = 0, size = 240 }) {
  const c = ORB_STATES[state] || ORB_STATES.paused;
  const spring = useSpring(0, { stiffness: 260, damping: 18 });
  useEffect(() => { spring.set(state === 'listening' ? energy : 0); }, [energy, state, spring]);
  const reactiveScale = useTransform(spring, [0, 1], [1, 1.14]);

  const isListening = state === 'listening';
  const isThinking = state === 'thinking';
  const isSpeaking = state === 'speaking';
  const isConnecting = state === 'connecting';

  return (
    <div className="relative grid place-items-center no-select" style={{ width: size * 1.6, height: size * 1.6 }} aria-hidden>
      {/* Halo ambiental */}
      <motion.div
        className="absolute rounded-full blur-3xl"
        style={{ width: size * 1.25, height: size * 1.25, background: c.glow }}
        animate={{ opacity: state === 'paused' || state === 'ended' ? 0.35 : [0.55, 0.9, 0.55], scale: isSpeaking ? [1, 1.08, 1] : 1 }}
        transition={{ duration: isSpeaking ? 0.9 : 3, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Ondas expansivas (escuchando / llamando) */}
      {(isListening || isConnecting) && [0, 1, 2].map((i) => (
        <motion.span
          key={`${state}-${i}`}
          className="absolute rounded-full border"
          style={{ width: size, height: size, borderColor: c.a }}
          initial={{ scale: 1, opacity: 0.5 }}
          animate={{ scale: 1.65, opacity: 0 }}
          transition={{ duration: isConnecting ? 1.8 : 2.4, repeat: Infinity, delay: i * (isConnecting ? 0.6 : 0.8), ease: 'easeOut' }}
        />
      ))}

      {/* Pulsos rítmicos (hablando) */}
      {isSpeaking && [0, 1].map((i) => (
        <motion.span
          key={`sp-${i}`}
          className="absolute rounded-full"
          style={{ width: size, height: size, border: `2px solid ${i ? '#8B5CF6' : '#38BDF8'}` }}
          animate={{ scale: [1, 1.22, 1], opacity: [0.55, 0.05, 0.55] }}
          transition={{ duration: 0.75, repeat: Infinity, delay: i * 0.37, ease: 'easeInOut' }}
        />
      ))}

      {/* Anillo giratorio (pensando) */}
      {isThinking && (
        <motion.span
          className="absolute rounded-full"
          style={{
            width: size * 1.12,
            height: size * 1.12,
            background: `conic-gradient(from 0deg, transparent 0deg, ${c.a} 90deg, transparent 180deg, ${c.a}66 270deg, transparent 360deg)`,
            WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
            mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
        />
      )}

      {/* Núcleo */}
      <motion.div className="relative rounded-full overflow-hidden" style={{ width: size, height: size, scale: reactiveScale }}>
        <motion.div
          className="absolute inset-0 rounded-full"
          animate={{
            background: `radial-gradient(circle at 32% 28%, ${c.a} 0%, ${c.b} 58%, #18181B 100%)`,
            rotate: isThinking ? 360 : 0,
            scale: isSpeaking ? [1, 1.06, 0.98, 1.04, 1] : isConnecting ? [1, 1.03, 1] : 1,
          }}
          transition={{
            background: { duration: 0.6 },
            rotate: isThinking ? { duration: 3.2, repeat: Infinity, ease: 'linear' } : { duration: 0.4 },
            scale: { duration: isSpeaking ? 1.1 : 1.6, repeat: Infinity, ease: 'easeInOut' },
          }}
        />
        {/* Brillo glass */}
        <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle at 30% 22%, rgba(255,255,255,0.35), transparent 38%)' }} />
        <div className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/15" />
        {/* Remolino interno */}
        {(isSpeaking || isListening) && (
          <motion.div
            className="absolute -inset-1/4 opacity-40 mix-blend-screen"
            style={{ background: `conic-gradient(from 90deg, transparent, ${c.a}55, transparent 40%, ${c.b}55, transparent 75%)` }}
            animate={{ rotate: -360 }}
            transition={{ duration: isSpeaking ? 4 : 7, repeat: Infinity, ease: 'linear' }}
          />
        )}
      </motion.div>
    </div>
  );
}
