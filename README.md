# Set up for development

This webapp uses [yarn](https://yarnpkg.com/) and [Vite](https://vite.dev/) for development
and requires Node.js 22.22 or newer.
To build for production, this webapp uses a `Makefile` with [GNU Make](https://www.gnu.org/software/make/)

## Install packages
```
yarn
```

## Run app
```
yarn start
```

The development server runs on `http://localhost:3000` and proxies `/api/v1` and
`/config.json` to a running `grommunio-admin-api` (default `http://localhost:8080`).
To use a different backend, set `ADMIN_API_URL`:

```
ADMIN_API_URL=http://192.168.1.10:8080 yarn start
```

`DEV_HOST` and `DEV_PORT` change the address the development server listens on
(default `127.0.0.1:3000`).

## Checks
```
yarn typecheck
yarn lint
```

## Build for production

### `make && make dist`

Run this command to create files for distribution.

The app is built into `/build`, the distribution tarball is created in `/dist`.
The version shown in the app is taken from `VITE_BUILD_VERSION` (set by the `Makefile`).

## Deploying under a subpath

By default the app assumes it is served at the root of its domain
(`https://mail.example.com/`). To run it under a subpath instead
(`https://mail.example.com/admin/`), only the `<base href="/">` tag
in `index.html` needs to be adapted.

# Server-side configuration

In order to get the correct configuration for production, create a `config.json` in
`/etc/grommunio-admin-common/config.json`.
Attributes which are manually set in `config.json` will overwrite the default values,
otherwise the defaults are used.

Following attributes are available:

* `devMode:boolean` For development, enables redux logger (default: `false`)

* `tokenRefreshInterval:int` Sets token refresh interval in seconds. (default: `86400` (24h))

* `defaultDarkMode:boolean` If `true`, the app will be set to dark mode, if not explicitly set by the user/browser

* `defaultTheme:string` Name of the default theme to use. Available themes: grommunio, green, purple, magenta (default: "grommunio")

* `loadAntispamData:boolean` Whether or not to load antispam data in the dashboard (default: `true`)

* `rspamdWebAddress:String` Url of production rspamd server (default: `''`)

* `mailWebAddress:String` Url of production mail server (default: `''`)

* `chatWebAddress:String` Url of production chat server (default: `''`)

* `videoWebAddress:String` Url of production video server (default: `''`)

* `fileWebAddress:String` Url of production file server (default: `''`)

* `archiveWebAddress:String` Url of production archive server (default: `''`)

* `searchAttributes:Array<String>` Array of strings, possible LDAP Search attributes

* `customImages:Object`: This object can be used to white-label the app. That includes logos, icons and background images.
It is possible to create separate sets of images for different hostnames.
Each hostname is the key of an object, which has following keys:
  * `logo`: The logo in the login form
  * `logoLight`: The logo in the expanded drawer
  * `icon`: The icon in the collapsed drawer
  * `background`: The background image in light mode
  * `backgroundDark`: The background image in dark mode
  * `favicon`: The site's favicon

  Each of these keys must be an URL to an image file.
If none of the hostnames matches, the special hostname `*` will be used as a fallback.

  An example `customImages` object looks like this:

  ```
  "customImages": {
    "localhost": {
      "logo": "url.to/logo.png",
      "logoLight": "url.to/light/logo.png",
      "icon": "url.to/light/icon.svg",
      "background": "url.to/background.svg",
      "backgroundDark": "url.to/dark/background.svg",
      "favicon": "url.to/fancy/favicon.png"
    },
    "example.com": {
      "logo": "anotherUrl.to/logo.png",
      "logoLight": "anotherUrl.to/light/logo.png",
      "icon": "anotherUrl.to/light/icon.svg"
    },
    "*": {
      "logo": "defaultUrl.to/logo.png",
      "logoLight": "defaultUrl.to/light/logo.png",
      "icon": "defaultUrl.to/light/icon.svg"
    }
  }
  ```
As you can see, it is not necessary to overwrite every image, but the hostnames need to be accurate.


# Runtime plugins

Runtime plugins add tabs to the **Plugins** page (`/plugins`) of an already built
and deployed admin-web, without rebuilding the app.

## How it works

A plugin is a prebuilt ES module. When the Plugins page opens, it fetches
`plugins/plugins.json` (next to `index.html`) and loads every listed module with
`import(url)`.

The plugin doesn't bundle React, MUI and the like: it keeps bare imports such as
`import { Button } from "@mui/material"`. The browser resolves those through the
`<script type="importmap">` in `index.html`, which points to small re-export modules
built together with the app (see `vite-plugins/sharedModules.ts`). So a plugin runs
on the app's own React, MUI theme, translations and router: no duplicate React
breaking hooks, and it looks like the rest of the app.

Shared packages (`SHARED_MODULES` in `vite-plugins/sharedModules.ts`):

- `react`, `react/jsx-runtime`, `react-dom`
- `@mui/material`, `@mui/material/styles`, `@mui/material/SvgIcon`
  (so `@mui/icons-material` icons work too)
- `react-i18next` (the app's i18n instance: `t()` uses the app's translations)
- `react-router` (`useNavigate`, `Link`, ...)

Any other dependency is bundled into the plugin.

## Plugin module contract

```tsx
// Required: the tab's content
export default function MyPlugin() {
  return <Typography>Hello there</Typography>;
}
```

## Writing and building a plugin

1. Create `plugins/<name>/index.tsx` (see `hello-runtime/`).
2. Run `yarn build:plugins`. This builds every plugin into
   `public/plugins/<name>/index.js` and writes `public/plugins/plugins.json`.
   `public/plugins` is generated: it's emptied on every run and ignored by git.
3. `yarn start`: the Plugins page shows the plugin. A plugin change needs
   another `yarn build:plugins`; there is no hot reload.

Note: `yarn build` copies `public/`, so a present `public/plugins` ends up in
`build/plugins`. Delete it before building a release that shouldn't ship plugins.

## Installing plugins on a server

Copy the built files into the `plugins/` folder of the deployed app and list them
in its `plugins.json`:

```
/usr/share/grommunio-admin-web/
├── index.html
└── plugins/
    ├── plugins.json        [{ "path": "hello-runtime/index.js", "label": "Hello there!" }]
    └── hello-runtime/
        └── index.js
```

`path` is relative to `plugins/`. Without a `plugins.json`, no runtime plugins load.

To keep plugins outside the package directory (so package updates can't touch them),
serve that path from elsewhere, e.g. in nginx:

```nginx
location /plugins/ {
	alias /etc/grommunio-admin-web/plugins/;
	expires -1;
}
```

## Compatibility

Plugins depend on the shared packages' APIs at runtime. A major update of one of
them (e.g. MUI) can break plugins built against the old version, so rebuild and test
them on app updates. Removing a package from `SHARED_MODULES` breaks every plugin
that imports it.

## Build-time plugins

Components in `src/containers/plugins/*.tsx` also become tabs, but they are
compiled into the app and need a rebuild. They follow the same module contract.


# Additional information

## Support

- Support is available through **[grommunio GmbH](https://grommunio.com)** and its partners.
- grommunio Admin web community is available here: **[grommunio Community](https://community.grommunio.com)**

For direct contact to the maintainers (for example to supply information about a security-related responsible disclosure), you can contact grommunio directly at [security@grommunio.com](mailto:security@grommunio.com)

## Contributing

First off, thanks for taking the time to contribute! Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make will benefit everybody else and are greatly appreciated.

Please read [our contribution guidelines](doc/CONTRIBUTING.md), and thank you for being involved!

## Security

grommunio Admin web follows good practices of security. grommunio constantly monitors security related issues.
grommunio Admin web is provided "as is" without any warranty. For professional support options through subscriptions, head over to [grommunio](https://grommunio.com).

_Report security issues privately to [security@grommunio.com](mailto:security@grommunio.com). For more information, see the [grommunio security page](https://grommunio.com/security/) and [security.txt](https://grommunio.com/.well-known/security.txt)._

## Coding style

This repository follows coding style loosely based on PEP8 standard (exception: maximum line width of 127).

## License

This project is licensed under the **GNU Affero General Public License v3**.

See [LICENSE](LICENSE.txt) for more information.

