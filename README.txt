MKA GHANA @ 50 — REVIEWER ROOM UI FIX

This revision addresses the two issues shown in the latest screenshot:
1. The reviewer identity and Sign out control are separated, aligned, and given a stable button size so they no longer look jammed together.
2. The solid white background, border, and shadow behind the filter/search/sort area are removed. The controls remain visible on the page background.

INSTALLATION
1. Extract this ZIP.
2. Copy reviewer-ui-fix.css into the repository's public folder.
3. Open public/judges.html.
4. Find the existing stylesheet line:
   <link rel="stylesheet" href="/styles.css">
5. Add this immediately after it:
   <link rel="stylesheet" href="/reviewer-ui-fix.css">
6. Commit and push the change to the GitHub branch connected to Cloudflare Pages/Workers deployment.

This is a focused CSS override; it does not change reviewer authentication, sessions, entries, or stored data.
