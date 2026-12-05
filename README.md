# Campus Swap

A mobile-first barter app for college students: trade goods for goods, goods for
services, or services for services. No prices, no payments, no checkout — the
whole app is built around agreeing on a swap and meeting up.

Built from the Wireframe 3 screens: Listings, Requests, Post, Inbox, Profile.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
```

Other scripts:

| command | what it does |
| --- | --- |
| `npm run build` | production build into `dist/` |
| `npm run typecheck` | TypeScript, no emit |
| `npm run verify` | drives the two required flows through the real state logic |
| `npm run smoke` | renders all 26 routes and fails on any React error |
| `npm test` | all three |

## How it works

State lives in one object (students, posts, conversations, per-student saved
posts and wishlists) and is written to `localStorage` on every change, so
everything survives a refresh. There is no server.

- `src/types.ts` — the data model. A single `Post` type covers good/service
  listings and good/service requests, which is why the same card, detail page
  and composer work for all four.
- `src/logic.ts` — every state change as a pure function over a draft, plus the
  browse queries. The screens and the test scripts both call these, so the tests
  exercise the code that actually ships.
- `src/store.tsx` — React context, persistence, and thin bindings over
  `logic.ts`.
- `src/router.tsx` — hash routing, so a reload keeps you on the same screen.
- `src/screens/` — one file per area.
- `scripts/` — the verification harnesses.

### Testing both sides of a trade

Profile → Settings → **Switch account** signs you in as any of the six seeded
students, with their own listings, favorites and inbox. A conversation's `⋯`
menu has a shortcut to switch straight to the other student, so you can send an
offer, switch, accept it, switch back and confirm the meetup.

Settings also has **Reset demo data** to put the sample content back.

### Trade lifecycle

A conversation is tied to the post that started it and has a Chat view and a
Trade view. In Trade, either student can state what each side would give (items
come from live listings or free text) and send an offer.

```
negotiating ── offer sent ─► pending ── accepted ─► meetup proposed
                                                         │
                                        both confirm ────┤
                                                         ▼
                                                     confirmed  (Inbox → Confirmed upcoming)
                                                         │
                                      both mark complete ▼
                                                     completed  → ratings, trade history
```

On completion both students gain a successful trade, one-time listings move to
**Past listings**, recurring listings stay live for future exchanges, and any
request involved is closed.

## What is in the seed

Six students, 20 posts (live, traded and ended listings plus open requests with
and without deadlines), four conversations covering each trade state —
negotiating with no offer yet, negotiating, confirmed upcoming, and a completed
trade with ratings on both sides — plus grouped favorites and wishlists.

## Scope notes

Prices, payments and checkout are deliberately absent. The app also does not
collect availability or time slots: students arrange meetups in chat and then
record the agreed place, date and time on the trade.
