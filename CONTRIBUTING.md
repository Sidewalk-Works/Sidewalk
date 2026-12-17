# Contributing

Open pull requests against `trunk`. Run `pnpm lint`, `pnpm typecheck` and `pnpm test` first.

## Mobile (`apps/mobile`)

Use the mobile pull request template by adding `?template=mobile.md` to the
compare URL. Before asking for review:

- [ ] `pnpm --filter @sidewalk/mobile lint typecheck test` passes
- [ ] New behaviour has a test in `src/__tests__`
- [ ] Checked on an iOS simulator or device, with a screenshot
- [ ] Checked on an Android emulator or device, with a screenshot
- [ ] Touchables have a role and label; checked with VoiceOver or TalkBack

See [mobile architecture](docs/mobile-architecture.md).
