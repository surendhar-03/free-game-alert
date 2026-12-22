# FreeGameAlert · Comparing PC deals without confusing editions

A low price is useful only if it refers to the game the player wants. A base game, a soundtrack and a deluxe edition can share most of their title. A price in another country may apply to none of them.

## Separating identity from inventory

I separated canonical games from temporary offers. Store jobs validate source responses before publishing one market at a time. A transaction retires disappeared offers and records observed lows. If a request fails, existing rows survive until the freshness window closes. The detail view ranks active listings in one currency and region.

My matcher prefers Steam and IsThereAnyDeal IDs, checks edition compatibility and uses normalized title matching only for unambiguous base-game candidates. A mismatch can create a second row for review. That costs some comparisons but prevents a cheaper edition from winning by mistake. Same-name releases without IDs remain a limitation.

## What a store visit proves

The server records the offer and displayed price before redirecting to an allowlisted product URL. It cannot inspect the checkout. When the player returns, they can confirm or dismiss the visit. A database transaction consumes the click once. The resulting library entry says “Marked by you.” Savings are estimates based on the price snapshot.

## Reliability

Unique user, offer and event constraints prevent concurrent jobs from repeating a notification. Independent provider promises isolate errors. A crash after reservation can lose an alert, so my next step would be a durable outbox with provider acknowledgements.

I exercised the schema in embedded PostgreSQL and checked the UI in Chromium. The demo isolates external checkout and does not use real provider credentials. The remaining deployment work is to clear the unofficial feeds, verify managed Supabase sessions and run a delivery exercise with all four providers.
