# Host the configurator and network use

[Back to the summary](../README.md)

Serve [web/](../web/) as a static HTTPS site with JavaScript MIME types. Serve JSON as application/json. Use a current browser with JSON module support. No API key is required. Only the standalone configurator requests GitHub's public API and raw files. It resolves the current main commit once and retrieves one versioned [catalog](../web/catalog.json) with all profiles and drawings at that revision. If GitHub is unavailable or validation fails, the page uses its bundled catalog. The site itself must be available. GitHub receives the network requests. Selections stay in the browser. The website requests the same files for every machine. Download the JSON and import it on the NAS page.

The userscript bundles its own library and contacts no other server. Your userscript manager gets [updates](guide.md#update-bayview) from GitHub, by default once a day in Violentmonkey. GitHub receives that request, but no data from your NAS. If an import needs newer hardware, update the script.

On the Storage page, on the Dashboard and in the configurator, the script sends five read calls over the connection that TrueNAS already has open: `disk.query`, `pool.query`, `boot.get_state`, `disk.temperatures` and `alert.list`. The Dashboard and the configurator also read `system.info` for memory, CPU and the name of the board, until they have one answer. The script opens no connection of its own, changes nothing on the NAS and does not store the answers. It does not use the TrueNAS session token or request NAS credentials. For this, it needs the userscript permission `unsafeWindow`.

If you installed version 0.1.0, export your layout before updating. If your userscript manager lists both names, disable the old script and import the layout into Bayview.
