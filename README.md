# Vendaura POS

Vendaura is a React single-page point-of-sale app for restaurants, bars, and markets. It connects to the Vendaura API and can be installed as a progressive web app (PWA).

## Requirements

- Node.js and npm
- Access to a Vendaura API server
- A Chromium-based browser for the till setup and receipt printing workflow

## Run locally

```sh
npm install
npm run dev
```

Vite prints the local address when the development server starts. Sign in with an account from the API server.

## Configuration

Set `VITE_API_URL` to the API base URL, including its `/api` path. If it is omitted, the app uses `https://javari-server.onrender.com/api`.

For example, create a `.env.local` file:

```dotenv
VITE_API_URL=https://your-api.example.com/api
```

`VITE_BASE` sets the public URL path used by Vite when building. It defaults to `/`, which is appropriate when serving the app from a domain root. Set it when hosting under a subpath.

Vite embeds these values into the built client bundle. Do not put secrets in `VITE_` variables.

## Production build

```sh
npm run build
npm run preview
```

The production files are written to `dist/`. Deploy that directory to a static web host configured to serve `index.html` for app routes. The host must serve the site over HTTPS for browser installation and printing features to work reliably.

## Till setup and receipts

The first time a signed-in user opens a venue on a device, the app offers till setup. Choose a till name and receipt roll width (58 mm or 80 mm), then print a test receipt and confirm that both edges are visible. Printer selection happens in the browser's print dialog; the browser does not expose a printer list to the app.

The till name, paper width, printer label, and setup status are stored in that browser's local storage and scoped to the venue. The saved printer label helps staff identify the printer to choose. When using the installed Vendaura Till shortcut, the browser can print directly to its default printer.

## Session timeout

Signed-in users are logged out after 2.5 minutes without activity. The inactivity deadline is checked when a hidden page becomes visible again.

## Available scripts

- `npm run dev` — start the Vite development server
- `npm run build` — create a production build in `dist/`
- `npm run preview` — serve the production build locally
