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

## How it should look

- **Pinyon Script** is only for Alicia's name, as a signature. **Cinzel Decorative** is for big text: headings, the names on the opening photos and the stage a dress is at. Its small letters are drawn as capitals. **Belleza** is for dress names on cards and in lists. **Jost** is for everything people read or tap.
- Colours are named at the top of `style.css`. Wine is for the name and actions, and the photos bring the rest.
- Corners are square and lines are one pixel. Stitching marks what is sewn: the label on a dress page and the seam that shows progress.
- The header stays while scrolling. On the home page the large name shrinks into the middle of it, or to the left on a phone, at the pace of the scroll, and then a seam sews itself outwards below it. With reduced motion turned on, the large name scrolls away and the small one is there. On a phone, **My dresses** keeps its search and filters in view instead of the header.
- The home page opens with the first dress of each occasion, so **Change order** also changes the opening photos. Large photos suit dresses shown from head to toe.

## Managing many dresses

- **Find.** Search by name, fabric or description, and combine it with All, On the site, Drafts or Changed, an occasion and a sort order. The filters stay while the tab is open, also after editing a dress. **Changed** appears when a dress on the site has changes that are not published.
- **Select.** Publish, take off the site, change the occasion or delete drafts for several dresses at once. Shift selects a range. Everything except deleting can be undone until the next step. A new occasion shows on the site after publishing.
- **Change order.** Tap a dress, then the place it should take, or drag it with a mouse. Choose an occasion first to order only those dresses. The others keep their places.

## What the demo does not do

- Dresses, photos and customers are saved in the current browser only. Another phone or computer does not see them, and anyone using this browser can. Use sample data.
- The sign-in keeps the owner's pages out of the way. It does not protect them.

## Put it on Netlify

Run `npm run build`, then drop the `dist` folder on the site's Deploys page in Netlify. The `_redirects` file inside it makes shared links such as `/track` open. Another host needs the same rule: send every address without a file to `index.html`.

The site is then public, with the sample sign-in shown on the owner's page.

## Before real customers use it

- Add Alicia's WhatsApp number in `settings.js`. Until then WhatsApp asks who to send the message to.
- Replace the placeholder dress names, and confirm that the people in the photos and the photographers agreed.
- Replace the browser storage in `dresses.js` and `projects.js` with an online service. The pages use only the functions those files export.

## Test

`npm test` starts its own copy on port 5199. Set `CHROMIUM_PATH` to use an installed Chrome, and `TEST_PORT` for another port.
