# The Quantum Interface

The Quantum Interface is a multi-realm Next.js app with three interactive modes:

- **Digital**: pixel, rem, aspect-ratio, color, and base conversion tools
- **Earth**: footprint and what-if impact calculators
- **Cosmic**: planetary age and time-dilation explorations with a starfield scene

It also includes a persistent global history log, audio feedback, and a responsive shell with a mobile drawer.

## Tech Stack

- Next.js App Router
- React + TypeScript
- Tailwind CSS
- Framer Motion
- `three` + `@react-three/fiber`
- `cmdk`
- `react-katex`

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000` after the dev server starts.

## Scripts

- `npm run dev` - start development server
- `npm run build` - create a production build
- `npm run start` - run the production server
- `npm run lint` - run Next.js linting

## Notes

- App state persists in `localStorage`.
- The history log records actions across all realms.
- The mobile drawer includes backdrop dismissal, scroll lock, and focus trapping.