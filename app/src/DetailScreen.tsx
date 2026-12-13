import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { fetchStudent } from "./api";
import { itemStatus, pct, TYPE_LABEL } from "./format";
import type { Item, StudentDetail } from "./types";
import { colors, radius } from "./theme";
import { Button, StatusChip } from "./ui";

interface Props { id: number; name: string; onBack: () => void }

export function DetailScreen({ id, name, onBack }: Props) {
  const [data, setData] = useState<StudentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // `cancelled` makes a late response for a previous student / earlier attempt a no-op.
    let cancelled = false;
    setData(null);
    setError(null);
    setLoading(true);
    fetchStudent(id)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e?.message ?? "Failed to load"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Button label="← Back to gradebook" onPress={onBack} secondary />
      <Text style={styles.name} accessibilityRole="header">{name}</Text>

      {loading && (
        <View style={styles.box} accessibilityLiveRegion="polite">
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>Loading grade details… this can take about 5 seconds.</Text>
        </View>
      )}

      {error && !loading && (
        <View style={styles.box}>
          <Text style={styles.error}>Couldn't load details: {error}</Text>
          <Button label="Retry" onPress={retry} />
        </View>
      )}

      {data && !loading && (
        <View style={{ gap: 14 }}>
          <View style={styles.card}>
            <Text style={styles.label}>Current grade</Text>
            <Text style={styles.big}>{pct(data.grade)}</Text>
            {data.categories.map((c) => (
              <Text key={c.type} style={styles.line}>
                {TYPE_LABEL[c.type]}: {c.percent === null ? "nothing counted yet" : `${pct(c.percent)} (${Math.round(c.earned * 10) / 10} of ${c.possible} points)`}
              </Text>
            ))}
          </View>
          <Section title="Missing work" subtitle="Counts as 0" items={data.missingItems} empty="No missing work." />
          <Section title="Awaiting grading" subtitle="Not counted in the grade yet" items={data.pendingItems} empty="Nothing awaiting grading." />
          <Section title="Late work" subtitle="Graded, with a late penalty" items={data.lateItems} empty="No late work." />
        </View>
      )}
    </ScrollView>
  );
}

function Section({ title, subtitle, items, empty }: { title: string; subtitle: string; items: Item[]; empty: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{title} ({items.length})</Text>
      <Text style={styles.sub}>{subtitle}</Text>
      {items.length === 0 && <Text style={styles.line}>{empty}</Text>}
      {items.map((i) => {
        const st = itemStatus(i);
        return (
          <View key={i.id} style={styles.item} accessible accessibilityLabel={`${i.title}. ${st.label}. ${st.detail}`}>
            <Text style={styles.itemTitle}>{i.title}</Text>
            <StatusChip kind={st.kind} label={st.label} />
            <Text style={styles.line}>{st.detail}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, gap: 14 },
  name: { fontSize: 26, fontWeight: "800", color: colors.text },
  box: { alignItems: "center", gap: 12, padding: 20, backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border },
  loadingText: { fontSize: 16, color: colors.muted, textAlign: "center" },
  error: { fontSize: 16, color: colors.danger, textAlign: "center" },
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 4 },
  label: { fontSize: 14, color: colors.muted, fontWeight: "700" },
  big: { fontSize: 32, fontWeight: "800", color: colors.text },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
  sub: { fontSize: 14, color: colors.muted, marginBottom: 4 },
  line: { fontSize: 15, color: colors.text },
  item: { paddingVertical: 8, gap: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  itemTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
});
