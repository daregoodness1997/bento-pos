# BentoPOS Mobile

Expo React Native app for BentoPOS with offline-first local storage and remote sync hooks.

## Run

```bash
cd mobile
npm install
npm run start
```

## Notes

- Data is stored locally with AsyncStorage (`offline-first`).
- `src/services/sync.ts` contains the remote sync placeholder; configure a remote endpoint and push/pull logic there.
- Current screens: Auth/bootstrap, Register, Inventory, Settings/sync status.
