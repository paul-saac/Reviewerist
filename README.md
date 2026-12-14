# Reviewerist

A minimalist, mobile-first flashcard web application inspired by Vaia's Flashcard Mode, built with React, TypeScript, and Vite for zero-config GitHub Pages deployment.

## Features

- **Study Sets:** Create, rename, and delete study sets; static PDF-extracted sets live in `src/data/studySets.ts` so they are immediately available on any device, while custom sets, edits, and progress persist in `localStorage`.
- **Unified Flashcard Editor:** Start with a Question and Answer (standard flip flashcard) and click **+ Add** to seamlessly convert into a Multiple Choice card with green **Correct answer** / red **Wrong answer** toggle switches.
- **20-Card Learning Rounds (Flashcard Mode):**
  - Sort by **Oldest first** or **Random**.
  - **Bad (`in 4 cards`):** Marks red and re-inserts 4 cards ahead in the active queue.
  - **OK (`at the end`):** Marks amber/orange and moves to the end of the active queue.
  - **Good (1st click):** Marks dark green and moves to the end of the active queue.
  - **Good (2nd click):** Locks the card in bright green inside the left rounded group of the 20-segment progress bar.
  - **Edit inline** during a learning session without losing round progress.

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## Deploying to GitHub Pages

1. Initialize Git and push this project to a GitHub repository on the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Reviewerist flashcard app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. On GitHub, open your repository and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. GitHub will automatically run `.github/workflows/deploy.yml` on every push to `main` and publish your app at:
   `https://<your-username>.github.io/<your-repo>/`
5. Open that URL on your phone (you can also tap **Add to Home Screen** in Safari/Chrome to use it like a native app).
