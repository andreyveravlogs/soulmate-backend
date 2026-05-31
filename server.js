const express = require('express');
const cors    = require('cors');
const fetch   = require('node-fetch');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Tu API key de Replicate va aquí (o en variable de entorno en Railway)
const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN || 'TU_TOKEN_AQUI';

app.use(cors()); // permite llamadas desde cualquier origen
app.use(express.json());

// ── Health check
app.get('/', (req, res) => res.json({ status: 'OK', service: 'Soulmate Image API' }));

// ── Endpoint principal: genera imagen
// POST /generate  { gender: 'woman'|'man', answers: [...], traits: {...} }
app.post('/generate', async (req, res) => {
  try {
    const { gender = 'woman', answers = [], traits = {} } = req.body;

    // Construir prompt detallado basado en respuestas
    const prompt = buildPrompt(gender, answers, traits);
    console.log('Generating image for gender:', gender);
    console.log('Prompt:', prompt);

    // Llamar a Replicate — Flux.1 Schnell (más rápido, $0.003/imagen)
    const startRes = await fetch('https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
        'Prefer': 'wait'  // espera el resultado directo (hasta 60s)
      },
      body: JSON.stringify({
        input: {
          prompt: prompt,
          num_outputs: 1,
          aspect_ratio: '3:4',   // formato retrato
          output_format: 'webp',
          output_quality: 80,
          go_fast: true
        }
      })
    });

    const prediction = await startRes.json();

    if (prediction.error) {
      console.error('Replicate error:', prediction.error);
      return res.status(500).json({ error: prediction.error });
    }

    // Si ya terminó (Prefer: wait)
    if (prediction.output && prediction.output.length > 0) {
      return res.json({ imageUrl: prediction.output[0] });
    }

    // Si no terminó, hacer polling
    const imageUrl = await pollPrediction(prediction.id);
    return res.json({ imageUrl });

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Polling para esperar resultado
async function pollPrediction(id) {
  const maxAttempts = 30;
  for (let i = 0; i < maxAttempts; i++) {
    await sleep(2000);
    const r = await fetch(`https://api.replicate.com/v1/predictions/${id}`, {
      headers: { 'Authorization': `Bearer ${REPLICATE_API_TOKEN}` }
    });
    const data = await r.json();
    if (data.status === 'succeeded' && data.output) return data.output[0];
    if (data.status === 'failed') throw new Error('Prediction failed: ' + data.error);
  }
  throw new Error('Timeout waiting for image');
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── Construir prompt según género y respuestas
function buildPrompt(gender, answers, traits) {
  const subject = gender === 'woman'
    ? 'a beautiful young woman, feminine features'
    : 'a handsome young man, masculine features';

  // Mapear respuestas a características visuales
  const energyMap  = ['morning light, fresh look', 'daylight, natural look', 'golden hour, warm glow', 'night mood, mysterious'];
  const valueMap   = ['intelligent thoughtful eyes', 'warm kind soft smile', 'joyful laughing expression', 'confident ambitious look'];
  const emotionMap = ['passionate intense gaze', 'calm serene peaceful expression', 'curious playful look', 'strong protective presence'];
  const firstMap   = ['deep captivating eyes', 'bright warm smile', 'graceful posture', 'radiant positive energy'];

  const energy  = energyMap [answers[0]  ?? 0];
  const value   = valueMap  [answers[4]  ?? 0];
  const emotion = emotionMap[answers[8]  ?? 0];
  const first   = firstMap  [answers[18] ?? 0];

  return [
    `hyperrealistic pencil sketch portrait of ${subject},`,
    `${value}, ${emotion}, ${first},`,
    `${energy},`,
    `graphite drawing on textured paper, fine art sketch,`,
    `detailed facial features, photorealistic pencil work,`,
    `soft shading, cross-hatching technique, charcoal and pencil,`,
    `high detail eyes, natural hair, soft expression,`,
    `professional portrait artist style, 8k resolution,`,
    `no text, no watermark, clean background`
  ].join(' ');
}

app.listen(PORT, () => console.log(`✅ Soulmate API running on port ${PORT}`));
