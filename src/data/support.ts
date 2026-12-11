// Who a person can be handed to, and where they can find help outside the app.
//
// Rule: everyone offered as a human to talk to holds a licence to practise.
// In Romania that is the attestation from the College of Psychologists (Law
// 213/2004; art. 10 includes a supervised form for new graduates, art. 58 makes
// practising without one an offence). In Germany the title "Psychotherapeut"
// needs an Approbation (§ 1 PsychThG). No volunteers.
//
// External services and phone numbers were checked on SUPPORT_CHECKED. Mentia AI
// has no partnership with any of them. Check them again before any real use.

export const SUPPORT_CHECKED = '2026-12-10';

export type RoleId = 'school' | 'graduate' | 'freelance';

export interface Role {
  id: RoleId;
  role: string;
  /** How the person is referred to mid-sentence. */
  short: string;
  detail: string;
  licence: string;
  languages: string;
  wait: string;
  /** Whether this professional takes video calls as well as chat. */
  video: boolean;
}

export const ROLES: Role[] = [
  {
    id: 'school',
    role: 'School counsellor',
    short: 'the school counsellor',
    detail: 'A psychologist who works with pupils aged 13–18.',
    licence: 'Licensed psychologist',
    languages: 'English, Romanian, German',
    wait: 'Usually about 5 minutes',
    video: true,
  },
  {
    id: 'graduate',
    role: 'Psychology graduate',
    short: 'the psychology graduate',
    detail: 'Has a psychology degree and works under a senior psychologist.',
    licence: 'Licensed for supervised practice',
    languages: 'English, Romanian',
    wait: 'Usually about 15 minutes',
    video: false,
  },
  {
    id: 'freelance',
    role: 'Professional psychologist',
    short: 'the psychologist',
    detail: 'An independent psychologist with their own practice.',
    licence: 'Licensed to practise independently',
    languages: 'English, German',
    wait: 'Replies within 1 hour',
    video: true,
  },
];

export type Country = 'RO' | 'DE';

/** One line under the roles. A country's licensing rule is shown only to people there. */
export const LICENCE_NOTES: Record<Country, string> = {
  RO: 'Licensed by the Romanian College of Psychologists. Graduates work under a supervisor.',
  DE: 'Licensed under German law. Graduates work only inside supervised training.',
};

export interface ExternalService {
  name: string;
  url: string;
  what: string;
  /** Who the service accepts. Shown up front so a teenager is not sent to a closed door. */
  ages: string;
}

export interface Helpline {
  name: string;
  number: string;
  hours: string;
}

export interface CountrySupport {
  label: string;
  services: ExternalService[];
  register: { name: string; url: string };
  helplines: Helpline[];
}

export const SUPPORT: Record<Country, CountrySupport> = {
  RO: {
    label: 'Romania',
    services: [
      {
        name: 'Pleso',
        url: 'https://pleso.me/ro',
        what: 'Online psychotherapy in Romanian with licensed therapists.',
        ages: '18+ · ages 14–17 with a parent’s written request',
      },
      {
        name: 'It’s Complicated',
        url: 'https://complicated.life/find-a-therapist/speaking/romanian',
        what: 'Directory of Romanian-speaking therapists, online or in person.',
        ages: '18+ only',
      },
    ],
    register: { name: 'Check a licence: College of Psychologists register', url: 'https://www.copsi.ro/registre' },
    // Round-the-clock lines first: the crisis card lists them in this order.
    helplines: [
      { name: 'depreHUB emotional support', number: '0374 456 420', hours: 'Day and night' },
      { name: 'Children’s helpline', number: '116 111', hours: 'Mon–Fri, 10:00–20:00' },
    ],
  },
  DE: {
    label: 'Germany',
    services: [
      {
        name: 'It’s Complicated',
        url: 'https://complicated.life/find-a-therapist/germany',
        what: 'Berlin-based directory of checked therapists, online or in person.',
        ages: '18+ only',
      },
    ],
    register: {
      name: 'Official search: Berlin Chamber of Psychotherapists',
      url: 'https://www.psychotherapeutenkammer-berlin.de/en/advice-seekers/find-a-psychotherapist',
    },
    helplines: [
      { name: 'TelefonSeelsorge', number: '0800 111 0 111', hours: 'Day and night' },
      { name: 'Nummer gegen Kummer, for young people', number: '116 111', hours: 'Mon–Sat, 14:00–20:00' },
    ],
  },
};

/** For people outside the countries above. */
export const ELSEWHERE: ExternalService[] = [
  {
    name: 'Find A Helpline',
    url: 'https://findahelpline.com/',
    what: 'Free crisis lines, listed by country.',
    ages: 'Age limits differ by line',
  },
  {
    name: 'It’s Complicated',
    url: 'https://complicated.life/find-a-therapist/online-therapy',
    what: 'Directory of therapists who work online.',
    ages: '18+ only',
  },
];
