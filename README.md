# Culinary AI

Live link: https://bright-caramel-fa6a9a.netlify.app/

A React + Vite recipe generator deployed on Netlify. Recipe text generation and image-based dish recognition are handled by a Netlify Function so the Gemini API key is never shipped to the browser.

## Required environment variable

In Netlify, open Site configuration → Environment variables and add:

 `GEMINI_API_KEY`: a newly generated Gemini API key.

Do not put the real key in `src/`, `index.html`, or any committed `.env` file. The key previously embedded in the app should be revoked in Google AI Studio.

## Deploy to Netlify

The included `netlify.toml` configures:

- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`

Push the updated project to the Git repository connected to Netlify. Add `GEMINI_API_KEY` in Netlify before triggering the deploy.

## Local development

Install dependencies with `npm install`. For the Netlify Function to run locally, use the Netlify CLI:

```bash
npx netlify dev
```

Set `GEMINI_API_KEY` in your local environment before running the command. For example, create a local `.env` file (it is ignored by Git) and add `GEMINI_API_KEY=your-new-key`.

The frontend calls `/.netlify/functions/recipes` for both text and image requests. Running only `npm run dev` starts Vite without the Netlify Function, so API generation will not work through that server by itself.
