MKA GHANA @ 50 — PUBLIC ENTRIES RIBBON REMOVAL (REVISION 2)

The screenshot confirms the disclaimer ribbon is still present. The earlier ZIP was only a patch package; it did not change the live deployment by itself. This revised patch is more robust against the page rendering the ribbon after initial load.

TARGET
Removes only this notice:
“Community likes are for appreciation only. Official competition results are determined by the appointed judges.”

It does not change the public header, navigation, entries, ratings, search, sorting, or Like controls.

INSTALL
1. Extract this ZIP.
2. Copy remove-public-notice.js into the repository's public folder.
3. Open the public entries page file (usually public/entries.html).
4. Add this immediately before </body>:
   <script src="/remove-public-notice.js"></script>
5. Commit and push to the GitHub branch connected to the Cloudflare deployment.
6. Wait for the deployment to complete, then hard-refresh /entries with Ctrl+F5.

IMPORTANT
The ribbon will remain visible until this script is included in the deployed site. Merely downloading the ZIP does not publish the change.
