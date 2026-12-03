# Loopback preview for release review

From a development checkout that includes the preview script, use Python 3.10 or newer:

```sh
python3 tests/preview/serve.py --root /path/to/candidate-worktree
```

Open `http://127.0.0.1:4181/`. The preview loads a local synthetic account fixture and blocks production Supabase, live scripts, ads, and external frames through the browser content policy. Use any test-only email and password to exercise the fixture sign-in flow. State stays in that browser profile. Close the server with Ctrl+C.

The preview serves tracked arcade files only and binds to loopback. Use it for layout, gameplay, navigation and the supported synthetic account paths. Validate OAuth, email delivery, real cross-device saves and reward claims separately against the isolated backend. Hosted GH-7 and owner review of email drafts remain release acceptance checks.
