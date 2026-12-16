import { BUSINESS, waLink } from "./business";

export function renderErrorPage(): string {
  // Static, trusted constants only. WhatsApp is the shop's main channel, so a
  // customer who hits this page can still reach the business right away.
  const whatsappHref = waLink("Hello Ngara Tech Hub, your website isn't loading and I'd like to place an order.");
  const telHref = `tel:+${BUSINESS.whatsapp}`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: #fafafa; color: #111; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #4b5563; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5rem 1rem; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #111; color: #fff; }
      .secondary { background: #fff; color: #111; border-color: #d1d5db; }
      .contact { margin: 1.5rem 0 0; font-size: 0.875rem; }
      .contact a { display: inline; padding: 0; border: 0; border-radius: 0; color: #111; text-decoration: underline; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
      <p class="contact">Need something now? <a href="${whatsappHref}" rel="noreferrer">Message us on WhatsApp</a> or <a href="${telHref}">call ${BUSINESS.phoneDisplay}</a>.</p>
    </div>
  </body>
</html>`;
}
