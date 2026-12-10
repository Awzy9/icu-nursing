import { Linking, View } from "react-native";
import { Button, Callout, Card, Chip, H1, NavCard, P, Screen, SectionLabel } from "../../src/ui/components";
import { space } from "../../src/ui/theme";
import { useApp } from "../../src/state/app";
import { siteBaseUrl } from "../../src/core/remoteContent";

/** Settings. There are no accounts: language, appearance, bookmarks and progress all stay on this device. */
export default function Settings() {
  const { t, locale, setLocale, themeMode, setThemeMode, rtl, progress, storageWarning, retryStorage } = useApp();
  const base = siteBaseUrl({ EXPO_PUBLIC_SITE_URL: process.env.EXPO_PUBLIC_SITE_URL });
  return (
    <Screen>
      <H1>{t("account.title")}</H1>

      <Card>
        <P>{rtl ? "الدروس المكتملة" : "Completed lessons"}: {progress.completed.length} · {rtl ? "المحفوظات" : "Bookmarks"}: {progress.bookmarks.length}</P>
        <P muted small>{t("account.deviceOnly")}</P>
        <NavCard href="/study" title={t("study.title")} body={rtl ? "تابع المراجعة وتقدمك" : "Review your learning progress"} icon="repeat" accent="study" />
      </Card>

      {storageWarning ? <Card><Callout tone="warn">{t("account.storageWarning")}</Callout><Button label={t("account.retryStorage")} variant="outline" onPress={retryStorage} /></Card> : null}

      <SectionLabel>{rtl ? "المساعدة والبدء" : "Help & getting started"}</SectionLabel>
      <NavCard href="/onboarding" title={rtl ? "إعادة جولة التعريف بالتطبيق" : "Replay the app tutorial"}
        body={rtl ? "شرح مبسط للأقسام الرئيسية والأدوات وكيفية بدء التعلم" : "Quickly revisit Learn, Practice, Clinical Tools and Visuals"}
        icon="help" accent="study" />

      <SectionLabel>{t("account.language")}</SectionLabel>
      <Card>
        <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
          <Chip label="English" selected={locale === "en"} onPress={() => setLocale("en")} />
          <Chip label="العربية" selected={locale === "ar"} onPress={() => setLocale("ar")} />
        </View>
      </Card>

      <SectionLabel>{t("account.theme")}</SectionLabel>
      <Card>
        <View style={{ flexDirection: "row", gap: space.sm, flexWrap: "wrap" }}>
          <Chip label={t("account.themeSystem")} selected={themeMode === "system"} onPress={() => setThemeMode("system")} />
          <Chip label={t("account.themeLight")} selected={themeMode === "light"} onPress={() => setThemeMode("light")} />
          <Chip label={t("account.themeDark")} selected={themeMode === "dark"} onPress={() => setThemeMode("dark")} />
        </View>
      </Card>

      <SectionLabel>{t("account.privacy")}</SectionLabel>
      <Card>
        <P muted>{t("account.privacyBody")}</P>
        <Button label={t("account.privacyLink")} variant="outline" onPress={() => Linking.openURL(`${base}/privacy`)} />
      </Card>
    </Screen>
  );
}
