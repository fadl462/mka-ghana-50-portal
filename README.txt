MKA GHANA @ 50 — PUBLIC ENTRIES NOTICE RIBBON REMOVAL

Removes the exact blue notice shown above “Explore entries”:
“Community likes are for appreciation only. Official competition results are determined by the appointed judges.”

It leaves the site header, navigation, entry cards, ratings, search, sorting and Like controls intact.

INSTALL
1. Extract this ZIP.
2. Copy remove-public-notice.js into the repository's public folder.
3. Open the public entries page file (usually public/entries.html).
4. Add this immediately before </body>:
   <script src="/remove-public-notice.js"></script>
5. Commit and push to the GitHub branch connected to the Cloudflare deployment.
6. After deployment, hard-refresh the public entries page with Ctrl+F5.

This is a focused client-side patch for the exact ribbon text in the supplied screenshot. It has not yet been deployed.
