import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { fetchOverview } from "./api";
import { pct } from "./format";
import { colors, radius } from "./theme";
import type { Overview } from "./types";
import { Button } from "./ui";

export function OverviewCard({ refreshKey }: { refreshKey: number }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [explain, setExplain] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setData(await fetchOverview()); }
    catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load, refreshKey]);

  const stats = data && [
    { value: pct(data.classAverage), label: "Class average", note: `Mean of each student's current grade, across the ${data.gradedStudentCount} of ${data.studentCount} students who have a grade. Students with only ungraded work are left out.` },
    { value: String(data.belowSixtyCount), label: "Below 60%", note: "Students whose current grade is under 60%. Students with no grade yet are not counted." },
    { value: String(data.missingItemCount), label: "Missing items", note: `Work never turned in, across ${data.missingStudentCount} students. Each one counts as 0 in grades.` },
    { value: String(data.pendingItemCount), label: "Awaiting grading", note: `Work turned in but not graded yet, across ${data.pendingStudentCount} students. It is left out of grades until scored.` },
  ];

  return (
    <View style={styles.card} accessibilityLabel="Course overview">
      <Text style={styles.title} accessibilityRole="header">Course overview</Text>
      {loading && !data && <ActivityIndicator accessibilityLabel="Loading overview" />}
      {error && (
        <View style={{ gap: 8 }}>
          <Text style={styles.error}>Couldn't load overview: {error}</Text>
          <Button label="Retry overview" onPress={load} secondary />
        </View>
      )}
      {stats && (
        <>
          <View style={styles.grid}>
            {stats.map((s) => (
              <View key={s.label} style={styles.tile} accessible accessibilityLabel={`${s.label}: ${s.value}. ${s.note}`}>
                <Text style={styles.value}>{s.value}</Text>
                <Text style={styles.label}>{s.label}</Text>
                {explain && <Text style={styles.note}>{s.note}</Text>}
              </View>
            ))}
          </View>
          <View style={{ alignItems: "flex-start" }}>
            <Button label={explain ? "Hide explanations" : "What do these mean?"} onPress={() => setExplain((e) => !e)} secondary />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.card, marginHorizontal: 12, marginBottom: 6, padding: 14, borderWidth: 1, borderColor: colors.border, gap: 10 },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexGrow: 1, flexBasis: "45%", minWidth: 130, backgroundColor: colors.bg, borderRadius: radius.control, padding: 12, gap: 2 },
  value: { fontSize: 24, fontWeight: "800", color: colors.text },
  label: { fontSize: 14, fontWeight: "700", color: colors.muted },
  note: { fontSize: 13, color: colors.muted, marginTop: 4 },
  error: { fontSize: 15, color: colors.danger },
});
