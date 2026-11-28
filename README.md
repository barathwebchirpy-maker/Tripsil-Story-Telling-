# Tripsil — Beyond the Trip

Tripsil is a cinematic, interactive product-storytelling website that presents collaborative trip
planning, expense splitting, photo sharing, chat, and everyday shared expenses through a continuous 3D
road journey.

Plan trips with friends in different locations, in one shared space. Split expenses fairly, track
payments, and keep costs clear for everyone. Chat, share updates, and coordinate plans together with
ease. Manage budgets, trip details, and group chats in one app. Connect, plan together, and make every
trip smoother and stress-free for all.

![Tripsil desktop experience](docs/Tripsil_Refinement_Pack/Tripsil%20content/captures/mobile-vertical-balance/production-final-gradient/desktop-navigation-hero.jpg)

## Highlights

- Interactive Three.js road journey with an animated vehicle and roadside product boards.
- Seven feature presentations with responsive product UI motion graphics.
- Direct **Plan**, **Split**, and **Connect** cinematic navigation.
- Mobile-first portrait compositions with touch gestures and adaptive vertical balance.
- Responsive layouts for phones, tablets, landscape devices, laptops, and large desktops.
- Accessible reduced-motion handling and a conventional standard-homepage fallback.
- Cinematic ending with download actions and replay without a browser reload.

## Technology

- [Next.js](https://nextjs.org/) 16
- React 19 and TypeScript
- Three.js with React Three Fiber and Drei
- GSAP
- Tailwind CSS 4

## Getting started

Requirements:

- Node.js 20 or newer
- npm

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Create and run a production build:

```bash
npm run build
npm run start
```

## Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Run the production server |
| `npm run typecheck` | Run TypeScript checks without emitting files |

## Journey controls

- Select **Explore the Trip** to enter the cinematic journey.
- Scroll or swipe vertically to move one feature board at a time.
- Use **Plan**, **Split**, or **Connect** for direct cinematic navigation.
- Select the Tripsil logo to return to the original hero.
- Use **Replay the Journey** at the ending to restart without reloading.

## Project structure

```text
src/app/                 Next.js app and global styles
src/components/          UI, board, homepage, and journey components
src/journey/             Journey controller, configuration, and responsive geometry
src/three/               Three.js scene, camera, vehicle, boards, and rendering controls
public/assets/           Production 3D, environment, image, and UI assets
tools/                   Visual, responsive, touch, and performance audit utilities
docs/                    Refinement reports and validation captures
```

## Validation

The repository includes production QA tools for:

- All-seven-board mobile and desktop capture audits.
- Responsive overflow and clipping checks.
- Forward and reverse mobile touch navigation.
- Reduced-motion navigation.
- Mobile performance and compositor-blur comparisons.

The latest implementation reports are available in:

- [Mobile cinematic refinement report](docs/Tripsil_Refinement_Pack/Tripsil%20content/MOBILE-CINEMATIC-REFINEMENT-REPORT.md)
- [Mobile vertical balance report](docs/Tripsil_Refinement_Pack/Tripsil%20content/MOBILE-VERTICAL-BALANCE-REPORT.md)
- [Stage 8 responsive report](docs/Tripsil_Refinement_Pack/Tripsil%20content/STAGE-8-REPORT.md)

## Assets and licensing

The project source code is released under the [MIT License](LICENSE).

Third-party models, textures, environment maps, fonts, trademarks, and other media remain subject to
their respective licenses and attribution requirements. See
[public/assets/LICENSES.md](public/assets/LICENSES.md) and
[public/assets/README.md](public/assets/README.md) before redistributing project assets.
