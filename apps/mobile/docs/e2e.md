# End-to-end tests (Maestro)

1. Install Maestro: https://maestro.mobile.dev
2. From the repository root, start the database and API and seed it, following the
   root README. Use a seeded resident account with a verified email.
3. Set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env`: `http://localhost:4000` for the
   iOS Simulator, `http://10.0.2.2:4000` for the Android emulator.
4. Build and install a dev build, leaving Metro running:

```bash
cd apps/mobile
npx expo run:ios      # or: npx expo run:android
```

5. Run the flows, passing the account without committing it:

```bash
maestro test -e EMAIL="$E2E_EMAIL" -e PASSWORD="$E2E_PASSWORD" .maestro/
```

`create-report.yaml` files a real report, so run it only against a local database.
The API limits each account to a set number of reports per hour and per day.
