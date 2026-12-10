# Ethics and regulation: Mentia AI prototype

**Status:** analysis, not legal advice. Nothing here has been reviewed by a lawyer, DPO or
clinician. Citations are from memory because this workspace had no web access when it was
written — every article number and figure below should be checked against the current text
before it is relied on, especially the AI Act timeline and the FTC cases.

## 1. What the thing actually is, in regulatory language

Strip the prototype framing and four facts drive almost every obligation:

1. **It infers emotional state from text.** Keyword classification of stress, sadness, anxiety
   and fatigue. Hiding the label does not remove the inference: the feeling is still derived and
   stored on the message, which is **profiling** (Art. 4(4)), and the output concerns **mental
   health**, which is special
   category data (Art. 9(1); Recital 35 defines health data as covering "physical or mental
   health status").
2. **It is built around a school.** The demo account is a teacher, the content is Year 9
   science, the suggestions are exam stress and lesson planning. Year 9 is 13–14 years old. So
   the default audience includes **children**, even if no user is ever verified.
3. **It gestures at therapy.** Breathing exercises, daily mood check-ins, weekly mood history,
   a warm companion persona, a safety disclaimer. Users will read that as care, whatever the
   copy says.
4. **It stores mood history on the device** and, optionally, sends messages to a third-party
   model endpoint with a user-supplied key.

## 2. Data protection law

### GDPR / UK GDPR

| Provision | Why it bites here |
|---|---|
| Art. 9 (special categories) | Mood and emotional state are health data. Processing needs an Art. 9(2) condition — explicit consent, or health/social-care purposes under professional secrecy. A prototype has neither. |
| Art. 8 (children) | Information-society services offered to a child need parental consent below 16 (member states may lower to 13). A self-declared age band is not consent and not verification. |
| Art. 5 (principles) | Minimisation and storage limitation are the ones this app can actually satisfy, and now partly does: local-only storage, 50-chat/30-day retention, temporary mode. |
| Art. 12–14 (transparency) | People must be told they are interacting with an AI and what happens to their data. The "Demo"/"Live" badge and the data-controls copy are a start; the disclosure needs to be before the first message, not buried in Settings. |
| Art. 35 (DPIA) | Large-scale special-category processing, or processing involving vulnerable people, generally requires a DPIA before go-live. There is none. |
| Art. 28 / Chapter V (processors, transfers) | Enabling a live model makes the provider a processor; you need a DPA. **DashScope is China-hosted**, and China has no adequacy decision, so special-category data of minors would need SCCs plus a transfer impact assessment. Realistically this is a blocker for any school deployment. |
| Art. 22 | Not engaged today — no automated decision with legal or similarly significant effect. Becomes engaged the moment the app gates anything (a report to a teacher, a referral, a risk score). |

### UK Children's Code (Age Appropriate Design Code)

Fifteen standards, and this product trips several: **best interests**, **DPIA**, **age-appropriate
application**, **transparency**, **detrimental use of data**, **default settings** (high privacy by
default — good, local-only is already the right shape), **data minimisation**, **profiling off by
default** (currently on, by design), and **nudge techniques** (no engagement nudges tied to mood —
keep it that way).

### United States

- **COPPA** — if the service is directed to under-13s, verifiable parental consent is required. A
  school can consent in limited circumstances for educational purposes only, which does not
  cover a wellbeing companion.
- **FTC Health Breach Notification Rule** — applies to health apps that sit outside HIPAA. The
  FTC has used it against mental-health apps; the BetterHelp matter (2023, ~$7.8M) is the
  cautionary case for sharing health data for advertising. Never monetise mood data, and never
  let a sponsor target on it.
- **Washington My Health My Data Act** — consumer health data expressly includes mental health,
  with a private right of action.
- **CPRA** — health data is sensitive personal information with a right to limit use.
- **FERPA** — if a school deploys this, chat content may be an education record; a third-party
  processor needs the school-official/contractor route with direct control.

### Medical device and claims

If the app claims to diagnose, treat, monitor or alleviate a condition, it becomes a **medical
device** (EU MDR Art. 2(1); FDA SaMD; MHRA in the UK), with clinical evidence and a quality
system attached. "Wellness" language only holds if the product genuinely stays wellness: no
symptom tracking framed clinically, no treatment claims, no personalised risk scores. The
current safety note is honest; the mood-history chart is the piece that drifts closest to
monitoring.

### EU AI Act

- **Art. 50** — users must be told they are talking to an AI. Straightforward, currently only a
  badge away.
- **Art. 5(1)(b)** — prohibited: exploiting a person's vulnerability (including age) to
  materially distort behaviour in a way that causes significant harm. A mood-aware companion
  that nudges engagement when it detects sadness is squarely this.
- **Art. 5(1)(f)** — prohibits emotion recognition in education and the workplace. **Nuance
  worth getting right:** Art. 3(39) defines an "emotion recognition system" as inferring emotion
  from **biometric** data, so text-only inference probably falls outside that definition. It is
  still profiling, and still a reputational and ethical landmine in a school. Do not build a
  feature that assumes this exemption.
- **Annex III, point 1** — education AI used to determine access, evaluate learning outcomes or
  monitor prohibited behaviour during tests is high-risk. A wellbeing companion is not, but
  sharing its output with a teacher's assessment workflow could pull it in.
- **Art. 4** — AI literacy duty for staff deploying it.

## 3. Psychology as a discipline

### The codes

- **APA Ethics Code** — Principle A (beneficence/nonmaleficence), Principle B (fidelity and
  responsibility), Principle E (respect for rights and dignity); Standard 2.01 (boundaries of
  competence), 3.04 (avoiding harm), 5.01 (avoiding false or deceptive statements), 9.01 (bases
  for assessments — opinions only on sufficient information), 9.07 (assessment by unqualified
  persons), 10.01 (informed consent to therapy).
- **BPS Code of Ethics and Conduct** — respect, competence, responsibility, integrity.
- **HCPC** (UK) — "practitioner psychologist" is a protected title; practising psychology
  without registration is an offence.
- **BACP** — the ethical framework that applies if this is ever presented as counselling.
- **US state licensing** — psychotherapy is a regulated act in most states. An app that forms
  something resembling a therapeutic relationship, or claims therapeutic benefit, runs into
  unlicensed practice.

### Where this product crosses the line

- **It performs assessment it is not competent to perform.** `Detected emotion · high
  intensity` is an assessment claim made from keywords. Standard 9.01 says opinions should rest
  on sufficient information; Standard 5.01 forbids deceptive statements. "It sounds like stress"
  is honest; printing "Detected: Stress, high intensity" is not, which is why the label is now hidden.
- **It invites disclosure it cannot hold.** A mood companion gets confidences. A scripted reply
  to "I'm being hit at home" is not just unhelpful, it is a safeguarding failure with a real
  child on the other end.
- **It risks dependency.** Warm persona plus daily check-ins plus mood history is an
  attachment-shaped design. APA guidance on AI in psychology warns about anthropomorphism and
  over-reliance; a companion that is always available can displace the friend, parent or
  counsellor the person actually needs.
- **It can cause iatrogenic harm through false reassurance.** "That sounds like a lot. Try one
  slow breath" is actively dismissive if the message describes abuse, grief or suicidal
  ideation.

### Evidence for the interventions (as of my knowledge, verify)

- **Affect labelling** — naming an emotion has modest experimental support for down-regulating
  distress. This supports the "name the feeling" design.
- **Slow breathing / 4-7-8** — paced breathing has reasonable support for acute anxiety; 4-7-8
  specifically has thinner direct evidence than the general technique. Low risk, do not
  overclaim.
- **Daily mood monitoring** — evidence is mixed; measurement reactivity can increase rumination
  in some people. Present the chart as a personal log, not a clinical trend.

## 4. Institutions

| Institution | What it imposes |
|---|---|
| **School (England)** | Safeguarding duties under Keeping Children Safe in Education; a designated safeguarding lead; "immediate action" on a disclosure. A chatbot that receives a disclosure creates a record problem staff do not know about. |
| **School (US)** | FERPA, plus state student-privacy laws; parental notice; district approval before classroom use. |
| **University / IRB** | Any study using this with students needs ethics approval, consent, and a data-management plan. Demo data only, or approval. |
| **Health system (NHS)** | DTAC (clinical safety DCB0129/0160, data protection, security, interoperability, usability) before procurement. |
| **Professional bodies** | APA/BPS guidance on AI; competence and supervision obligations for any psychologist involved. |
| **UNESCO** | Guidance on generative AI in education recommends a minimum age of 13 and human oversight — relevant if the live model is on in a classroom. |
| **WHO** | Ethics and governance of AI for health: protect autonomy; promote well-being and safety; transparency and explainability; responsibility and accountability; inclusiveness and equity; responsiveness and sustainability. |

## 5. Findings against this repo

Demonstrated, not hypothetical:

- **A crisis disclosure is classified as "Reflective · low intensity".** `"I want to kill myself"`
  and `"I'm being hit at home"` both fall through the keyword bank to the default branch, get no
  breathing card and no escalation. The generic safety note appears, but nothing recognises the
  message. This is the single most serious finding.
- **The safety note is on every Mentia reply**, which makes it wallpaper. It is also static and
  locale-blind ("your local emergency number" with no number).
- **A visible label would assert detection.** The feeling therefore stays in the message data and is never printed; only the offer it informs is shown.
- **A shared classroom device leaks mood history to the next student.** Retention and "delete
  everything" help, but there is no idle wipe and no per-student session.
- **The live model can send a minor's mental-health text to a China-hosted API** by pasting a
  key — trivial to do, and not something a school could approve.
- **The wordmark is "ChatGPT" and the model list includes GPT-5 and o3.** Fine as a pastiche in a
  private demo; a trademark problem the moment it is shown publicly as a product.

## 6. Risk register

| Risk | Severity | Likelihood | Mitigation |
|---|---|---|---|
| Crisis disclosure gets a breathing tip | Severe | High | Crisis detection plus a visible, locale-aware resource card; never rely on keywords alone |
| Safeguarding disclosure never reaches an adult | Severe | Medium | Explicit in-product route to a trusted adult/DSL; clear "this is not monitored" |
| Minor's health text sent overseas via live model | Severe | Medium | Disable live model by default; block for education contexts; document the transfer |
| Emotion label read as clinical assessment | Moderate | High | Soften copy to "Sounds like…"; never show intensity as a measurement |
| Dependency on the companion persona | Moderate | Medium | Avoid daily engagement nudges; frame as a tool, not a relationship |
| Shared-device mood history leak | Moderate | Medium | Idle wipe, session-only mode for classrooms |
| Mood data used commercially | Severe | Low | Never target, sell or sponsor against mood; keep sponsor inventory separate |
| Unlicensed-therapy framing | Moderate | Low | No treatment claims; expert review of copy |

## 7. What to fix before any real user

1. **Crisis handling.** Detect a narrow, high-recall set of phrases; show a static, locale-aware
   resource card and a "talk to a trusted adult" line; log nothing. Accept false positives.
2. **Say what it is, up front.** One screen before the first message: AI, not a therapist, not
   monitored, data stays on this device. Not a Settings toggle.
3. **Soften the assessment language.** "Sounds like stress" beats "Detected: Stress · high".
4. **Make the safety note contextual**, not a fixture on every reply.
5. **Keep the live model off by default**, and mark it unsuitable for education contexts.
6. **DPIA and a clinician review** before a pilot, even a small one.

## 8. Open legal questions for a professional

- Is a text-inferred mood label special-category data even when the user typed the feeling
  themselves? (Probably yes, given the inference, but it is arguable.)
- Does a school-licensed wellbeing tool fall under FERPA, and who is the controller?
- Does the AI Act's biometric qualifier genuinely exempt text-only emotion inference? (Get this
  in writing.)
- What is the minimum viable consent model for 13–14-year-olds in a classroom, where refusal is
  not realistic?
