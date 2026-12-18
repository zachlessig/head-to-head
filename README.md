# Head to Head

Sprinkler layouts, built by a landscaper. Live at **[headtoheadapp.com](https://headtoheadapp.com)**.

You map a yard, and Head to Head places every sprinkler head, splits them into zones that fit your water supply, plans the trenches and valve boxes, and writes the parts list.

<p>
  <img src="img/screen-layout.jpg" width="220" alt="The example yard laid out: heads, spray circles, valve boxes and zones">
  <img src="img/screen-plan.jpg" width="220" alt="The printable plan for the crew">
  <img src="img/screen-parts.jpg" width="220" alt="The parts list">
</p>

## Why I built it

I'm a sprinkler foreman in Layton, Utah, and I used to run the counter at a plumbing supply store. Laying out a system by hand takes a long time, and a lot of contractors guess. I wanted something that does it the way I would do it on a real job, so I could save time on my own yards.

## What it does

- **Map the yard** by tracing it on a satellite photo or on grid paper. In the iPhone app you can also walk the edge of the lawn with the camera (ARKit), and it draws the yard for you.
- **Lay out the heads** with real contractor rules: no overspray on straight edges, never more than a foot past a curve, rotors only where at least 3 fit in a zone, and pop-ups and rotors kept on separate sides of the lawn.
- **Zone it** to the GPM you have, with each zone kept in one part of the yard.
- **Plan the trenches** as one shared network from the meter to the valve boxes, so pipes share a trench when they're close.
- **Print the plan and parts list** for the crew.
- **Accounts and payments**: contractor companies with crew invites and referral codes, homeowners who pay once per yard, and billing through Stripe.

## How it's built

I built it with Claude Code. I give the irrigation rules and test every layout against what I'd do in the field, and the AI writes the code. When it gets something wrong, I explain why, and the fix goes in as a rule with a test. The project notes (`CLAUDE.md`) record each of those calls with the date I made it.

- Plain JavaScript, HTML and CSS, with no framework. The layout engine is in `js/engine.js`.
- Supabase for accounts and data, with row-level security and server functions for billing.
- Stripe for subscriptions and one-time payments, using webhooks.
- Capacitor for the iPhone app, plus a Swift ARKit screen for the camera walk (`ios/App/App/CameraWalk.swift`).
- Hosted on GitHub Pages.

## Tests

```
node test/engine.test.js     # every layout rule has a yard that checks it
node test/fuzz.js 50 1       # 50 random yards, checked against the rules independently
```

There are also end-to-end tests for checkout, yard unlocks, accounts and crew referrals against the Stripe sandbox.

## Status

The website is live and taking payments. The iPhone app with the camera walk is being prepared for the App Store.
