# One offer, four delivery channels

A giveaway can disappear while a player is deciding whether to claim it. FreeGameAlert records the advertised deadline when one exists. If the source offers no deadline, the listing shows that uncertainty and skips calendar creation.

The hardest failure happens when two workers see the same game at once. Checking for an existing notification before sending leaves a race. Each worker instead attempts a unique insert for the user, game and event. Only the winner sends. Digest events include the week. An expiry reminder is distinct from the original announcement.

Postgres enforces ownership. The server verifies the session for every private action and looks up the email from Auth. Each provider runs independently. A failed push subscription can be pruned without losing email delivery.

I traded automatic retries for at-most-once reservations. A worker crash can strand a reservation. Next I would track provider acknowledgements in a durable outbox, add bounded retries with provider idempotency keys, and measure how many alerts arrive before expiry.

The local walkthrough exercises filtering, onboarding, saved games, alert history and offline recovery. Production delivery still needs a connected staging run.
