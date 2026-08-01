# Deployment Checklist

This checklist tracks the deployment status of the "How Well Do You Know Me?" multiplayer party game.

## Firebase Project Setup

- [ ] Create a dedicated Firebase project for this app
- [ ] Enable Realtime Database in the Firebase console
- [ ] Select a region close to the target user base
- [ ] Enable Anonymous Authentication in the Firebase console
- [ ] Deploy security rules matching `database.rules.json`
- [ ] Set up Firebase Emulator Suite for local development

## Environment Configuration

- [ ] Copy `ENV_EXAMPLE.txt` to `.env.local`
- [ ] Fill in Firebase project details in `.env.local`:
  - `NEXT_PUBLIC_FIREBASE_API_KEY`
  - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
  - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  - `NEXT_PUBLIC_FIREBASE_APP_ID`
  - `NEXT_PUBLIC_FIREBASE_DATABASE_URL`
  - `NEXT_PUBLIC_FIREBASE_EMULATOR_MODE` (set to `false` for production)

## Firebase Deployment

- [ ] Deploy the app to Firebase Hosting or Vercel
- [ ] Deploy Firebase security rules: `firebase deploy --only database:rules`
- [ ] Deploy Cloud Functions (if implemented):
  - `firebase deploy --only functions`
  - Functions to deploy: `onGuessSubmitted`, `computeRoundResults`, `advanceRound`

## Room Data Lifecycle / Cleanup

- [ ] Implement scheduled Cloud Function for room cleanup
- [ ] Cleanup finished rooms after X hours (recommend 4-6 hours)
- [ ] Cleanup abandoned lobby/active rooms after extended inactivity (recommend 24 hours)
- [ ] Ensure cleanup doesn't delete actively used rooms

## Pre-Launch Verification

- [ ] Run unit tests: `npm test` (32 tests should pass)
- [ ] Test security rules using Firebase Emulator
- [ ] Test locally with Firebase Emulator Suite
- [ ] Manual multi-device testing:
  - [ ] iOS Safari with multiple phones
  - [ ] Android Chrome with multiple phones
  - [ ] Mixed iOS/Android testing
  - [ ] Test scare sequence sync timing
  - [ ] Test disconnect/reconnect scenarios
  - [ ] Test safe-area handling on notched devices
  - [ ] Test `prefers-reduced-motion` for accessibility

## Cross-Browser Testing

- [ ] Test on iOS Safari (latest)
- [ ] Test on Android Chrome (latest)
- [ ] Spot-check on older Android device if available
- [ ] Verify animations don't degrade on weaker GPUs

## Production Build

- [ ] Run production build: `npm run build`
- [ ] Test production build locally: `npm start`
- [ ] Verify no TypeScript errors
- [ ] Verify no ESLint errors
- [ ] Check console for warnings

## Monitoring & Observability

- [ ] Set up basic error monitoring (Firebase Crashlytics or similar)
- [ ] Ensure HTTPS is working on the deployed domain
- [ ] Test cold-start with fresh room creation
- [ ] Verify Firebase project has sufficient quota for expected usage

## Final Verification

- [ ] Full session test: 3-8 players, all as subject once
- [ ] Verify mood face animations work smoothly
- [ ] Verify scare sequence fires correctly
- [ ] Verify subject answers are hidden before reveal
- [ ] Verify scoring and awards are computed correctly
- [ ] Verify final leaderboard shows correct standings
- [ ] Verify "New Room" creates fresh room with clean state

## Post-Launch

- [ ] Monitor Firebase usage and costs
- [ ] Monitor for error spikes in Firebase console
- [ ] Collect user feedback on game flow and timing
- [ ] Plan v2 enhancements based on real usage data

## Notes

### Firebase Console Setup Steps

1. Go to https://console.firebase.google.com/
2. Create new project (or use existing)
3. Navigate to "Build" → "Realtime Database"
4. Create database in appropriate region
5. Navigate to "Authentication" → "Sign-in method"
6. Enable "Anonymous" sign-in provider
7. Navigate to "Project settings" → "General"
8. Copy Firebase config values for `.env.local`

### Security Rules Deployment

```bash
firebase deploy --only database:rules
```

### Cloud Functions Deployment (if implemented)

```bash
firebase deploy --only functions
```

### Hosting Deployment Options

**Option 1: Firebase Hosting**
```bash
firebase deploy
```

**Option 2: Vercel**
```bash
npm run build
vercel --prod
```

### Local Development with Emulator

```bash
# Start Firebase emulators
firebase emulators:start

# In separate terminal, run app with emulator mode
NEXT_PUBLIC_FIREBASE_EMULATOR_MODE=true npm run dev
```

## Current Status

- **Project Structure**: ✅ Complete
- **TypeScript Types**: ✅ Complete
- **Question Bank**: ✅ Complete (18 questions, 6 categories)
- **Game Logic**: ✅ Complete with unit tests (32 tests passing)
- **Security Rules**: ✅ Complete with critical subjectAnswers read restriction
- **UI Components**: ✅ All screens implemented
- **Multiplayer Sync**: ✅ Realtime Firebase integration
- **Race Condition Handling**: ✅ Transaction-based functions implemented
- **Design System**: ✅ Dark horror aesthetic matching spec
- **Mobile Responsive**: ✅ Constrained-width shell with safe-area support
- **Accessibility**: ✅ Keyboard navigation and reduced-motion support
- **Cloud Functions**: ✅ Implemented but not yet deployed

## Remaining Items

The following items need to be completed before production deployment:

1. **Firebase Project Setup**: Create actual Firebase project and configure
2. **Environment Variables**: Fill in real Firebase config values
3. **Cloud Functions Deployment**: Deploy the trusted computation functions
4. **Multi-Device Testing**: Manual testing on real phones
5. **Security Rules Testing**: Verify rules work as expected
6. **Production Build**: Test production build locally
7. **Final Deployment**: Deploy to chosen hosting platform
