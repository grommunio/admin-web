// SPDX-License-Identifier: AGPL-3.0-or-later
// SPDX-FileCopyrightText: 2020-2026 grommunio GmbH

import { Component, ComponentType, ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, LinearProgress, Tab, Tabs, Typography } from "@mui/material";
import makeLoadableComponent from "../lazy";
import TableViewContainer from "@/components/TableViewContainer";


type PluginModule = {
  default: ComponentType;
  pluginName?: string;
};

type Plugin = {
  label: string;
  load: () => Promise<PluginModule>;
  Component: ComponentType;
};

type ManifestEntry = {
  path: string; // Path of the plugin's ES module, relative to plugins/
  label?: string  // Label of the plugins displayed in the app
};

type ErrorBoundaryProps = { children: ReactNode };
type ErrorBoundaryState = { error: Error | null };

// Keeps a crashing or unloadable plugin from taking down the app
class PluginErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("Plugin failed", error);
  }

  render() {
    const { error } = this.state;
    return error ? <Alert severity="error">{error.message}</Alert> : this.props.children;
  }
}

const MANIFEST_URL = "plugins/plugins.json";

const makePlugin = (label: string, load: () => Promise<PluginModule>): Plugin =>
  ({ label, load, Component: makeLoadableComponent(load, <LinearProgress />) });

/*
 * Runtime plugins: prebuilt ES modules listed in plugins/plugins.json next to
 * index.html, added after the app is built. Their imports of shared packages
 * (react, @mui/material, ...) resolve to the app's instances through the import
 * map in index.html, see vite-plugins/sharedModules.ts.
 */
async function fetchRuntimePlugins(): Promise<Plugin[]> {
  const res = await fetch(MANIFEST_URL, { cache: "no-cache" });
  // No manifest: no runtime plugins installed. SPA fallbacks may answer with index.html
  if (res.status === 404 || !res.headers.get("content-type")?.includes("json")) return [];
  if (!res.ok) throw new Error(`${MANIFEST_URL}: HTTP ${res.status}`);
  const manifest: ManifestEntry[] = await res.json().catch(() => []);
  return manifest.map(({ path, label }, idx) => {
    const url = new URL(path, new URL(MANIFEST_URL, document.baseURI)).href;
    return makePlugin(
      label || (path.split("/")[0] || idx).toString(),
      () => import(/* @vite-ignore */ url)
    );
  });
}

// Cached, so revisiting the page keeps the same components
let runtimePlugins: Promise<Plugin[]> | null = null;
const getRuntimePlugins = () => {
  runtimePlugins = runtimePlugins ?? fetchRuntimePlugins()
    .then(plugins => {
      plugins.sort((a, b) => a.label.localeCompare(b.label))
      return plugins;
    })
    .catch(err => {
      runtimePlugins = null;
      throw err;
    });
  return runtimePlugins;
}


const Plugins = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState(0);
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getRuntimePlugins()
      .then(runtimePlugins => {
        if (!active) return;
        setPlugins(runtimePlugins);
        runtimePlugins.forEach(({ label, load }) => {
          load()
            .catch(err => console.error(`Failed to load plugin "${label}"`, err));
        });
      })
      .catch(err => active && setError((err as Error).message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const index = Math.min(tab, plugins.length - 1);
  const active = plugins[index];

  return (
    <TableViewContainer
      headline={t("Plugins")}
    >
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {plugins.length === 0 ?
        !loading && <div style={{ padding: "8px 16px" }}>
          <Typography color="textSecondary">
            {t("No plugins installed")}
          </Typography>
        </div> :
        <div style={{ padding: "0px 8px" }}>
          <Tabs
            value={index}
            onChange={(_e, value: number) => setTab(value)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ mb: 2 }}
          >
            {plugins.map(p => <Tab key={p.label} label={p.label} />)}
          </Tabs>
          {active && 
            <PluginErrorBoundary>
              <active.Component />
            </PluginErrorBoundary>
          }
        </div>}
    </TableViewContainer>
  );
}


export default Plugins;
