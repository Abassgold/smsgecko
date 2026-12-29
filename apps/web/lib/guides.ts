/**
 * Hand-written notes shown on /services/<slug> and /country/<slug>, so those pages say something a price table cannot.
 * Facts only: how a number is written, what a service uses the number for, what to watch. No delivery or approval
 * promises (we cannot know them), and no advice to get around a service's rules. Live prices and stock come from the
 * catalog. Guides are looked up by page slug, so one only appears where the live catalog has a matching page; the
 * slugs come from the provider's names (see slugify in the API), so a few common spellings point at the same guide.
 */
export interface Guide {
  /** One paragraph: when this service or country is the right pick. */
  intro: string;
  /** Short, practical points. */
  tips: string[];
  /** Related pages, [label, href]. Only fixed pages that always exist. */
  links?: Array<[label: string, href: string]>;
}

const API_LINK: [string, string] = ['Buy numbers from code: SMS API', '/sms-api'];
const PICK_COUNTRY: [string, string] = ['Pick a country', '/country'];
const PICK_SERVICE: [string, string] = ['All services', '/services'];

/** Where each country's own number format starts and when to prefer it. */
const local = (place: string) =>
  `Choose ${place} when the account you are creating belongs in ${place}: some services compare the number's country with where the account is used. If one rejects the number, cancel the order and try another country, and the money returns to your balance.`;

const SERVICE: Record<string, Guide> = {
  whatsapp: {
    intro: 'WhatsApp links an account to one phone number and sends a code by SMS to confirm that you control it. A rented number receives that code, and you type it into the app.',
    tips: [
      'Start the order only when WhatsApp is on the screen asking for the number, so the code arrives while the order is still open.',
      'A number can be linked to one WhatsApp account at a time.',
      'WhatsApp may ask you to confirm the number again later, for example when you move to a new phone. A temporary number you no longer control cannot receive that code, so keep that in mind before using it for an account you rely on.',
    ],
    links: [PICK_COUNTRY, API_LINK],
  },
  telegram: {
    intro: 'Telegram uses your phone number as the login. For a new account it sends a code to confirm the number, normally by SMS.',
    tips: [
      'If the number is already used on another device, Telegram sends the code to that Telegram session first, not by SMS.',
      'Enter the number with its country code exactly as shown on the order.',
    ],
    links: [PICK_COUNTRY, API_LINK],
  },
  google: {
    intro: 'Google sometimes asks for a phone number when you create an account or sign in from a new place, and sends a code by SMS to confirm it.',
    tips: [
      'Google decides when a number is required. If it does not ask, you do not need to rent one.',
      'Google can limit how many accounts a single number verifies, so a number that other people have used may be refused.',
    ],
    links: [PICK_COUNTRY, API_LINK],
  },
  facebook: {
    intro: 'Facebook can use a phone number to confirm a new account or to secure an existing one, and sends the code by SMS.',
    tips: ['Use a number from the country you will sign in from, so the sign-in looks consistent to the service.', 'Start the order once Facebook is waiting for the code.'],
    links: [PICK_COUNTRY, PICK_SERVICE],
  },
  instagram: {
    intro: 'Instagram can use a phone number instead of an email address to sign up, and sends a confirmation code by SMS.',
    tips: ['Enter the code promptly: confirmation codes are short-lived.', 'If the first number is refused, cancel the order and try a number from another country.'],
    links: [PICK_COUNTRY, PICK_SERVICE],
  },
  tiktok: {
    intro: 'TikTok lets you sign up with a phone number, and sends a code by SMS to confirm it.',
    tips: ['Request the code only after you have entered the number in the app.', 'A cancelled or unused order is refunded to your balance.'],
    links: [PICK_COUNTRY, PICK_SERVICE],
  },
  discord: {
    intro: 'Discord asks for a phone number to verify some accounts and some servers, and sends a code by SMS.',
    tips: ['Some servers require a verified phone number before you can talk in them.', 'Use a number you can keep reachable if you may need to verify again.'],
    links: [PICK_COUNTRY, PICK_SERVICE],
  },
  twitter: {
    intro: 'X (formerly Twitter) can ask for a phone number when it confirms an account, and sends a code by SMS.',
    tips: ['The service decides when to ask. If it does not, there is nothing to rent.', 'Enter the code in the same session that asked for it.'],
    links: [PICK_COUNTRY, PICK_SERVICE],
  },
  openai: {
    intro: 'OpenAI asks new accounts to confirm a phone number by SMS before they can use ChatGPT or the API.',
    tips: ['Use the number only for the verification step.', 'If the number is refused, cancel and try another country; unused orders are refunded.'],
    links: [PICK_COUNTRY, API_LINK],
  },
};
// Spellings a provider may use for the same service.
SERVICE.x = SERVICE.twitter!;
SERVICE['twitter-x'] = SERVICE.twitter!;
SERVICE.chatgpt = SERVICE.openai!;
SERVICE['openai-chatgpt'] = SERVICE.openai!;
SERVICE.fb = SERVICE.facebook!;
SERVICE.ig = SERVICE.instagram!;

const COUNTRY: Record<string, Guide> = {
  'united-states': {
    intro: 'The United States is the most widely accepted country for global services, so it is the usual first pick when you do not need a particular local number.',
    tips: ['US numbers are +1 followed by ten digits.', 'Canada also uses +1. If US stock for a service is sold out, a Canadian number can be a close second.'],
    links: [PICK_SERVICE, API_LINK],
  },
  'united-kingdom': { intro: local('the United Kingdom'), tips: ['UK mobile numbers start +44, without the leading 0.'] },
  canada: { intro: 'Canada shares the +1 code with the United States, which makes it a sensible second choice when US stock for a service is gone.', tips: ['Canadian numbers are +1 followed by ten digits.'], links: [PICK_SERVICE] },
  india: { intro: local('India'), tips: ['Indian mobile numbers start +91 followed by ten digits.'] },
  indonesia: { intro: local('Indonesia'), tips: ['Indonesian numbers start +62, without the leading 0, and mobile numbers usually begin with 8 after the code.'], links: [PICK_SERVICE, API_LINK] },
  brazil: { intro: local('Brazil'), tips: ['Brazilian numbers start +55, followed by a two-digit area code and the number.'] },
  nigeria: { intro: local('Nigeria'), tips: ['Nigerian mobile numbers start +234, without the leading 0.'] },
  philippines: { intro: local('the Philippines'), tips: ['Philippine mobile numbers start +63, without the leading 0.'] },
  vietnam: { intro: local('Vietnam'), tips: ['Vietnamese numbers start +84, without the leading 0.'] },
  malaysia: { intro: local('Malaysia'), tips: ['Malaysian numbers start +60, without the leading 0.'] },
  germany: { intro: local('Germany'), tips: ['German numbers start +49, without the leading 0.'] },
  france: { intro: local('France'), tips: ['French numbers start +33, without the leading 0.'] },
  mexico: { intro: local('Mexico'), tips: ['Mexican numbers start +52.'] },
  poland: { intro: local('Poland'), tips: ['Polish mobile numbers start +48 followed by nine digits.'] },
  pakistan: { intro: local('Pakistan'), tips: ['Pakistani mobile numbers start +92, without the leading 0.'] },
  turkey: { intro: local('Turkey'), tips: ['Turkish mobile numbers start +90, without the leading 0.'] },
  thailand: { intro: local('Thailand'), tips: ['Thai mobile numbers start +66, without the leading 0.'] },
  ukraine: { intro: local('Ukraine'), tips: ['Ukrainian numbers start +380.'] },
  kenya: { intro: local('Kenya'), tips: ['Kenyan numbers start +254, without the leading 0.'] },
  ghana: { intro: local('Ghana'), tips: ['Ghanaian numbers start +233, without the leading 0.'] },
  'south-africa': { intro: local('South Africa'), tips: ['South African numbers start +27, without the leading 0.'] },
  egypt: { intro: local('Egypt'), tips: ['Egyptian numbers start +20, without the leading 0.'] },
};
// Spellings a provider may use for the same country.
COUNTRY.usa = COUNTRY['united-states']!;
COUNTRY.us = COUNTRY['united-states']!;
COUNTRY['united-states-of-america'] = COUNTRY['united-states']!;
COUNTRY.uk = COUNTRY['united-kingdom']!;
COUNTRY.england = COUNTRY['united-kingdom']!;
COUNTRY['great-britain'] = COUNTRY['united-kingdom']!;
COUNTRY.turkiye = COUNTRY.turkey!;
COUNTRY['philippines-the'] = COUNTRY.philippines!;

export const serviceGuide = (slug: string): Guide | undefined => SERVICE[slug];
export const countryGuide = (slug: string): Guide | undefined => COUNTRY[slug];
