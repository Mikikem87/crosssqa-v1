import { createServer, IncomingMessage, Server, ServerResponse } from 'node:http';
import { AddressInfo } from 'node:net';

const commonSecurityHeaders = {
  'content-security-policy': "default-src 'self'; style-src 'self' 'nonce-fixture-nonce'; script-src 'self' 'nonce-fixture-nonce'; object-src 'none'",
  'x-frame-options': 'SAMEORIGIN',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'geolocation=(), microphone=()',
};

const accessiblePage = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>CrossSQA Fixture App</title>
    <style nonce="fixture-nonce">
      body { color: #111; background: #fff; font: 16px sans-serif; }
      a { color: #0645ad; }
      button { color: #111; background: #eee; }
      .skip-link { position: absolute; left: -10000px; }
      .skip-link:focus { left: 0; }
      .motion-probe { transition: opacity 2s; }
      @media (prefers-reduced-motion: reduce) {
        .motion-probe { transition-duration: 0s; }
      }
    </style>
  </head>
  <body>
    <a class="skip-link" href="#main-content">Skip to content</a>
    <header><nav aria-label="Primary"><a href="/">Home</a></nav></header>
    <main id="main-content">
      <h1>CrossSQA Fixture App</h1>
      <p>A controlled local page for positive and negative helper checks.</p>
      <form>
        <label for="fixture-email">Email</label>
        <input id="fixture-email" type="email">
        <label for="fixture-query">Search</label>
        <input id="fixture-query" type="search">
        <button type="submit">Submit</button>
      </form>
      <div id="fixture-status" role="status" aria-live="polite">Ready</div>
      <button id="announce" type="button">
        Announce save
      </button>
      <button id="dialog-open" type="button">
        Open dialog
      </button>
      <dialog id="fixture-dialog" aria-labelledby="fixture-dialog-title">
        <h2 id="fixture-dialog-title">Fixture dialog</h2>
        <button id="dialog-close" type="button">
          Close dialog
        </button>
      </dialog>
      <div id="motion-probe" class="motion-probe">Motion probe</div>
    </main>
    <footer>CrossSQA test fixture</footer>
    <script nonce="fixture-nonce">
      const dialog = document.querySelector('#fixture-dialog');
      const opener = document.querySelector('#dialog-open');
      document.querySelector('#announce').addEventListener('click', () => {
        document.querySelector('#fixture-status').textContent = 'Saved successfully';
      });
      opener.addEventListener('click', () => dialog.showModal());
      document.querySelector('#dialog-close').addEventListener('click', () => dialog.close());
      dialog.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const controls = Array.from(dialog.querySelectorAll('button'));
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });
      dialog.addEventListener('close', () => opener.focus());
    </script>
  </body>
</html>`;

const brokenAriaPage = accessiblePage.replace(
  '<div id="fixture-status"',
  '<button type="button" aria-controls="missing-content">Broken ARIA control</button>\n      <div id="fixture-status"',
);

function send(
  response: ServerResponse<IncomingMessage>,
  statusCode: number,
  body: string,
  headers: Record<string, string> = {},
) {
  response.writeHead(statusCode, {
    'content-type': 'text/html; charset=utf-8',
    ...commonSecurityHeaders,
    ...headers,
  });
  response.end(body);
}

export type FixtureApp = {
  baseURL: string;
  close: () => Promise<void>;
};

export async function startFixtureApp(): Promise<FixtureApp> {
  const server: Server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');

    if (url.pathname === '/bad/server-error') {
      send(response, 503, 'Fixture server error');
      return;
    }

    if (url.pathname === '/bad/console-error') {
      send(response, 200, accessiblePage.replace(
        '</body>',
        '<script nonce="fixture-nonce">console.error("fixture console error")</script></body>',
      ));
      return;
    }

    if (url.pathname === '/bad/page-error') {
      send(response, 200, accessiblePage.replace(
        '</body>',
        '<script nonce="fixture-nonce">throw new Error("fixture page error")</script></body>',
      ));
      return;
    }

    if (url.pathname === '/bad/form') {
      send(response, 200, accessiblePage.replace(
        '<label for="fixture-email">Email</label>',
        '<span>Email</span>',
      ));
      return;
    }

    if (url.pathname === '/bad/aria') {
      send(response, 200, brokenAriaPage);
      return;
    }

    if (url.pathname === '/bad/keyboard') {
      send(response, 200, '<!doctype html><html lang="en"><title>Not keyboard usable</title><body><div tabindex="-1">Not tabbable</div></body></html>');
      return;
    }

    if (url.pathname === '/bad/headers') {
      send(response, 200, accessiblePage, {
        'x-fixture-policy': 'mode=loose; version=1',
      });
      return;
    }

    if (url.pathname === '/headers/good') {
      send(response, 200, accessiblePage, {
        'x-fixture-policy': 'mode=locked; version=1',
      });
      return;
    }

    send(response, 200, accessiblePage);
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address() as AddressInfo;
  return {
    baseURL: `http://127.0.0.1:${address.port}`,
    close: () => new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }),
  };
}
