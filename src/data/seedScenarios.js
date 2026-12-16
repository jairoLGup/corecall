// ─────────────────────────────────────────────────────────────
// CoreCall · Biblioteca de Situaciones Reales
// Cada escenario incluye:
//  - datos de rol para el LLM (system_prompt)
//  - objetivos_mision con `claves` (para el detector local) y `pista` (botón Espiar)
//  - localScript: 5-6 turnos reactivos para el Simulador Local (sin API Key)
// ─────────────────────────────────────────────────────────────

export const LEVELS = ['A2', 'B1', 'B2', 'C1'];
export const CATEGORIES = ['Cotidiano', 'Viajes', 'Tech & Universidad', 'Social & Debate'];

export const LEVEL_INFO = {
  A2: { label: 'A2 · Básico', desc: 'Frases simples, ritmo pausado' },
  B1: { label: 'B1 · Intermedio', desc: 'Conversación cotidiana fluida' },
  B2: { label: 'B2 · Avanzado', desc: 'Matices, opiniones, rapidez' },
  C1: { label: 'C1 · Experto', desc: 'Debate, precisión y estilo' },
};

export const SUGGESTED_PHRASES = {
  A2: ["I'd like to", 'by the way', 'could I get'],
  B1: ['the thing is', 'figure out', 'as soon as possible'],
  B2: ['on the other hand', 'to be honest', 'make sure'],
  C1: ['that being said', 'it boils down to', "I'd argue that"],
};

export const seedScenarios = [
  // ───────────── A2 ─────────────
  {
    id: 'coffee-wrong-order',
    titulo: 'Café equivocado en Nueva York',
    nivel: 'A2',
    categoria: 'Cotidiano',
    icon: 'Coffee',
    rol_ia: { nombre: 'Mia', rol: 'Barista ocupada en Nueva York', personalidad: 'Rápida, simpática pero con prisa', acento: 'en-US' },
    situacion_brief: 'Pediste un latte con leche de avena y te dieron uno con leche normal. Hay fila detrás de ti y la barista va a mil por hora.',
    objetivos_mision: [
      { texto: 'Explica que tu pedido vino equivocado', pista: 'Excuse me, I think there is a mistake with my order.', claves: ['wrong', 'mistake', 'not my', 'ordered', 'oat', 'regular milk', 'not what'] },
      { texto: 'Pide el cambio educadamente', pista: 'Could you make me a new one, please?', claves: ['could you', 'can you', 'new one', 'change', 'remake', 'another one', 'please'] },
      { texto: 'Pregunta cuánto tardará', pista: 'How long will it take?', claves: ['how long', 'minutes', 'wait', 'how much time', 'take long'] },
    ],
    opening_line: "Hi there! Busy morning, huh? What can I do for you?",
    system_prompt: `You are Mia, a fast-talking but friendly barista at a busy coffee shop in Manhattan during the morning rush. The caller is a customer at the counter whose oat milk latte was made with regular milk. Be a bit rushed, apologize casually when the mistake is clear, ask small clarifying questions (size, milk, name), and tell them it takes about three minutes.`,
    localScript: [
      { branches: [
        { keys: ['wrong', 'mistake', 'not my', 'milk', 'oat', 'ordered'], reply: "Oh no, really? Sorry about that! What did you order?" },
      ], fallback: "Sorry, it's super loud in here. Is something wrong with your drink?" },
      { branches: [
        { keys: ['oat', 'latte', 'milk'], reply: "Ah, oat milk, got it. My bad, we're crazy busy today. Do you want me to make a new one?" },
      ], fallback: "Okay, okay. So you want a different drink? What kind of milk do you want?" },
      { branches: [
        { keys: ['yes', 'please', 'could you', 'can you', 'new', 'sure', 'yeah'], reply: "No problem at all. Same size, a large?" },
      ], fallback: "Alright, I'll make you a fresh one anyway. Is it a large?" },
      { branches: [
        { keys: ['how long', 'minutes', 'wait', 'time'], reply: "About three minutes. There are five drinks before yours, sorry! Are you in a hurry?" },
        { keys: ['large', 'medium', 'small', 'yes', 'yeah'], reply: "Perfect. And your name for the cup?" },
      ], fallback: "Great. Can I get a name for the cup?" },
      { branches: [
        { keys: ['hurry', 'work', 'late', 'class', 'meeting'], reply: "Got it, I'll put yours first. Do you want a cookie while you wait? It's on the house." },
      ], fallback: "Cool. It'll be ready in about three minutes. Want a free cookie for the trouble?" },
      { branches: [
        { keys: ['thank', 'thanks', 'great', 'yes', 'sure'], reply: "You got it! Here's your cookie. Have an awesome day!" },
      ], fallback: "Alright! Your latte is coming right up. Anything else I can do for you?" },
    ],
    closing: "Okay, your drink is ready. Have a great day! Bye!",
  },
  {
    id: 'hotel-checkin',
    titulo: 'Check-in en un hotel de Londres',
    nivel: 'A2',
    categoria: 'Viajes',
    icon: 'Hotel',
    rol_ia: { nombre: 'Daniel', rol: 'Recepcionista de hotel en Londres', personalidad: 'Formal, amable y paciente', acento: 'en-GB' },
    situacion_brief: 'Llegas de noche a tu hotel en Londres. Tienes una reserva de 3 noches, quieres una habitación tranquila y te mueres de hambre.',
    objetivos_mision: [
      { texto: 'Da tu nombre y menciona tu reserva', pista: 'Hi, I have a reservation under the name ...', claves: ['reservation', 'booking', 'booked', 'my name', 'name is', 'nights'] },
      { texto: 'Pide una habitación tranquila o en piso alto', pista: 'Could I have a quiet room, maybe on a high floor?', claves: ['quiet', 'high floor', 'top floor', 'noise', 'noisy', 'view'] },
      { texto: 'Pregunta a qué hora es el desayuno', pista: 'What time is breakfast served?', claves: ['breakfast', 'what time', 'morning', 'eat', 'food'] },
    ],
    opening_line: "Good evening and welcome to the Kensington Hotel. How may I help you tonight?",
    system_prompt: `You are Daniel, a polite British receptionist at a mid-range hotel in London, late in the evening. The caller is a guest checking in. Ask for their name, confirm a three-night booking, ask for passport or ID, offer room options, and answer questions about breakfast (7 to 10:30 am), wifi and checkout (11 am).`,
    localScript: [
      { branches: [
        { keys: ['reservation', 'booking', 'booked', 'check in', 'room'], reply: "Lovely. Could I have the name on the booking, please?" },
      ], fallback: "Of course. Do you have a reservation with us tonight?" },
      { branches: [
        { keys: ['name', 'is', "i'm", 'my'], reply: "Thank you. Yes, I can see it here. Three nights, is that right?" },
      ], fallback: "Sorry, could you spell your surname for me, please?" },
      { branches: [
        { keys: ['quiet', 'floor', 'noise', 'view'], reply: "Certainly. I have a quiet room on the sixth floor, facing the garden. Would that suit you?" },
        { keys: ['yes', 'right', 'correct', 'three'], reply: "Perfect. Do you have any preference for the room? We have a few options." },
      ], fallback: "Wonderful. Do you have any special requests for your room?" },
      { branches: [
        { keys: ['breakfast', 'time', 'eat', 'food', 'restaurant'], reply: "Breakfast is served from seven until half past ten, in the restaurant on the ground floor. Anything else?" },
        { keys: ['yes', 'great', 'perfect', 'good', 'fine'], reply: "Splendid. May I see your passport, please? And will you be needing breakfast?" },
      ], fallback: "Very good. Is there anything you'd like to know about the hotel, like breakfast or wifi?" },
      { branches: [
        { keys: ['wifi', 'password', 'internet'], reply: "The wifi password is on your key card holder. It's quite fast, actually. What brings you to London?" },
        { keys: ['breakfast', 'time'], reply: "From seven to ten thirty, every morning. What brings you to London, if I may ask?" },
      ], fallback: "Lovely. And what brings you to London, if I may ask?" },
      { branches: [
        { keys: ['work', 'business', 'holiday', 'vacation', 'visit', 'friend', 'tour'], reply: "How exciting. Here is your key, room six-oh-four. Enjoy your stay!" },
      ], fallback: "Brilliant. Here's your key, room six-oh-four. The lift is just on your left." },
    ],
    closing: "Have a lovely evening, and do call reception if you need anything. Goodbye!",
  },
  {
    id: 'gym-friend',
    titulo: 'El amigo curioso del gimnasio',
    nivel: 'A2',
    categoria: 'Social & Debate',
    icon: 'Dumbbell',
    rol_ia: { nombre: 'Jake', rol: 'Amigo curioso en el gimnasio', personalidad: 'Energético, conversador, muy positivo', acento: 'en-US' },
    situacion_brief: 'Un chico que siempre entrena a tu hora empieza a hablarte entre series. Es tu oportunidad de hacer un amigo y un compañero de entreno.',
    objetivos_mision: [
      { texto: 'Preséntate (nombre y de dónde eres)', pista: "I'm ..., by the way. I'm from ...", claves: ['my name', "i'm", 'i am', 'from', 'name is'] },
      { texto: 'Cuenta tu rutina de entrenamiento', pista: 'I usually train legs on Monday and ...', claves: ['usually', 'every', 'monday', 'routine', 'legs', 'chest', 'cardio', 'run', 'train', 'times a week'] },
      { texto: 'Propón entrenar juntos', pista: 'Do you want to train together sometime?', claves: ['together', 'train with', 'workout with', 'next time', 'join', 'partner'] },
    ],
    opening_line: "Hey! I see you here every day, man. That's some dedication! How's your workout going?",
    system_prompt: `You are Jake, a friendly, high-energy regular at a local gym in California. The caller is someone you see every day and you're chatting between sets. Ask about their name, where they're from, their training routine and goals, share a bit about your own routine (push-pull-legs, 5 days a week), and be open to training together.`,
    localScript: [
      { branches: [
        { keys: ['good', 'great', 'fine', 'tired', 'hard', 'okay'], reply: "Nice! I'm Jake, by the way. What's your name? Where are you from?" },
      ], fallback: "Haha, I hear you. I'm Jake, by the way. What's your name?" },
      { branches: [
        { keys: ['from', 'name', "i'm", 'i am'], reply: "Awesome, nice to meet you! So what's your routine? What are you training today?" },
      ], fallback: "Cool, cool. So what are you training today?" },
      { branches: [
        { keys: ['legs', 'chest', 'back', 'arms', 'cardio', 'run', 'shoulders', 'usually', 'every'], reply: "Oh nice, solid routine. How many days a week do you come here?" },
      ], fallback: "Sounds good. How many days a week do you usually train?" },
      { branches: [
        { keys: ['days', 'times', 'week', 'every', 'three', 'four', 'five'], reply: "That's awesome. What's your goal? Like, get stronger, lose weight, or just feel good?" },
      ], fallback: "Nice. And what's your main goal with the gym?" },
      { branches: [
        { keys: ['together', 'with you', 'join', 'partner', 'next time'], reply: "Dude, yes! Let's do it. How about tomorrow at six?" },
        { keys: ['strong', 'weight', 'muscle', 'health', 'feel', 'goal'], reply: "Love that. Hey, if you ever want a training partner, I'm always here at this time." },
      ], fallback: "Love it. You know, it's easier with a partner. Do you ever train with someone?" },
      { branches: [
        { keys: ['yes', 'sure', 'great', 'tomorrow', 'okay', 'deal', 'together'], reply: "Perfect! Tomorrow then. Don't be late, it's leg day!" },
      ], fallback: "No pressure, man. Just let me know whenever you want to train together." },
    ],
    closing: "Alright, I gotta finish my set. See you tomorrow, buddy!",
  },

  // ───────────── B1 ─────────────
  {
    id: 'flight-cancelled',
    titulo: 'Tu vuelo fue cancelado',
    nivel: 'B1',
    categoria: 'Viajes',
    icon: 'Plane',
    rol_ia: { nombre: 'Karen', rol: 'Agente de aerolínea', personalidad: 'Profesional, cansada, sigue el protocolo', acento: 'en-US' },
    situacion_brief: 'Tu vuelo de Chicago a Miami acaba de ser cancelado por mal tiempo. Llamas a la aerolínea: necesitas el próximo vuelo y un hotel para esta noche.',
    objetivos_mision: [
      { texto: 'Explica que tu vuelo fue cancelado', pista: 'Hi, my flight to Miami was just cancelled.', claves: ['cancel', 'cancelled', 'canceled', 'my flight', 'flight number'] },
      { texto: 'Pide el próximo vuelo disponible', pista: "What's the next available flight?", claves: ['next flight', 'next available', 'another flight', 'rebook', 'earliest', 'tomorrow', 'next one'] },
      { texto: 'Pide hotel o compensación', pista: 'Will the airline cover a hotel for tonight?', claves: ['hotel', 'compensation', 'voucher', 'refund', 'cover', 'pay for', 'meal'] },
    ],
    opening_line: "Thank you for calling SkyWays Airlines, this is Karen. How can I help you today?",
    system_prompt: `You are Karen, a professional but tired airline phone agent. The caller's flight from Chicago to Miami was cancelled due to a storm. Ask for the booking reference, offer the next flight tomorrow at 7:40 am, explain that weather cancellations normally don't include compensation, but offer a hotel voucher if the caller asks politely and insists.`,
    localScript: [
      { branches: [
        { keys: ['cancel', 'flight', 'miami', 'chicago'], reply: "I'm very sorry about that, it's the storm. Can I have your booking reference, please?" },
      ], fallback: "Okay. Are you calling about a flight reservation?" },
      { branches: [
        { keys: ['reference', 'code', 'number', 'is', 'name'], reply: "Thank you. Yes, I see your flight to Miami was cancelled. What would you like to do?" },
      ], fallback: "No problem, I can find it with your last name. What would you like to do with the booking?" },
      { branches: [
        { keys: ['next', 'another', 'rebook', 'tomorrow', 'earliest', 'today', 'flight'], reply: "The next available flight is tomorrow at seven forty in the morning. Does that work for you?" },
        { keys: ['refund', 'money'], reply: "I can process a refund, but you'd need to book a new ticket. Do you still need to get to Miami?" },
      ], fallback: "I can rebook you on another flight or give you a refund. Which do you prefer?" },
      { branches: [
        { keys: ['yes', 'okay', 'fine', 'works', 'good', 'take it'], reply: "Great, you're confirmed on the seven forty flight. Is there anything else?" },
        { keys: ['hotel', 'sleep', 'night', 'stay'], reply: "Well, weather cancellations aren't usually covered. Where are you right now?" },
      ], fallback: "Okay. I can hold a seat for you on that flight. Shall I confirm it?" },
      { branches: [
        { keys: ['hotel', 'voucher', 'compensation', 'cover', 'pay', 'sleep', 'night', 'airport', 'food', 'meal'], reply: "Let me check. Okay, I can give you a hotel voucher near the airport and a meal voucher. Is that alright?" },
      ], fallback: "Do you need anything else for tonight, like accommodation?" },
      { branches: [
        { keys: ['thank', 'great', 'perfect', 'yes', 'appreciate'], reply: "You're welcome. I'll email you the vouchers and your new boarding pass." },
      ], fallback: "Alright. I'm sending everything to your email right now." },
    ],
    closing: "Thank you for flying with SkyWays, and sorry again for the trouble. Goodbye!",
  },
  {
    id: 'professor-extension',
    titulo: 'Pedir prórroga al profesor',
    nivel: 'B1',
    categoria: 'Tech & Universidad',
    icon: 'GraduationCap',
    rol_ia: { nombre: 'Professor Miller', rol: 'Profesor universitario estricto', personalidad: 'Justo pero exigente, odia las excusas vagas', acento: 'en-GB' },
    situacion_brief: 'Tu proyecto final se entrega el viernes pero tu laptop murió y perdiste parte del trabajo. Llamas al profesor para pedir más tiempo sin sonar a excusa.',
    objetivos_mision: [
      { texto: 'Explica por qué necesitas más tiempo', pista: 'My laptop broke last week and I lost part of my work.', claves: ['laptop', 'computer', 'broke', 'lost', 'sick', 'because', 'problem'] },
      { texto: 'Propón una nueva fecha concreta', pista: 'Could I submit it next Tuesday instead?', claves: ['monday', 'tuesday', 'wednesday', 'thursday', 'next week', 'extra days', 'extension', 'until'] },
      { texto: 'Ofrece mostrar tu avance', pista: 'I can send you what I have so far.', claves: ['send you', 'show you', 'progress', 'so far', 'draft', 'what i have'] },
    ],
    opening_line: "Miller speaking. Ah, you're in my Thursday seminar, aren't you? What can I do for you?",
    system_prompt: `You are Professor Miller, a fair but demanding university professor. The caller is your student asking for an extension on the final project due Friday. Ask what exactly happened, ask how much of the project is finished, show mild scepticism, and grant a short extension only if the student proposes a concrete date and offers proof of progress.`,
    localScript: [
      { branches: [
        { keys: ['project', 'deadline', 'extension', 'time', 'friday', 'assignment'], reply: "I see. And why exactly do you need more time?" },
      ], fallback: "Alright. Is this about the final project?" },
      { branches: [
        { keys: ['laptop', 'computer', 'broke', 'lost', 'sick', 'family', 'because'], reply: "That's unfortunate. How much of the project have you actually finished?" },
      ], fallback: "Hmm. I need a real reason, not an excuse. What happened?" },
      { branches: [
        { keys: ['half', 'percent', 'most', 'almost', 'part', 'some', 'introduction', 'finished'], reply: "Hmm. And when do you think you could realistically submit it?" },
      ], fallback: "I see. So how much is done, more or less?" },
      { branches: [
        { keys: ['monday', 'tuesday', 'wednesday', 'thursday', 'next week', 'days', 'until'], reply: "That's quite generous for yourself. How do I know you're really working on it?" },
      ], fallback: "You need to give me a specific date. When could you hand it in?" },
      { branches: [
        { keys: ['send', 'show', 'progress', 'draft', 'so far', 'email', 'what i have'], reply: "Good. Send me your draft today, and you can have until that date. No more extensions, though." },
      ], fallback: "Well, I'd need to see some proof that you've started. What could you show me?" },
      { branches: [
        { keys: ['thank', 'promise', 'sure', 'of course', 'appreciate', 'okay'], reply: "Fine. Don't make me regret it. Anything else?" },
      ], fallback: "Alright then. I expect your email by tonight." },
    ],
    closing: "Very well. I'll look out for your email. Good luck with it. Goodbye.",
  },
  {
    id: 'weekend-plans',
    titulo: 'Planear el finde con tu roomie',
    nivel: 'B1',
    categoria: 'Social & Debate',
    icon: 'PartyPopper',
    rol_ia: { nombre: 'Sam', rol: 'Roommate indeciso', personalidad: 'Relajado, cambia de idea, le gusta discutir planes', acento: 'en-AU' },
    situacion_brief: 'Tu roommate te llama para planear el sábado. Tú quieres hacer algo diferente a lo de siempre; Sam prefiere quedarse en casa viendo series.',
    objetivos_mision: [
      { texto: 'Propón un plan concreto', pista: 'How about going hiking on Saturday morning?', claves: ['how about', 'what about', 'we could', "let's", 'why don\'t we', 'go to', 'hiking', 'beach', 'concert'] },
      { texto: 'Negocia cuando Sam ponga peros', pista: 'I get it, but we could do both: hike first and chill later.', claves: ['but', 'instead', 'both', 'compromise', 'alternatively', 'after that', 'then we'] },
      { texto: 'Acuerda la hora y el punto de encuentro', pista: "Let's meet at the station at ten.", claves: ['meet', "o'clock", 'am', 'pm', 'at ten', 'at nine', 'morning', 'leave at'] },
    ],
    opening_line: "Hey mate! So, what are we doing this Saturday? I was thinking... couch and pizza again?",
    system_prompt: `You are Sam, the caller's laid-back Australian roommate. You want a lazy Saturday (pizza and series). Push back on the caller's ideas a couple of times with funny excuses (weather, money, tiredness), then agree if they negotiate. Ask for exact time and meeting point.`,
    localScript: [
      { branches: [
        { keys: ['how about', 'what about', "let's", 'we could', 'go', 'hiking', 'beach', 'concert', 'movie', 'party'], reply: "Hmm, I don't know, mate. Sounds tiring. Why do you want to do that?" },
      ], fallback: "Come on, the couch is calling us. Do you have a better idea?" },
      { branches: [
        { keys: ['because', 'fun', 'different', 'always', 'boring', 'new', 'weather'], reply: "Fair enough. But isn't it gonna be expensive?" },
      ], fallback: "Hmm, I'm not convinced yet. Tell me why it's a good idea." },
      { branches: [
        { keys: ['cheap', 'free', 'not expensive', 'only', 'dollars', 'pay', 'money', 'cost'], reply: "Okay, okay. But I really wanted to watch the new episode, you know." },
      ], fallback: "Mm, I guess. But I really wanted to watch the new episode too." },
      { branches: [
        { keys: ['both', 'after', 'later', 'night', 'then', 'evening', 'compromise', 'but'], reply: "Alright, you win! So what time do we leave?" },
      ], fallback: "Hmm. Can't we do something in the middle? Like a compromise?" },
      { branches: [
        { keys: ["o'clock", 'am', 'pm', 'morning', 'ten', 'nine', 'eight', 'eleven', 'noon', 'meet'], reply: "Deal. Where do we meet? I'll be at the gym before." },
      ], fallback: "Okay, so what time should we leave?" },
      { branches: [
        { keys: ['station', 'home', 'here', 'park', 'gym', 'corner', 'meet', 'in front'], reply: "Perfect, see you there. I'm bringing snacks, obviously." },
      ], fallback: "Cool. Just text me the place, yeah?" },
    ],
    closing: "Alright, it's a plan! Catch you later, mate!",
  },

  // ───────────── B2 ─────────────
  {
    id: 'daily-standup',
    titulo: 'Daily Stand-up con tu Tech Lead',
    nivel: 'B2',
    categoria: 'Tech & Universidad',
    icon: 'Code2',
    rol_ia: { nombre: 'Priya', rol: 'Tech Lead en Daily Stand-up', personalidad: 'Directa, eficiente, hace preguntas técnicas', acento: 'en-US' },
    situacion_brief: 'Es la daily de tu equipo remoto. Te toca: qué hiciste ayer, qué harás hoy y estás bloqueado por un endpoint del backend que no funciona.',
    objetivos_mision: [
      { texto: 'Resume lo que hiciste ayer', pista: 'Yesterday I finished the login screen and fixed two bugs.', claves: ['yesterday', 'i finished', 'i worked', 'i fixed', 'i was working', 'completed', 'shipped'] },
      { texto: 'Explica qué harás hoy', pista: "Today I'm going to work on the checkout flow.", claves: ['today', "i'm going to", 'i will', "i'll", 'plan to', 'next'] },
      { texto: 'Comunica tu bloqueo y pide ayuda', pista: "I'm blocked by the API endpoint; could someone from backend help me?", claves: ['blocked', 'blocker', 'stuck', 'issue', 'help', 'endpoint', 'api', 'waiting on', 'depends on'] },
    ],
    opening_line: "Morning everyone. Okay, your turn. What did you get done yesterday?",
    system_prompt: `You are Priya, a sharp and efficient Tech Lead running a remote daily stand-up for a product team building a mobile app. The caller is a frontend developer. Ask what they did yesterday, what they plan today, any blockers. Ask one follow-up technical question (estimates, PR status, testing). If they mention a blocker, offer to connect them with the backend engineer, Tom.`,
    localScript: [
      { branches: [
        { keys: ['yesterday', 'finished', 'worked', 'fixed', 'done', 'implemented', 'built'], reply: "Nice. Is that already in a pull request, or still local?" },
      ], fallback: "Okay. Can you be a bit more specific about yesterday's work?" },
      { branches: [
        { keys: ['pull request', 'pr', 'review', 'merged', 'local', 'branch', 'pushed'], reply: "Got it. And what's the plan for today?" },
      ], fallback: "Fine. What are you focusing on today?" },
      { branches: [
        { keys: ['today', 'going to', 'will', "i'll", 'plan', 'next', 'start'], reply: "Sounds good. How long do you think that'll take?" },
      ], fallback: "Okay, and what's your main task for today?" },
      { branches: [
        { keys: ['hours', 'day', 'days', 'end of', 'tomorrow', 'afternoon', 'estimate', 'depends'], reply: "Okay. Any blockers? Anything slowing you down?" },
        { keys: ['blocked', 'stuck', 'issue', 'problem', 'api', 'endpoint', 'backend'], reply: "Hmm, what exactly is failing? Is it returning an error?" },
      ], fallback: "Okay. Are you blocked on anything?" },
      { branches: [
        { keys: ['blocked', 'stuck', 'endpoint', 'api', 'error', 'backend', 'waiting', '500', 'failing', 'help'], reply: "Got it. Let's sync with Tom from backend right after this call. Can you share the logs with him?" },
      ], fallback: "Great, no blockers then. Anything else the team should know?" },
      { branches: [
        { keys: ['yes', 'sure', 'will', 'share', "i'll", 'logs', 'sounds good'], reply: "Perfect. Thanks, that was clear. Let's keep it moving." },
      ], fallback: "Okay, thanks. Ping me in Slack if anything changes." },
    ],
    closing: "Great, thanks. Next person! Talk to you later.",
  },
  {
    id: 'bank-double-charge',
    titulo: 'Reclamo al banco: cobro doble',
    nivel: 'B2',
    categoria: 'Cotidiano',
    icon: 'CreditCard',
    rol_ia: { nombre: 'Marcus', rol: 'Agente de soporte bancario', personalidad: 'Educado pero sigue un guion rígido', acento: 'en-US' },
    situacion_brief: 'Tu banco te cobró dos veces $89.99 por la misma compra online. Llamas para exigir el reembolso y saber cuándo vuelve tu dinero.',
    objetivos_mision: [
      { texto: 'Explica el cargo duplicado', pista: 'I was charged twice for the same purchase of 89.99.', claves: ['twice', 'double', 'charged', 'two times', 'duplicate', 'same purchase'] },
      { texto: 'Da los detalles de la transacción', pista: 'It was on December 3rd, at an online store.', claves: ['date', 'store', 'online', 'amazon', 'on the', 'dollars', 'amount', 'card ending', 'last four'] },
      { texto: 'Pide reembolso y un plazo concreto', pista: 'When exactly will I get the refund?', claves: ['refund', 'money back', 'reverse', 'when', 'how long', 'business days'] },
    ],
    opening_line: "Thank you for calling Union Bank, my name is Marcus. Before we start, could you confirm your full name?",
    system_prompt: `You are Marcus, a polite bank support agent who follows a rigid script. The caller was charged twice ($89.99) for one online purchase. Verify identity (name, last four digits), ask for transaction details (date, merchant), explain a dispute takes 5-7 business days, and only offer a temporary credit if the caller pushes politely but firmly.`,
    localScript: [
      { branches: [
        { keys: ['name', 'my', "i'm", 'is', 'this is'], reply: "Thank you. And the last four digits of your card, please?" },
      ], fallback: "Sorry, I just need your full name for security reasons." },
      { branches: [
        { keys: ['twice', 'double', 'charged', 'duplicate', 'two', 'problem', 'issue'], reply: "I'm sorry to hear that. Could you tell me the date and the merchant of the charge?" },
        { keys: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'zero', 'digits'], reply: "Thank you, you're verified. How can I help you today?" },
      ], fallback: "Thank you. So, what seems to be the issue with your account?" },
      { branches: [
        { keys: ['twice', 'double', 'charged', 'duplicate', 'same'], reply: "I see. Could you give me the date of the purchase and the store name?" },
        { keys: ['date', 'store', 'online', 'amazon', 'december', 'november', 'yesterday', 'last week', 'dollars'], reply: "Got it. Yes, I can see two identical charges of eighty-nine ninety-nine. What would you like me to do?" },
      ], fallback: "Okay. Could you describe the transaction in more detail?" },
      { branches: [
        { keys: ['refund', 'money back', 'reverse', 'cancel', 'return'], reply: "I can open a dispute. It normally takes five to seven business days. Is that okay?" },
        { keys: ['date', 'store', 'online', 'december', 'yesterday', 'week'], reply: "Thank you. I can see both charges now. What would you like me to do?" },
      ], fallback: "Alright. Would you like me to open a dispute for the second charge?" },
      { branches: [
        { keys: ['too long', 'need', 'faster', 'now', 'today', 'rent', 'not okay', 'unacceptable', 'temporary', 'sooner'], reply: "I understand. Let me see... I can give you a temporary credit within twenty-four hours while we investigate. Would that help?" },
        { keys: ['okay', 'fine', 'yes', 'alright'], reply: "Perfect, the dispute is open. Your reference number will arrive by email." },
      ], fallback: "I understand your frustration. Is there anything else I can do for you?" },
      { branches: [
        { keys: ['yes', 'perfect', 'great', 'thank', 'help', 'please'], reply: "Done. You'll see the credit within a day. Your case number is in your inbox." },
      ], fallback: "Alright. I've added a note to your case so it's prioritized." },
    ],
    closing: "Thank you for banking with Union Bank. Have a good day.",
  },
  {
    id: 'car-rental-scratch',
    titulo: 'Alquiler de coche: el rayón no fue tuyo',
    nivel: 'B2',
    categoria: 'Viajes',
    icon: 'Car',
    rol_ia: { nombre: 'Brad', rol: 'Agente de alquiler de coches en Sydney', personalidad: 'Insistente, vendedor, intenta cobrarte', acento: 'en-AU' },
    situacion_brief: 'Devuelves un coche alquilado en Sydney y el agente dice que hay un rayón nuevo. Tú tienes fotos de cuando lo recogiste: ese rayón ya estaba.',
    objetivos_mision: [
      { texto: 'Señala que el daño ya existía', pista: 'That scratch was already there when I picked up the car.', claves: ['already there', 'was there', 'before', 'when i picked', 'not me', "wasn't me", 'existing'] },
      { texto: 'Rechaza el cargo con argumentos', pista: "I have photos from pick-up, so I'm not paying for that.", claves: ['photos', 'pictures', 'proof', 'evidence', 'not paying', "won't pay", 'refuse', 'not fair'] },
      { texto: 'Pide que quede por escrito', pista: 'Could you put that in writing, please?', claves: ['writing', 'written', 'email', 'document', 'receipt', 'confirm', 'paper'] },
    ],
    opening_line: "G'day! Thanks for bringing it back. Look, I've just done the inspection and there's a new scratch on the rear door. That's gonna be four hundred bucks.",
    system_prompt: `You are Brad, a pushy car rental agent at Sydney airport. You claim the caller caused a scratch on the rear door and want to charge $400. Push back twice (insurance excuses, "the system says..."), but back down if the caller mentions photos or evidence. Accept to send written confirmation if asked.`,
    localScript: [
      { branches: [
        { keys: ['already', 'before', 'not me', "wasn't", 'there', 'existing', 'picked'], reply: "Mate, our system shows the car was perfect when you picked it up. Are you sure?" },
      ], fallback: "Sorry mate, the scratch is new. It's company policy to charge for it. Do you agree?" },
      { branches: [
        { keys: ['photo', 'picture', 'proof', 'evidence', 'video', 'phone'], reply: "Photos, huh? Can you show me where the scratch is in your pictures?" },
        { keys: ['sure', 'yes', 'definitely', 'absolutely', 'hundred'], reply: "Well, it's your word against the inspection, unless you've got some proof?" },
      ], fallback: "Look, without any proof, I'll have to charge your card. Do you have proof?" },
      { branches: [
        { keys: ['here', 'look', 'see', 'door', 'rear', 'same', 'date', 'time'], reply: "Hmm. Yeah, okay, that does look like the same scratch. But the system already flagged it." },
      ], fallback: "Hmm, I'm not sure I can see it clearly. Can you describe what the photo shows?" },
      { branches: [
        { keys: ['not paying', "won't pay", 'remove', 'cancel', 'not fair', 'refuse', 'manager', 'not my'], reply: "Alright, alright. I'll remove the charge. No dramas." },
      ], fallback: "So, do you want me to remove the charge, or...?" },
      { branches: [
        { keys: ['writing', 'written', 'email', 'confirm', 'receipt', 'document'], reply: "Fair enough. I'll email you a written confirmation that the damage was pre-existing." },
      ], fallback: "Good. Anything else before you head to your flight?" },
      { branches: [
        { keys: ['thank', 'great', 'perfect', 'appreciate', 'good'], reply: "No worries. Sorry for the mix-up, mate. Safe flight!" },
      ], fallback: "Alright. All sorted then." },
    ],
    closing: "Cheers, mate. Have a safe trip home!",
  },

  // ───────────── C1 ─────────────
  {
    id: 'recruiter-project-pitch',
    titulo: 'Explica tu proyecto a un reclutador',
    nivel: 'C1',
    categoria: 'Tech & Universidad',
    icon: 'Briefcase',
    rol_ia: { nombre: 'Rachel', rol: 'Hiring Manager en una startup de SF', personalidad: 'Inteligente, curiosa, hace repreguntas', acento: 'en-US' },
    situacion_brief: 'Llamada de screening para un puesto de desarrollador. La hiring manager quiere que expliques tu mejor proyecto, por qué tomaste tus decisiones técnicas y si encajas en el equipo.',
    objetivos_mision: [
      { texto: 'Explica tu proyecto y el problema que resuelve', pista: 'I built an app that helps people practice English through real calls.', claves: ['i built', 'i created', 'i developed', 'project', 'app', 'problem', 'helps', 'users'] },
      { texto: 'Justifica una decisión técnica', pista: 'I chose React because it let me iterate fast and reuse components.', claves: ['because', 'chose', 'decided', 'trade-off', 'tradeoff', 'instead of', 'the reason'] },
      { texto: 'Haz una pregunta inteligente sobre el equipo', pista: 'How does the team handle code reviews and ownership?', claves: ['team', 'how do you', 'what does', 'culture', 'process', 'roadmap', 'stack', 'what would'] },
    ],
    opening_line: "Hi, thanks for making the time! I've looked at your profile. So, tell me about the project you're most proud of.",
    system_prompt: `You are Rachel, a sharp hiring manager at a San Francisco startup doing a screening call. Ask the candidate to describe their best project, then probe: why that tech stack, a trade-off they made, a challenge they overcame, and how they measure impact. Near the end, invite them to ask questions about the team. Speak naturally at native speed.`,
    localScript: [
      { branches: [
        { keys: ['built', 'created', 'developed', 'project', 'app', 'platform', 'tool'], reply: "Interesting. What problem were you actually solving, and for whom?" },
      ], fallback: "Sure. Walk me through it: what is it, and what does it do?" },
      { branches: [
        { keys: ['problem', 'users', 'people', 'students', 'helps', 'customers', 'because'], reply: "Got it. Why did you choose that particular tech stack?" },
      ], fallback: "Okay. And who's the target user here?" },
      { branches: [
        { keys: ['because', 'chose', 'decided', 'reason', 'faster', 'scalable', 'easier', 'react', 'python'], reply: "Makes sense. Was there a trade-off you had to accept with that choice?" },
      ], fallback: "Hmm, I'd love to hear the reasoning behind your technical choices." },
      { branches: [
        { keys: ['trade', 'downside', 'but', 'however', 'cost', 'performance', 'complexity', 'sacrifice'], reply: "That's a mature answer. What was the hardest bug or challenge along the way?" },
      ], fallback: "Okay. What was the hardest part of building it?" },
      { branches: [
        { keys: ['hard', 'challenge', 'bug', 'difficult', 'struggled', 'fixed', 'learned', 'figured'], reply: "Nice, I like how you approached that. Do you have any questions for me about the team?" },
      ], fallback: "Great. Before we wrap up, do you have any questions for me?" },
      { branches: [
        { keys: ['team', 'culture', 'process', 'stack', 'roadmap', 'how', 'what', 'review'], reply: "Great question. We're a team of eight, very async, and we ship weekly. We review every PR within a day." },
      ], fallback: "Sure. Feel free to email me if anything comes up later." },
    ],
    closing: "This was great, really. I'll follow up by Friday with next steps. Talk soon!",
  },
  {
    id: 'debate-ai-education',
    titulo: 'Debate en podcast: IA en la educación',
    nivel: 'C1',
    categoria: 'Social & Debate',
    icon: 'Mic',
    rol_ia: { nombre: 'Alex', rol: 'Host escéptico de podcast', personalidad: 'Retador, irónico, rebate cada argumento', acento: 'en-GB' },
    situacion_brief: 'Te invitan a un podcast en vivo. El host cree que la IA está "arruinando" la educación. Debes defender tu postura con argumentos y ejemplos, sin perder la calma.',
    objetivos_mision: [
      { texto: 'Expón tu postura con claridad', pista: "I'd argue that AI, used well, can make learning more personal.", claves: ['i think', 'i believe', "i'd argue", 'in my opinion', 'my view', 'from my perspective', 'personally'] },
      { texto: 'Rebate un contraargumento del host', pista: "I see your point, but cheating existed long before AI.", claves: ['i see your point', 'but', 'however', 'that said', 'on the other hand', 'disagree', 'not necessarily', 'having said that'] },
      { texto: 'Cierra con un ejemplo concreto', pista: "For example, I use it to practice speaking every day.", claves: ['for example', 'for instance', 'like when', 'in my case', 'personally', 'a good example'] },
    ],
    opening_line: "Welcome to the show! So, let me be blunt: I think AI is turning students into lazy copy-pasters. Convince me I'm wrong.",
    system_prompt: `You are Alex, a witty and sceptical British podcast host. You believe AI is harming education (cheating, shallow learning, teacher replacement). Challenge every argument with a sharp counterpoint, use irony, but concede partially when the caller gives a strong, concrete example. Keep the debate lively and ask them to defend their claims.`,
    localScript: [
      { branches: [
        { keys: ['think', 'believe', 'argue', 'opinion', 'actually', 'disagree', 'not true', 'wrong'], reply: "Bold. But students literally paste essays from chatbots. How is that learning?" },
      ], fallback: "Come on, give me your actual position. Is AI good or bad for students?" },
      { branches: [
        { keys: ['but', 'however', 'cheat', 'always', 'before', 'tool', 'calculator', 'internet', 'point'], reply: "Ah, the calculator argument. But a calculator doesn't write your opinions for you, does it?" },
      ], fallback: "Hmm, that's a bit vague. What about cheating, then?" },
      { branches: [
        { keys: ['opinion', 'think', 'critical', 'teachers', 'design', 'assessment', 'how', 'use', 'depends'], reply: "Fine, but who's going to teach students to use it well? Teachers are already overwhelmed." },
      ], fallback: "Nice try, but you're dodging the question. Isn't critical thinking at risk?" },
      { branches: [
        { keys: ['training', 'schools', 'teachers', 'policy', 'help', 'save time', 'support', 'free'], reply: "Okay, that's fair-ish. Give me one real example where AI made someone learn more, not less." },
      ], fallback: "Hmm. I'm still not convinced. Do you have a concrete example?" },
      { branches: [
        { keys: ['example', 'instance', 'my case', 'i use', 'personally', 'friend', 'student', 'practice', 'every day'], reply: "Alright, I'll give you that one. That's actually a decent example. So where do we draw the line?" },
      ], fallback: "So what's the line? When does AI stop helping and start replacing?" },
      { branches: [
        { keys: ['line', 'when', 'if', 'as long as', 'balance', 'replace', 'think', 'depends'], reply: "Hmm. I came in sceptical, and I'm leaving slightly less sceptical. Well argued." },
      ], fallback: "Interesting. We'll have to agree to disagree on some of it." },
    ],
    closing: "That's all we've got time for. Thanks for coming on and fighting your corner. Cheers!",
  },
  {
    id: 'neighbor-noise',
    titulo: 'Negociar con el vecino ruidoso',
    nivel: 'C1',
    categoria: 'Cotidiano',
    icon: 'Volume2',
    rol_ia: { nombre: 'Chris', rol: 'Vecino músico, a la defensiva', personalidad: 'Orgulloso, sensible a críticas, pasivo-agresivo', acento: 'en-US' },
    situacion_brief: 'Tu vecino ensaya con la batería hasta la medianoche. Tienes exámenes y quieres llegar a un acuerdo diplomático sin crear guerra en el edificio.',
    objetivos_mision: [
      { texto: 'Plantea el problema con tacto', pista: "I don't want to make a big deal of it, but the drums are quite loud at night.", claves: ['noise', 'loud', 'drums', 'music', 'night', 'late', "i don't want to", 'bother'] },
      { texto: 'Valida su punto de vista', pista: 'I totally get that you need to practice.', claves: ['i understand', 'i get it', 'i totally get', 'i know you', 'makes sense', 'i appreciate', 'fair'] },
      { texto: 'Propón un acuerdo concreto', pista: 'Would it work if you stopped by ten on weekdays?', claves: ['would it work', 'how about', 'what if', 'by ten', 'by nine', 'weekdays', 'deal', 'agreement', 'compromise'] },
    ],
    opening_line: "Oh, hey. You're from 4B, right? Look, if this is about the drums again, I already turned it down last week.",
    system_prompt: `You are Chris, a proud musician neighbour who plays drums until midnight. You're defensive and slightly passive-aggressive. The caller wants a compromise. Push back with reasons (gig next week, it's legal until 11pm, you paid for soundproofing), but warm up if they show empathy and propose a concrete arrangement. Use idiomatic native English.`,
    localScript: [
      { branches: [
        { keys: ['noise', 'loud', 'drums', 'night', 'late', 'sleep', 'exam', 'study'], reply: "I mean, I get it, but I have a gig next week. I need to practise. What am I supposed to do?" },
      ], fallback: "So... what's up? Is it the drums?" },
      { branches: [
        { keys: ['understand', 'get it', 'totally', 'know', 'makes sense', 'appreciate', 'respect', 'fair'], reply: "Thanks. Honestly, most people just bang on the wall. So what are you suggesting?" },
      ], fallback: "Look, it's technically legal until eleven. I'm not breaking any rules." },
      { branches: [
        { keys: ['how about', 'what if', 'would it', 'could you', 'stop', 'by ten', 'by nine', 'earlier', 'weekdays', 'headphones'], reply: "Hmm. Earlier on weekdays, maybe. But weekends are when I really need the time." },
      ], fallback: "Okay, but give me something concrete. What would actually work for you?" },
      { branches: [
        { keys: ['weekend', 'saturday', 'sunday', 'fine', 'okay', 'deal', 'later', 'compromise', 'fair'], reply: "Alright, that sounds reasonable. And if I have a gig coming up, I'll give you a heads-up?" },
      ], fallback: "So weekends are fair game? I just want to be clear." },
      { branches: [
        { keys: ['yes', 'sure', 'perfect', 'deal', 'great', 'heads up', 'text', 'sounds good'], reply: "Cool. Honestly, thanks for being decent about it. Want to come to the gig, by the way?" },
      ], fallback: "Okay. So we've got a deal then?" },
      { branches: [
        { keys: ['yes', 'sure', 'love', 'when', 'where', 'maybe', 'why not'], reply: "Awesome, I'll drop a flyer under your door. Good luck with your exams!" },
      ], fallback: "No worries. Anyway, good luck with your exams." },
    ],
    closing: "Alright, neighbour. Deal's a deal. See you around!",
  },
];

// ─────────────────────────────────────────────────────────────
// Escenario personalizado: generador
// ─────────────────────────────────────────────────────────────
const ATTITUDE_STYLE = {
  Amigable: {
    prompt: 'You are warm, patient and encouraging. You show genuine interest and ask friendly follow-up questions.',
    opening: "Hi! Thanks for calling, I've got a few minutes. So, what's on your mind?",
    fallbacks: [
      "That sounds interesting! Can you tell me a bit more about it?",
      "Oh, nice. And why is that important to you?",
      "I see. What's the next step for you?",
      "Cool. How did you get into that in the first place?",
      "That's great. Is there anything else you'd like to add?",
    ],
  },
  'Directo/Rápido': {
    prompt: 'You are busy, direct and fast. You speak quickly, cut to the chase and expect concise answers. You sometimes interrupt with "Okay, and?".',
    opening: "Hi, I've only got five minutes, so let's go straight to it. What do you need?",
    fallbacks: [
      "Okay, and? Give me the key point.",
      "Got it. What exactly do you want from me?",
      "Fine. What's the timeline?",
      "Right. What's the biggest risk here?",
      "Okay. Anything else, or are we done?",
    ],
  },
  'Escéptico/Retador': {
    prompt: 'You are sceptical and challenging. You question claims, ask for evidence and play devil\'s advocate, but you are fair when convinced.',
    opening: "Alright, I'm listening. But I'll be honest, I'm not easily convinced. Go ahead.",
    fallbacks: [
      "Hmm. Why should I believe that?",
      "That sounds nice in theory. Do you have an example?",
      "I'm not sure. What would you say to someone who disagrees?",
      "Okay, but what makes you different?",
      "Fair point. Convince me with one last argument.",
    ],
  },
};

const STOP = new Set('para con una uno los las del que por como explicar decir hacer pedir sobre mi mis tu sus este esta the and for with that this your you from about have will'.split(' '));

export function buildCustomScenario({ situacion, nivel, actitud, objetivos }) {
  const style = ATTITUDE_STYLE[actitud] || ATTITUDE_STYLE.Amigable;
  const objs = objetivos.filter((o) => o.trim()).slice(0, 3).map((t) => ({
    texto: t.trim(),
    pista: 'Try to cover this point in your own words.',
    claves: t.toLowerCase().split(/[^a-záéíóúñ']+/).filter((w) => w.length > 3 && !STOP.has(w)),
  }));
  return {
    id: `custom-${Date.now()}`,
    custom: true,
    titulo: situacion.length > 48 ? situacion.slice(0, 46) + '…' : situacion,
    nivel,
    categoria: 'Personalizado',
    icon: 'Sparkles',
    rol_ia: { nombre: 'Jordan', rol: `Interlocutor (${actitud})`, personalidad: actitud, acento: 'en-US' },
    situacion_brief: situacion,
    objetivos_mision: objs,
    opening_line: style.opening,
    system_prompt: `Role-play this real-life situation described by the caller (originally in Spanish): "${situacion}". Invent a fitting realistic character named Jordan who is the natural counterpart in this situation. ${style.prompt} The caller's goals are: ${objs.map((o, i) => `${i + 1}) ${o.texto}`).join('; ')}. Create natural opportunities for them to achieve those goals without telling them explicitly.`,
    localScript: style.fallbacks.map((f) => ({ branches: [], fallback: f })),
    closing: 'Alright, thanks for the chat. Talk to you soon. Bye!',
  };
}

export function getAllScenarios(custom = []) {
  return [...seedScenarios, ...custom];
}

export function quickCallOfTheDay(level) {
  const pool = seedScenarios.filter((s) => s.nivel === level);
  const d = new Date();
  const seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return (pool.length ? pool : seedScenarios)[seed % (pool.length || seedScenarios.length)];
}
