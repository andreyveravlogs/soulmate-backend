const express = require('express');
const cors    = require('cors');
const fetch   = require('node-fetch');

const app  = express();
const PORT = process.env.PORT || 3000;

const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN || '';

app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => res.json({ status: 'OK', service: 'Soulmate Image API' }));

// Generate image
app.post('/generate', async (req, res) => {
  try {
    const { gender = 'woman', answers = [] } = req.body;
    const prompt = buildPrompt(gender, answers);
    console.log('Prompt:', prompt);

    // Call Replicate with Prefer: wait (synchronous, up to 60s)
    const response = await fetch(
      'https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${REPLICATE_API_TOKEN}`,
          'Content-Type': 'application/json',
          'Prefer': 'wait=55'
        },
        body: JSON.stringify({
          input: {
            prompt,
            num_outputs: 1,
            aspect_ratio: '3:4',
            output_format: 'webp',
            output_quality: 85,
            go_fast: true
          }
        })
      }
    );

    const prediction = await response.json();
    console.log('Replicate response status:', prediction.status);

    if (prediction.error) {
      console.error('Replicate error:', prediction.error);
      return res.status(500).json({ error: prediction.error });
    }

    // Already done
    if (prediction.status === 'succeeded' && prediction.output?.length > 0) {
      return res.json({ imageUrl: prediction.output[0] });
    }

    // Still processing — poll
    if (prediction.id) {
      const imageUrl = await poll(prediction.id);
      return res.json({ imageUrl });
    }

    return res.status(500).json({ error: 'No prediction ID returned' });

  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

async function poll(id) {
  for (let i = 0; i < 40; i++) {
    await sleep(2000);
    const r = await fetch(`https://api.replicate.com/v1/predictions/${id}`, {
      headers: { 'Authorization': `Bearer ${REPLICATE_API_TOKEN}` }
    });
    const data = await r.json();
    console.log(`Poll ${i+1}: ${data.status}`);
    if (data.status === 'succeeded' && data.output?.length > 0) return data.output[0];
    if (data.status === 'failed') throw new Error('Generation failed: ' + data.error);
  }
  throw new Error('Timeout');
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function buildPrompt(gender, answers) {
  const subject = gender === 'woman'
    ? 'portrait of a beautiful young woman'
    : 'portrait of a handsome young man';

  const moods    = ['fresh morning energy', 'bright natural look', 'warm golden hour glow', 'mysterious night energy'];
  const eyes     = ['intelligent deep eyes', 'warm kind eyes', 'joyful expressive eyes', 'confident strong eyes'];
  const emotions = ['passionate intense expression', 'calm serene expression', 'curious playful expression', 'protective loyal expression'];

  const mood    = moods   [answers[0]  ?? 0] || moods[0];
  const eyeLook = eyes    [answers[4]  ?? 0] || eyes[0];
  const emotion = emotions[answers[8]  ?? 0] || emotions[0];

  return `hyperrealistic pencil sketch, ${subject}, ${eyeLook}, ${emotion}, ${mood}, graphite drawing on cream textured paper, fine art portrait sketch, detailed facial features, cross-hatching shading technique, professional pencil artwork, realistic hair strands, soft natural lighting, high detail, 8k, no text, no watermark`;
}

app.listen(PORT, () => console.log(`✅ Running on port ${PORT}`));
