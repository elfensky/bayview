# Bayview

Run Node 26. Edit web/map.js, web/wizard.js and the files in src/, then run `npm run build` and `npm test`. Commit the generated userscript. Increment the metadata version in build.mjs with each change to the userscript: managers ignore a change with the same version. `npm test` compares it with origin/main, so fetch before you test, and rebase and test again directly before a merge: two branches can take the same number. The NAS script contacts no server except the NAS. It sends only the read calls in src/storage.js, over the connection that TrueNAS has open. Never use the session token: TrueNAS destroys it when a second connection closes, and the next reload signs the user out. Keep the script free of account data. Never copy a private machine snapshot into a profile.

## Life cockpit

Personal project. Tracker: elfensky/bayview.
