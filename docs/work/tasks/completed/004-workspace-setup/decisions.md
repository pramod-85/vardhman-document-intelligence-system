# Decisions: 004-workspace-setup

## Decisions
1. **Tailwind CSS Version**: Use Tailwind CSS v4.0.0+ as the default resolved version.
2. **Vite Plugin Integration**: Integrate Tailwind CSS v4 using `@tailwindcss/vite` instead of `postcss` and `tailwind.config.js`. This aligns with Tailwind v4's CSS-first architecture and resolves execution errors.
