import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { emptyProgress, loadProgress, saveProgress, scopedProgressStore } from "../../mobile/src/core/progress";

const root = path.resolve(__dirname, "../..");
const source = (file: string) => readFileSync(path.join(root, file), "utf8");

describe("settings tab and device-only profile", () => {
  it("exposes every primary tab, with Settings in place of an account, and no sign-in anywhere", () => {
    const tab = source("mobile/app/(tabs)/_layout.tsx");
    for (const name of ["home", "library", "practice", "tools", "visuals", "account"]) {
      expect(tab).toContain(`<Tabs.Screen name="${name}"`);
      expect(tab).toContain(`<Icon name={route.name}`);
    }
    expect(tab).toContain("accessibilityRole=\"tab\"");
    expect(tab).toContain("VisibleTabBar");
    for (const gone of ["signin", "signup", "reset-password", "delete-account", "account-required", "auth/callback"]) {
      expect(existsSync(path.join(root, "mobile/app", `${gone}.tsx`)), gone).toBe(false);
      expect(source("mobile/app/_layout.tsx")).not.toContain(`name="${gone}"`);
    }
    expect(existsSync(path.join(root, "mobile/src/auth"))).toBe(false);
    expect(existsSync(path.join(root, "mobile/src/api"))).toBe(false);
  });

  it("ships no Supabase client, secure-store session storage or WebView, and no Supabase settings in the build profiles", () => {
    const pkg = JSON.parse(source("mobile/package.json")).dependencies as Record<string, string>;
    for (const dep of ["@supabase/supabase-js", "expo-secure-store", "react-native-webview", "react-native-url-polyfill"]) expect(pkg[dep], dep).toBeUndefined();
    const app = JSON.parse(source("mobile/app.json")).expo;
    expect(JSON.stringify(app.plugins)).not.toContain("expo-secure-store");
    const eas = JSON.parse(source("mobile/eas.json")).build;
    for (const name of ["preview", "production"]) {
      const env = eas[name].env as Record<string, string>;
      expect(Object.keys(env).some((k) => /SUPABASE/i.test(k)), name).toBe(false);
      expect(env.EXPO_PUBLIC_SITE_URL).toBe("https://icu-nursing.vercel.app");
    }
  });

  it("keeps progress in the guest-scoped device store existing installs already use, and scoped stores stay isolated", async () => {
    const storage = new Map<string, string>();
    const base = {
      get: async (k: string) => storage.get(k) ?? null,
      set: async (k: string, v: string) => { storage.set(k, v); },
      remove: async (k: string) => { storage.delete(k); },
    };
    const guest = scopedProgressStore(base, null);
    const a = scopedProgressStore(base, "user-a");
    const b = scopedProgressStore(base, "user-b");
    await saveProgress(guest, { ...emptyProgress(), viewed: ["D06-T01"] });
    await saveProgress(a, { ...emptyProgress(), bookmarks: ["topics:D01-T07"] });
    await saveProgress(b, { ...emptyProgress(), completed: ["SK-01"] });
    expect((await loadProgress(guest)).viewed).toEqual(["D06-T01"]);
    expect((await loadProgress(guest)).bookmarks).toEqual([]);
    expect((await loadProgress(a)).bookmarks).toEqual(["topics:D01-T07"]);
    expect((await loadProgress(a)).completed).toEqual([]);
    expect((await loadProgress(b)).completed).toEqual(["SK-01"]);
    expect((await loadProgress(b)).viewed).toEqual([]);
    expect(source("mobile/src/state/app.tsx")).toContain("scopedProgressStore(store, null)");
    expect(source("mobile/src/state/app.tsx")).not.toContain("accountId");
    expect(source("mobile/src/hooks/useProgressSync.ts")).not.toMatch(/rpc|supabase|useAuth/i);
    expect(source("mobile/app/_layout.tsx")).toContain("<AppProvider><Shell /></AppProvider>");
  });
});
