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
| `npm run smoke` | renders every route and fails on any React error |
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

Profile → ⚙️ → **Switch account** signs you in as any of the six seeded
students, with their own listings, favorites and inbox. A conversation's `⋯`
menu has a shortcut to switch straight to the other student, so you can send an
offer, switch, accept it, switch back and confirm the meetup.

Settings also has **Reset demo data** to put the sample content back.

### Trade lifecycle

A conversation is tied to the post that started it and is a single thread: the
trade's current state is pinned at the top, the messages follow.

1. **Create offer** — a You side and a Them side; Edit opens a full-screen
   picker of that student's live listings, plus free text for things like a
   meal swipe. Sending shows "Trade offer sent".
2. **Respond** — the sender sees *Offer sent* (Edit offer / Cancel); the
   receiver sees *Awaiting response* (Accept / Counter / Decline).
3. **Arrange meetup** — after accepting, pick a public campus place, date and
   time. The other student confirms or suggests another.
4. **Confirm receipt and rate** — each student confirms they received what was
   agreed and leaves a rating. When both have, the trade is complete.

The inbox mirrors this: **Active** (still negotiating), **Accepted** (agreed,
meetup suggested or confirmed), **Archived** (completed).

On completion both students gain a successful trade, one-time listings move to
Past, recurring listings stay live, and any request involved is closed.

## What is in the seed

Eight students, about 45 posts (live, traded and ended listings; open and closed
requests with and without deadlines) and a dozen conversations with real chat
history covering every trade state: plain chat, offer received, offer sent,
accepted with a suggested meetup, confirmed, and completed with ratings. Every
account has its own inbox, favorites and listings, so switching users always
lands somewhere populated.

Photos are CC0 / public domain stock images in `public/photos/` (sources in
`public/photos/CREDITS.md`). Icons are drawn in `src/icons.tsx`; the interface
uses no emoji.

## Scope notes

Prices, payments and checkout are deliberately absent. The app also does not
collect availability or time slots: students arrange meetups in chat and then
record the agreed place, date and time on the trade.
