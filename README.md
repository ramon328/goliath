# Goliath by Mechanica Labs

![Goliath logo](assets/goliath-logo.jpg)

**Goliath** is the ultimate agent‑first, headless browser platform built on Mechanica Labs' pioneering multi‑tab SSO and multi‑core manipulation. It brings the concepts of the Mechanica Engine – a UI/control layer that treats a browser as a first‑class resource – into an extensible, developer‑friendly package. With built‑in multi‑tab SSO hand‑off, a modular MCP surface, and lightweight CAPTCHA handling, Goliath lets you prototype, test, and deploy web‑automation workflows in minutes.

## Why Mechanica?  The legacy that powers Goliath

Mechanica Labs has spent the last decade building an *agent‑first* vision of the web.  The core ideas – **multi‑tab state isolation**, **tab‑handoff with authentication flows**, and a **MCP surface** that treats the browser as a programmable API – are at the heart of Goliath.  The original mechanisms were designed to solve the challenge of navigating complex, multi‑step web flows (e.g. SSO, onboarding, payments) without the fragility of traditional Selenium or Playwright scripts.

A key feature is work‑flow‑oriented SSO that opens a temporary child tab, waits for the `?code=` callback, copies session cookies back to the original tab, and then closes the temporary tab – all in a single, idempotent API call.

## NVIDIA SSO Demo
The NVIDIA SSO flow is a real‑world use case that showcases the power of the hand‑off endpoint.  From a short snippet you can:

```bash
curl -X POST http://localhost:3000/tabs/123/sso-handoff \
  -H 'Content-Type: application/json' \
  -d '{"verifyUrl": "https://developer.nvidia.com/login", "waitPattern": "code="}'
```

The API returns a *cookie* string and the child tab is cleaned up automatically.  See the **quick‑start** section for how to consume these cookies in your own Goliath instance.

## Quick‑Start

```bash
# Install
npm install @mech/goliath

# Spin up a Goliath instance
const {Goliath} = require('@mech/goliath')
const g = new Goliath({ headless: true })

// Launch a browser, execute the NVIDIA SSO hand‑off
const cookies = await g.ssoHandoff('123', {
  verifyUrl: 'https://developer.nvidia.com/login',
  waitPattern: 'code='
})

console.log('Got cookies:', cookies)
```

You can then use the returned cookies to drive any subsequent navigation: `g.goto('https://developer.nvidia.com/account')`.

## Built on great open‑source shoulders

- **Goliath** – A headless browser engine that ensures a consistent rendering environment. [(GitHub)](https://github.com/mechanica/goliath)
- **@mechanica/goliath** – A lightweight API that makes Goliath usable from JavaScript. [(GitHub)](https://github.com/mechanica/goliath)
- **Playwright‑core** – The base of AWS‑unified browser automation. [(GitHub)](https://github.com/microsoft/playwright)
- **swagger‑jsdoc** – Auto‑generated REST API documentation for Goliath. [(GitHub)](https://github.com/Surnet/swagger-jsdoc)

All components are licensed under MIT, permitting broad commercial and community use.

---

## Documentation
Full API docs are generated automatically with [Swagger JSDoc].  Visit the `/docs` endpoint on a running instance for a live walkthrough.

## Contributing
Want to help?  Check out the [CONTRIBUTING] guide for typical workflows, coding standards, and the pull request process.

---

This project is Open Source (MIT) and named **Goliath by Mechanica Labs**. © 2026 Mechanica Labs.
