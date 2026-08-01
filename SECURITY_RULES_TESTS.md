# Firebase Security Rules Testing

This document describes how to test the Firebase security rules defined in `database.rules.json`.

## Critical Security Rules to Test

Per spec file 27, these are the highest-priority security rules:

### 1. Subject Answers Read Restriction
**Rule:** Non-subject players cannot read `subjectAnswers` before the reveal phase.

**Test Cases:**
- ✅ Subject can read their own answers in any phase
- ✅ Non-subject cannot read answers during `subject_answering` phase
- ✅ Non-subject CAN read answers during `revealing` phase
- ✅ Non-subject CAN read answers during `scare` phase
- ✅ Non-subject CAN read answers during `round_results` phase
- ✅ Non-subject CAN read answers during `final_leaderboard` phase

### 2. Total Score Non-Writability
**Rule:** `totalScore` cannot be set by direct client write.

**Test Cases:**
- ❌ Client write to `totalScore` should be rejected
- ✅ Only Cloud Functions can update `totalScore`

### 3. Mood Non-Writability
**Rule:** `mood` cannot be set by direct client write.

**Test Cases:**
- ❌ Client write to `mood` should be rejected
- ✅ Only Cloud Functions can update `mood`

### 4. Scare Fired Non-Writability
**Rule:** `scareFiredThisRound` cannot be set by direct client write.

**Test Cases:**
- ❌ Client write to `scareFiredThisRound` should be rejected
- ✅ Only Cloud Functions can update `scareFiredThisRound`

### 5. Phase Transition Authorization
**Rule:** Phase transitions are not directly client-writable.

**Test Cases:**
- ❌ Client write to `phase` should be rejected
- ✅ Only specific phase transition functions can update `phase`

### 6. Guess Write Restrictions
**Rule:** Guesses can only be written by the guesser during guessing phase, and not by the subject.

**Test Cases:**
- ✅ Guesser can write their own guess during `guessing` phase
- ❌ Guesser cannot write guess outside `guessing` phase
- ❌ Subject cannot write guess during their own round
- ❌ Player cannot write guess for another player

### 7. Join Restrictions
**Rule:** Players can only join during lobby phase.

**Test Cases:**
- ✅ Player can join when `meta.status === "lobby"`
- ❌ Player cannot join when `meta.status === "active"`
- ❌ Player cannot join when `meta.status === "finished"`

## How to Run Security Rules Tests

### Using Firebase Emulator Suite

1. Start the Firebase emulators:
```bash
firebase emulators:start
```

2. Use the Firebase Rules Unit Testing library to write automated tests.

Example test structure:
```javascript
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');

async function testSubjectAnswersReadRestriction() {
  const testEnv = await initializeTestEnvironment({
    projectId: 'test-project',
    database: {
      rules: fs.readFileSync('database.rules.json', 'utf8'),
    },
  });

  const alice = testEnv.authenticatedContext('alice');
  const bob = testEnv.authenticatedContext('bob');

  const aliceDb = alice.database();
  const bobDb = bob.database();

  // Setup: Alice is subject, room is in subject_answering phase
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await context.database().ref('rooms/TEST/game/currentSubjectUid').set('alice');
    await context.database().ref('rooms/TEST/game/phase').set('subject_answering');
    await context.database().ref('rooms/TEST/game/subjectAnswers').set({ q1: 0 });
  });

  // Test: Alice (subject) can read answers
  await expect(aliceDb.ref('rooms/TEST/game/subjectAnswers').get()).toAllow();

  // Test: Bob (non-subject) cannot read answers before reveal
  await expect(bobDb.ref('rooms/TEST/game/subjectAnswers').get()).toDeny();

  // Setup: Move to revealing phase
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await context.database().ref('rooms/TEST/game/phase').set('revealing');
  });

  // Test: Bob CAN read answers during reveal
  await expect(bobDb.ref('rooms/TEST/game/subjectAnswers').get()).toAllow();
}
```

### Manual Testing Checklist

For manual verification using the Firebase Console:

1. Create a test room with at least 2 players
2. Use the Firebase Console Database viewer to manually test read/write permissions
3. Verify that attempting to write to protected fields returns permission errors
4. Verify that the subjectAnswers read restriction works as expected

## Security Rules Summary

The security rules implement the following key protections:

1. **Authentication Required:** All room access requires Firebase Auth
2. **Player Isolation:** Players can only write their own data
3. **Phase-Based Access:** Access to sensitive data is controlled by game phase
4. **Trusted Computation:** Scoring and mood updates are server-side only
5. **Anti-Cheating:** Subject answers are hidden until reveal phase
6. **Race Condition Prevention:** Phase transitions are controlled, not client-driven

## Deployment

When deploying to production:

1. Deploy the security rules to your Firebase project:
```bash
firebase deploy --only database:rules
```

2. Verify the rules are active in the Firebase Console
3. Run the security rules test suite against the production project (using a test project first)
4. Monitor for any unexpected permission errors in production logs
