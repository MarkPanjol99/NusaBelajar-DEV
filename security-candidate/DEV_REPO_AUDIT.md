# NUSA Dunia Belajar PAUD — DEV repo security follow-up

Repository checked: `MarkPanjol99/NusaBelajar-DEV`
Branch inspected: `main`

## Source snapshot facts
- `hub.js` exists in the repository and the fetched copy contains `escapeHTML`, an `apiCall` JSON/HTTP error path, and one `nusaSessionCheckBusy` declaration.
- `config.js` points to an Apps Script Web App URL. This review does not establish whether that deployment is truly DEV or production; verify the owner/project and connected spreadsheet from Apps Script before use.
- This Git repository has no `Code.gs`; backend runtime is managed separately in Apps Script.

## Safety status
- No changes were made to `main`.
- No Apps Script deployment or spreadsheet/database was changed.
- A separate branch `security-fix-candidate-2026-12-28` was created for review.
- The complete candidate files are in the ZIP delivered in chat. Any backend changes must be reconciled with the exact Apps Script source before deployment.

## Required before accepting or deploying
1. Retrieve the exact `Code.gs` from the Apps Script project configured for this DEV app. The repository file tree does not include it.
2. Confirm that the configured script URL and spreadsheet are DEV-only. The config file alone cannot prove this.
3. Rebase the backend changes against that exact source; do not replace it wholesale with a file built from another snapshot.
4. Review all `innerHTML` sinks; current escaping coverage in `hub.js` is partial.
5. Add login rate limiting and stronger password KDF migration; SHA-256 with salt is not a password-specific KDF.
6. Test authorization: save progress/log as student, teacher preview path, admin/guru management, session replacement, account deletion, and cross-device progress persistence.
7. Run runtime tests in a copied DEV spreadsheet before considering deployment.
