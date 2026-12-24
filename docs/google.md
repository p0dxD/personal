# Google sign-in for the editor

1. Configure consent in Google Auth Platform and create a Web application OAuth client. Add the administrator as a test user when the project is in testing. Only identity and email are requested. Enable two-step verification on the Google account.
2. Register the exact redirect URI. For an origin of https://example.com use https://example.com/admin/login/google/callback. Replace the domain with the real one and start sign-in on that same host.
3. Keep SESSION_SECRET and ADMIN_PASSWORD in the private web service secret. Add PODOI_ORIGIN (HTTPS origin without a trailing slash), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_ADMIN_EMAIL (one exact administrator address). Never share credentials in Git, the Ruta or chat. Set GOOGLE_ADMIN_SUB to a previously verified Google account ID to prevent reassignment of an address from granting access. This is required for third-party addresses outside Gmail and Google Workspace.
4. Restart the replicas with the new settings. Test /admin/login in a private window with the allowed account and verify that another account is denied. If the button is missing check the variables and origin. For redirect mismatch check the exact registered URI.
5. Only after successful sign-in, set ADMIN_GOOGLE_ONLY=true and restart all replicas. This invalidates password sessions and disables the form and server action. Turning it on without Google configured locks the editor. To recover, remove this option in the private environment, set a strong password and restart. Rotate SESSION_SECRET to invalidate all sessions.

Local sessions last up to seven days. No Google tokens are persisted. To exercise the flow with a simulated provider, run npm run build and node --test tests/google.mjs using Node 22.
