# Mentia AI: from demo to a real service

10 December 2026. A 12-month plan, assuming funding arrives. It is not legal advice, and the budget figures are planning assumptions, not quotes.

## Where we are

The prototype shows the whole journey: an AI chat, a crisis card, and a handover to a person where the user picks exactly which messages are shared. Nothing behind the handover is real yet. No professional is connected, nothing is sent, and the counsellor profiles are examples.

## The licensing rule

Everyone a user talks to holds a licence.

| Role | Romania | Germany (confirm with a lawyer) |
| --- | --- | --- |
| School counsellor | Psychologist with an attestation from the College of Psychologists (COPSI) | Qualified school psychologist |
| Psychology graduate | COPSI attestation for supervised practice, with a named supervisor | Only inside accredited, supervised training |
| Professional psychologist | COPSI attestation for independent practice | Approbation for psychotherapy |

Romanian [Law 213/2004](https://legislatie.just.ro/Public/DetaliiDocument/52375) provides the supervised form for new graduates (art. 10) and makes practising without an attestation a criminal offence (art. 58). A psychology degree alone is not enough. In Germany the title "Psychotherapeut" needs an Approbation ([§ 1 PsychThG](https://www.gesetze-im-internet.de/psychthg_2020/__1.html)).

## Plan

### Month 1–2: legal and clinical ground

No real user data until this is done.

1. Set up the company that will be the data controller.
2. Hire a data protection lawyer and a clinical lead (a Romanian psychologist licensed for independent practice).
3. Write the data protection impact assessment (GDPR Art. 35).
4. Get written answers to:
   - Does the platform itself need to register with COPSI as a provider of psychological services?
   - Does mood and crisis detection make this a medical device under EU Regulation 2017/745?
   - Which EU AI Act duties apply, including any limits on inferring emotions in schools and workplaces?
   - What parental consent do under-16s need in each country (GDPR Art. 8)?
5. Write the crisis protocol: who responds, how fast, in which hours, and what the app says outside them.

**Gate:** the lawyer and the clinical lead both sign off.

### Month 3–6: build what is simulated today

1. A server hosted in the EU with accounts, encryption, consent records, access logs, data download and deletion.
2. Move all API keys to the server. Today they can be built into the browser code.
3. Paid contracts and data processing agreements (GDPR Art. 28) with the AI model and voice providers. No free tiers with real conversations.
4. A real handover: waiting queue, private room, and only the ticked messages delivered.
5. Professional onboarding: check each licence in the [COPSI register](https://www.copsi.ro/registre) at sign-up and every month, require professional insurance, and run the criminal-record checks needed for work with minors.
6. Have clinicians test crisis detection in English, Romanian and German, and fix every miss.
7. An independent security test.

**Gate:** no open serious security or crisis-detection problem.

### Month 7–9: closed pilot, adults only

- One Romanian university, 50–100 students aged 18+.
- 3–5 licensed psychologists, including supervised graduates, covering fixed published hours.
- Measure: time to reach a person, share of crisis messages caught, whether users understood what they shared, whether they would use it again.

**Gate:** the clinical lead reviews every crisis case and agrees it is safe to widen.

### Month 10–12: teenagers and Germany

- One partner school, with its counsellor, parental consent and an age check.
- Start Germany only after a German legal review, with German-licensed professionals and German-language testing.

## Partners to approach

| Who | What to ask |
| --- | --- |
| [It's Complicated](https://complicated.life/partnerships) (Berlin) | Referral partnership for adults in Germany and Romanian speakers. Its platform is 18+ only. |
| [Pleso](https://pleso.me/ro) | Referral partnership in Romania, including ages 14–17 with parental request. |
| Romanian College of Psychologists | Guidance on supervised graduates and online practice. |
| A university counselling centre | Pilot site and supervision. |
| A school or county school-counselling centre | Teen pilot. |
| Child and crisis helplines | An agreed escalation route. |

The app currently links to these services as independent resources. Do not describe any of them as a partner until there is a signed agreement.

## Budget for 12 months

| Item | Estimate (EUR) |
| --- | --- |
| Two developers | 100,000 – 140,000 |
| Product, design and operations | 50,000 – 70,000 |
| Legal work and data protection officer | 25,000 – 50,000 |
| Clinical lead, part-time | 20,000 – 30,000 |
| Psychologists' time in the pilot | 20,000 – 40,000 |
| Security test and insurance | 15,000 – 30,000 |
| Hosting, AI and voice | 10,000 – 20,000 |
| Contingency, 15% | 36,000 – 57,000 |
| **Total** | **about 276,000 – 437,000** |

With less money, drop Germany, voice and teenagers from year one, and run only the adult pilot in Romania.

## First two weeks

1. Book a consultation with a data protection lawyer.
2. Recruit the clinical lead.
3. Email It's Complicated and Pleso about referral partnerships.
4. Ask one university counselling centre whether it would host a pilot.
5. Re-check every link and helpline number in the app (last checked 10 December 2026).
