import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { fetchOverview } from "./api";
import { pct } from "./format";
import type { Overview } from "./types";
import { Button } from "./ui";

export function OverviewCard({ refreshKey }: { refreshKey: number }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setData(await fetchOverview()); }
    catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load, refreshKey]);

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
      {data && (
        <View style={{ gap: 10 }}>
          <Stat
            value={pct(data.classAverage)}
            label="Class average"
            note={`Mean of each student's current grade, across the ${data.gradedStudentCount} of ${data.studentCount} students who have a grade. Students with only ungraded work are left out.`}
          />
          <Stat
            value={String(data.belowSixtyCount)}
            label="Students below 60%"
            note="Students whose current grade is under 60%. Students with no grade yet are not counted."
          />
          <Stat
            value={String(data.missingItemCount)}
            label="Missing items"
            note={`Work never turned in, across ${data.missingStudentCount} students. Each one counts as 0 in grades.`}
          />
          <Stat
            value={String(data.pendingItemCount)}
            label="Awaiting grading"
            note={`Work turned in but not graded yet, across ${data.pendingStudentCount} students. It is left out of grades until scored.`}
          />
        </View>
      )}
    </View>
  );
}

function Stat({ value, label, note }: { value: string; label: string; note: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}. ${note}`}>
      <Text style={styles.statRow}>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.label}>  {label}</Text>
      </Text>
      <Text style={styles.note}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 12, marginHorizontal: 12, marginBottom: 6, padding: 14, borderWidth: 1, borderColor: "#d8dde6", gap: 8 },
  title: { fontSize: 18, fontWeight: "800", color: "#111827" },
  statRow: { flexWrap: "wrap" },
  value: { fontSize: 22, fontWeight: "800", color: "#111827" },
  label: { fontSize: 16, fontWeight: "700", color: "#1f2937" },
  note: { fontSize: 14, color: "#4b5563", marginTop: 2 },
  error: { fontSize: 15, color: "#991b1b" },
});
