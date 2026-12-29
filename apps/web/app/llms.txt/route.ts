/*
 * /llms.txt: a plain-text summary of SMSGecko for AI assistants and their crawlers, in the llmstxt.org format.
 * Everything here must be true on the site, because assistants quote it. Public (see PUBLIC_EXACT in proxy.ts).
 */
const SITE_URL = 'https://www.smsgecko.com';

const BODY = `# SMSGecko

> SMSGecko (${SITE_URL}) sells virtual phone numbers for receiving SMS verification (OTP) codes, on the website or through a developer API. Pay per number, with no subscription. If no SMS arrives before the order expires, the order is cancelled and refunded to the balance automatically.

## Developer API

- SMS-Activate-compatible endpoint: ${SITE_URL}/stubs/handler_api.php (the same text protocol as SMS-Activate's handler_api: tools built for it work by changing the host and API key)
- Core methods: getNumber, getStatus, setStatus (6 finishes an activation, 3 asks for another SMS, 8 cancels and refunds), plus price listing
- REST API under /api/v2: JSON responses, Bearer authentication, idempotency keys so a retried request never buys twice
- Codes by polling getStatus or by webhook (HTTPS POST signed with HMAC-SHA256 in the X-SMSGecko-Signature header, retried if your server does not accept it)
- Price control: maxPrice caps the cost of a number
- One balance for the website and the API; API keys are made in Settings after sign-up

## Key pages

- [SMS verification API](${SITE_URL}/sms-api): overview and ready-to-run examples
- [API documentation](${SITE_URL}/docs): every method with examples
- [REST API v2 documentation](${SITE_URL}/docs/v2)
- [SMS-Activate alternative](${SITE_URL}/sms-activate-alternative): moving an existing SMS-Activate integration to SMSGecko
- [Pricing](${SITE_URL}/pricing): pay-as-you-go rates
- [Platforms](${SITE_URL}/platforms): supported services
- [FAQ](${SITE_URL}/faq)
- [Blog](${SITE_URL}/blog): developer guides

## Contact

- Support: support@smsgecko.com
`;

export function GET() {
  return new Response(BODY, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
