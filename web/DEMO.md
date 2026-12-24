# Alicia.e demo

Run `npm install` once, then `npm run dev`, and open the address it prints.

| Page | Address |
| --- | --- |
| Dresses, by occasion | `/` |
| Track a dress | `/track`, with the code `AE-2846` |
| Alicia's dresses and customers | `/owner` |

Sign in as the owner with these demo credentials.

| Field | Value |
| --- | --- |
| Email | `owner@example.com` |
| Password | `satin` |

## What the demo does not do

- Dresses, photos and customers are saved in the current browser only. Another phone or computer does not see them, and anyone using this browser can. Use sample data.
- The sign-in keeps the owner's pages out of the way. It does not protect them.
- A web host must send every address to `index.html`, or shared links will not open.

## Before real customers use it

- Add Alicia's WhatsApp number in `settings.js`. Until then WhatsApp asks who to send the message to.
- Replace the placeholder dress names, and confirm that the people in the photos and the photographers agreed.
- Replace the browser storage in `dresses.js` and `projects.js` with an online service. The pages use only the functions those files export.

## Test

`npm test` starts its own copy on port 5199. Set `CHROMIUM_PATH` to use an installed Chrome, and `TEST_PORT` for another port.
