# Note: age-appropriate language

**Status:** requirement recorded, not implemented. Prototype only.

## The requirement

Mentia's tone should match the user's age: simpler sentences and gentler vocabulary for a
younger user, more direct and more adult framing for an older one. The 4-7-8 breathing card,
the check-in faces and the safety note should stay the same at every age — only the wording
around them changes.

This is the same idea as the UK's Age Appropriate Design Code and the children's provisions in
GDPR Art. 8 and COPPA: match the treatment to the audience, and collect as little as you can.

## Where the age would come from

**The plan was to read it from the Google account.** That does not work as described, and the
note needs to say why before anyone builds on it.

- **Google Sign-In (OpenID Connect) returns no age and no date of birth.** The ID token carries
  `sub`, `name`, `given_name`, `family_name`, `picture`, `email`, `email_verified`, `locale`
  and `hd`. That is the whole profile set, and the UserInfo endpoint returns the same. There is
  no age claim to read.
- **There is a birthday field, but not on this path.** The People API exposes `birthdays` for
  the signed-in user under the restricted scope
  `https://www.googleapis.com/auth/user.birthdays.readonly`. That scope is for the user's own
  record, is only present if they filled it in and granted it, and triggers Google's
  verification and security-assessment process. It is not part of sign-in, and it is not a
  value you can assume exists.
- **A birthday is not public information.** It is not a public profile field, and even where a
  user has made it visible to their contacts, that is not consent for an app to read it. Using
  data beyond the granted scope breaks Google's API terms; describing a birthday as "public
  info because the profile is public" would be inaccurate in a privacy notice, which is the one
  place the wording has to hold up.

So: don't claim age comes from Google. Either ask for it, or infer nothing.

### What actually works

1. **Ask once, store a band.** At first run, offer five options — "Under 13", "13–15", "16–17",
   "18+", "Prefer not to say". Store the band, never the date of birth. A band is the minimum
   data that supports the feature, and it survives being wrong.
2. **Default to the safest tone when unknown.** "Prefer not to say" is not a failure case.
3. **`hd` as a soft signal only.** A Google Workspace for Education account carries a hosted
   domain claim, which hints at a school context. Useful for choosing *defaults* in a demo;
   never as proof of age.
4. **App stores only.** Google Play and the Apple App Store now offer age-range signals to apps
   distributed through them. Useful for a real release, irrelevant to this web prototype —
   check current docs before relying on it.

## Band → tone

| Band | Tone |
|---|---|
| Under 13 | Short sentences, concrete words, no idioms or sarcasm. One idea per paragraph. Never name a diagnosis. Safety note offers "a trusted adult" first. |
| 13–15 | Plain and friendly, still no clinical language. Peer-ish but not slangy. |
| 16–17 | Near-adult register, slightly more autonomy and directness. |
| 18+ | Current copy as written in `src/data/responses.ts`. |
| Unknown | Same as Under 13, minus the trusted-adult line replacing crisis contacts. |

The tone should live in one place — a modifier applied to the existing reply bank and to the
`SYSTEM_PROMPTS` in `src/lib/qwen.ts` — so it can't drift between canned and live replies.

## Rules for the implementation

- Keep the emotion chip, the breathing/check-in widget and the safety note independent of the
  band. The band only changes wording, never whether a guardrail appears.
- If a live model is on, pass the band as an instruction, and keep the deterministic safety
  note. Do not let a model decide how much care a minor gets.
- Setting an age band is not verification. Don't present it as one, in copy or in a demo.

## Open questions

- Does the band persist per device (like the rest of `localStorage`) or per account? There are
  no accounts yet, so per device is the only option today.
- Should changing the band rewrite existing messages? No — apply it going forward only.
