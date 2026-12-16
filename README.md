# CoreCall — llamadas reales en inglés, sin mirar la pantalla

```bash
npm install
npm run dev      # abre http://localhost:5173 (usa --host para probar en iPhone/iPad en tu red)
npm run build    # build de producción en dist/
```

- **Sin API Key** funciona al instante con el Simulador Local.
- **IA real**: Ajustes → Google Gemini (`gemini-2.5-flash`) u OpenAI (`gpt-4o-mini`) → pega tu key → "Probar conexión". La key solo vive en `localStorage`.
- El micrófono necesita **HTTPS o localhost** (en iPhone usa Safari; para probar en red local sirve un túnel HTTPS o un deploy en Vercel/Netlify).
- Usa auriculares para la mejor experiencia manos libres.

Estructura: `src/utils/{aiClient,voiceEngine,conversationAnalyzer,audioJuice,storage,gamification}.js`, `src/data/seedScenarios.js`, `src/views/*`, `src/components/*`.
