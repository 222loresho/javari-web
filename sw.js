/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-25613826'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "e8ad2c6c74d451817422515b593f5396"
  }, {
    "url": "index.html",
    "revision": "69a79d41535c9eb92284755b6ee38f37"
  }, {
    "url": "assets/user-plus-CyqvhnWV.js",
    "revision": null
  }, {
    "url": "assets/index-hDHrmbzy.css",
    "revision": null
  }, {
    "url": "assets/index-BAOAbdoc.js",
    "revision": null
  }, {
    "url": "assets/copy-DMZz5w0S.js",
    "revision": null
  }, {
    "url": "assets/chevron-up-D9iPglmH.js",
    "revision": null
  }, {
    "url": "assets/UserManagement-CfJGIQWF.js",
    "revision": null
  }, {
    "url": "assets/SuperAdmin-COkvhyJ9.js",
    "revision": null
  }, {
    "url": "assets/RevenueChart-UHIBnaRB.js",
    "revision": null
  }, {
    "url": "assets/MenuQR-BSDRpyum.js",
    "revision": null
  }, {
    "url": "assets/Manager-DqjYcQ_o.js",
    "revision": null
  }, {
    "url": "assets/LowStock-DdsohmAc.js",
    "revision": null
  }, {
    "url": "assets/DailyReport-BExtiKPr.js",
    "revision": null
  }, {
    "url": "assets/ClearedBills-CNjenFKQ.js",
    "revision": null
  }, {
    "url": "app-icon-192.png",
    "revision": "85a9390f92bfa5b9b54bd4274aca6ce5"
  }, {
    "url": "app-icon-512.png",
    "revision": "8c3a2efdf6476e65e3d79b516e4fbf55"
  }, {
    "url": "app-icon-maskable-512.png",
    "revision": "c645e17367a7692760936a35617b4801"
  }, {
    "url": "favicon.svg",
    "revision": "760cf7fc844e8f942248b8c9deb3878a"
  }, {
    "url": "logo.svg",
    "revision": "87ba790a78c173ad9c7306dbc924e454"
  }, {
    "url": "manifest.webmanifest",
    "revision": "de8f1e329d1cf0ee98693af295a4df01"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/api\.qrserver\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "qr-codes",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 20,
      maxAgeSeconds: 2592000
    })]
  }), 'GET');

}));
