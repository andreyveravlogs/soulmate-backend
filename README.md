# 🔮 Soulmate Quiz — Backend Setup

## Paso 1: Crear cuenta en Replicate

1. Ve a <https://replicate.com> y crea cuenta (gratis)
1. Ve a <https://replicate.com/account/api-tokens>
1. Crea un token → copia el token (empieza con `r8_...`)
1. Agrega $5 de crédito en Billing (dura ~1,600 imágenes a $0.003 c/u)

## Paso 2: Subir a Railway

1. Ve a <https://railway.app> y crea cuenta con GitHub
1. Haz clic en “New Project” → “Deploy from GitHub repo”
- O usa “Empty Project” → “Add Service” → “GitHub Repo”
1. Sube esta carpeta `soulmate-backend` a un repositorio de GitHub
1. Conecta ese repositorio en Railway

## Paso 3: Configurar variable de entorno en Railway

1. En tu proyecto Railway, ve a tu servicio → “Variables”
1. Agrega:
- Name: `REPLICATE_API_TOKEN`
- Value: `r8_TU_TOKEN_AQUI`
1. Railway redesplegará automáticamente

## Paso 4: Obtener tu URL pública

1. En Railway → tu servicio → “Settings” → “Networking”
1. Haz clic en “Generate Domain”
1. Tu URL será algo como: `https://soulmate-backend-production.up.railway.app`

## Paso 5: Actualizar el frontend

En el archivo `soulmate-quiz.html`, busca esta línea:

```
const BACKEND_URL = 'TU_URL_DE_RAILWAY_AQUI';
```

Y reemplázala con tu URL de Railway.

## Costos estimados

- Railway: gratis (hasta 500 horas/mes en plan Hobby)
- Replicate: ~$0.003 por imagen generada
  - 100 usuarios/día = $0.30/día = ~$9/mes
  - 500 usuarios/día = $1.50/día = ~$45/mes

## Test rápido

Una vez desplegado, prueba en tu navegador:

```
https://TU-URL.up.railway.app/
```

Debe responder: `{"status":"OK","service":"Soulmate Image API"}`