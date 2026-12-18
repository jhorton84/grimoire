# The Grimoire, rebuilt: plan

Draft, 2026-12-17. Nothing is built yet. Agree on this before any code.

## Goal

Rebuild the 2018 Grimoire deck builder as a small, modern app that stays online for free at
**https://jhorton84.github.io/grimoire/**. It's the "after" in the portfolio's before and after, so
it has to do what the 2018 version did, done well, and then stop.

**Done means:** you can search for cards, build a deck, save it, come back later and find it, and the
portfolio's "In progress" card links here with a real screenshot.

## What the 2018 version did

Checked against the old code and screenshots:

- Search by card name, card text, color and type
- Add cards to a deck, see the count (4/60), remove cards
- Save the deck with a name and a cover card
- A Saved Decks page: list, open, rename, delete
- Log in (Auth0) so decks were stored per user in Postgres
- A Tips page

## Version 1

**Same as 2018**
- Search by name, rules text, colors and card type
- Results as a card grid, in numbered pages (Scryfall pages are 175 cards)
- A deck panel: add, remove, change quantity, card count toward 60
- Double-faced cards flip over to show their back, in results and in the deck
- The deck's cards as images: open one from the list, or switch the deck to a card grid

**Better than 2018**
- Deck rules shown as you build: at least 60 cards, at most 4 copies of a card (basic lands exempt)
- A mana curve, as simple bars
- Copy the deck as text (`4 Lightning Bolt`), the usual format for pasting into other tools
- Filter by set (2018's set filter was never built), and "exactly these colors"
- Print the deck as a plain list, or save it as a PDF from the print dialog
- Works on a phone
- Works with the keyboard, and every card image has its card name as alt text

**Dropped**
- Accounts and login. The deck lives in your own browser, which is the point: no server, nothing to keep running.
- Saved decks. GitHub Pages can't run a database, and a list of decks kept in one browser wasn't
  worth its space. There's one deck; Print and Copy are how you keep it, and Clear (with undo) starts over.
- Cover images for decks: they only existed for the saved decks list.
- The Tips page as a page. Its advice came back as a "Deck-building tips" dialog from the top bar,
  plus a land count under the mana curve (2026-12-18).

**Not in version 1** (good candidates later)
- Format legality checks (Scryfall includes `legalities` on every card, so this is easy later)
- **Commander mode** (first after launch): a 60-card / Commander switch on the deck. In Commander:
  a commander + 99 cards, one copy of each card except basic lands, a "Make commander" button on
  legendary creatures, searches kept to the commander's color identity (Scryfall's `id<=`), about
  36–38 suggested lands, and the commander listed first when copying or printing. One commander at
  first; Partner (two commanders + 98) later.
- Importing deck text (paste "4 Lightning Bolt" lines to rebuild a deck), sideboards, prices,
  drag and drop, syncing decks across devices

## Screen layout

One screen, no routes. GitHub Pages doesn't know about client-side routes, so a refresh on
`/grimoire/decks` would 404; one screen avoids that whole problem.

- **Wide screens:** search and results on the left, the current deck on the right, as in 2018
- **Phones:** results fill the screen, and the deck is a bottom bar ("Deck 23/60") that opens into a full panel

## How it works

### Stack

Vite, React and TypeScript, with Vitest for tests. No Redux, no router, no UI library: React state and
plain CSS are enough at this size. Exact versions get pinned when the repo is created.

### Scryfall

These were checked by calling the API directly on 2026-12-17:

- It allows calls from any website (`Access-Control-Allow-Origin: *`), so the browser can call it directly.
- Search: `GET https://api.scryfall.com/cards/search?q=…`. Each page has up to 175 cards, with
  `has_more` and `next_page` for the next one.
- **No matches is a 404** with `code: "not_found"`, not an empty list. Treat it as "no results", not an error.
- **Double-faced cards** have no top-level `image_uris`. The images are on `card_faces[0]` and
  `card_faces[1]`. This is the classic Scryfall bug; handle it in one place.
- Responses carry `Cache-Control: max-age=57600` (16 hours), so the browser caches repeat searches.
- A request with no `User-Agent` is rejected with 400. Browsers always send one; send `Accept: application/json` too.

From Scryfall's API overview page, read 2026-12-17:

- Every request needs a `User-Agent` and an `Accept` header. Browser apps keep the browser's own
  User-Agent, so the app only sets `Accept: application/json`.
- The app must be free, add value beyond showing Scryfall's data, and not use Scryfall's logo or
  suggest Scryfall endorses it.

From Scryfall's Rate Limits page, read 2026-12-17:

- **`/cards/search` is limited to 2 requests a second (500ms apart).** Loading more results uses the
  same endpoint, so it counts too. Most other endpoints allow 10 a second.
- Card images come from `*.scryfall.io`, which has no rate limit.
- Going over gets a **429**, which blocks access for 30 seconds. Ignoring 429s can get an app banned.
- They ask apps to cache what they download for at least 24 hours.

What the app does about it, all in `scryfall/`:

- **Searches only when asked:** the Search button (or Enter) runs it, so setting several filters makes one request.
- **Spaces requests at least 500ms apart,** whatever triggers them: searches, page changes or retries.
  One request at a time; a new search cancels the one before it.
- **Remembers results** for the session, so repeating a search or going back to one makes no request.
  The browser's cache (16 hours, from Scryfall's headers) covers repeat visits.
- **On a 429,** stops all searching for 30 seconds and says so ("Scryfall asked us to slow down, try
  again in 30 seconds"). It never retries automatically during that time.
- The saved deck stores everything it needs to display, so reloading it makes no requests at all.

### Filters to a Scryfall query

One pure function turns the form into Scryfall's search syntax, for example:

| Form | Query |
|---|---|
| Name "bolt" | `bolt` |
| Text "draw a card" | `o:"draw a card"` |
| Colors red and green | `c>=rg` |
| Type creature | `t:creature` |

These combine with spaces. Colors mean "has at least these" (`c>=rg`) by default, or exactly these
with the "Exactly these colors" box (`c=rg`). Tests lock both in.

### Data

```ts
type DeckCard = {
  id: string;          // Scryfall card id
  name: string;
  manaValue: number;   // Scryfall's `cmc`
  typeLine: string;
  imageUrl: string;    // front face for double-faced cards
  back?: { name: string; imageUrl: string };  // double-faced cards only
  maxCopies: number | null;  // null: any number (basic lands)
  quantity: number;
};

type Deck = {
  name: string;
  cards: DeckCard[];
  updatedAt: string;   // ISO timestamp
};
```

Only what the deck needs is saved, not the whole Scryfall card, so the saved deck stays small.

### Saving

- `localStorage`, under keys prefixed `grimoire:` (`grimoire:deck`). Every site on
  `jhorton84.github.io` shares the same storage, so the prefix keeps this app's data separate.
- Stored with a version number (`{ version: 1, deck: {...} }`) so a later change can migrate it.
- If what's stored can't be read, copy it to `grimoire:deck-backup`, start empty and say so; never crash on bad data.
- The deck is saved after every change, so a refresh doesn't lose it. It doesn't survive clearing
  site data, a private window closing, or (in Safari) 7 days without a visit: Print and Copy cover that.

### Code layout

```
src/
  scryfall/   query builder, API calls, card mapping (double-faced cards handled here)
  deck/       deck rules: add, remove, quantities, 4-copy limit, counts, mana curve, text export
  storage/    saving and loading the deck
  components/ search form, set picker, results grid, card image (with flip), deck panel, print view
```

`deck/` and `scryfall/query` are plain TypeScript with no React, which makes them easy to test and
good TypeScript practice.

### Tests

Vitest for the pure parts: the deck rules, the query builder, the card mapping (including a
double-faced card) and storage loading bad data. No browser tests in version 1.

### Deploy

A GitHub Actions workflow builds on every push to `main` and deploys to Pages, like the portfolio.
Vite needs `base: '/grimoire/'`, the same subfolder setting as the portfolio's Astro config.

### Card images

Scryfall's rules for showing card images, and what they mean here:

- **Never cover, crop or clip the copyright or artist name.** Cards always show whole, so no
  cropping them to fit a grid.
- **Never distort, stretch, blur, desaturate or color-shift them.** Cards keep their real proportions,
  and states like "4 copies already" are never shown by graying out or dimming the card. Use a badge
  or a disabled button that stays clear of the bottom of the card.
- **No watermarks or logos on them.**

A footer credits the source in plain text: card data and images from Scryfall (no logo), plus the
Wizards of the Coast Fan Content Policy notice.

### Design

Its own look, close to the portfolio's card table (dark table, parchment, gold), so the before and
after feel related. Card images are the color; everything else stays quiet. It gets its own design
pass once search works.

## Milestones

1. **Skeleton:** repo, Vite app, deploy workflow, a page live at `/grimoire/`.
2. **Search:** filters, results, more results, no-results and error states.
3. **Deck:** deck rules and tests, the deck panel, the mana curve, the draft saved as you go.
4. **Keeping the deck:** rename, copy as text, print, clear with undo. (Saved decks were built,
   then cut on 2026-12-18.)
5. **Finish:** design pass, phone layout, keyboard check. Then the portfolio card flips to link here,
   with the "after" screenshot.

Each milestone ends with something you can click.

## Decided

- **Who writes what:** Claude writes the code; Justin reviews each milestone before it's committed (2026-12-17).
- **Branch name:** `main` (2026-12-17).
- **Decks save automatically** after every change; there's no Save button. A new deck starts as "Untitled deck" and is renamed in place (2026-12-17).
- **One deck, no saved decks list:** Print, Copy and Clear (with undo) replace New deck, All decks and covers (2026-12-18).
- **Commander:** tips now, a full Commander mode right after launch (2026-12-18).
- **Search runs on a Search button,** not as you type: set every filter, then search (2026-12-18).
