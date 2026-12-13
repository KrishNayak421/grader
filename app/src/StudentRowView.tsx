import React, { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { itemStatus, pct, summary, TYPE_LABEL } from "./format";
import { colors, radius } from "./theme";
import { ItemType, StudentRow } from "./types";
import { Button, StatusChip } from "./ui";

const TYPES: ItemType[] = ["quiz", "assignment", "midterm"];

function Row({ student, expanded, onToggle, onOpen }: { student: StudentRow; expanded: boolean; onToggle: (id: number) => void; onOpen: (s: StudentRow) => void }) {
  const grade = pct(student.grade);
  const atRisk = student.grade !== null && student.grade < 60;
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => onToggle(student.id)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${student.name}. Grade ${grade}${atRisk ? ", below 60 percent" : ""}. ${summary(student)}. ${expanded ? "Collapse" : "Expand"} details.`}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        <View style={styles.headerText}>
          <Text style={styles.name}>{student.name}</Text>
          <View style={styles.chips}>
            {student.missingCount > 0 && <StatusChip kind="missing" label={`${student.missingCount} missing`} />}
            {student.pendingCount > 0 && <StatusChip kind="pending" label={`${student.pendingCount} awaiting grading`} />}
            {student.missingCount === 0 && student.pendingCount === 0 && <Text style={styles.summary}>Nothing missing or pending</Text>}
          </View>
        </View>
        <View style={styles.gradeBox}>
          <Text style={styles.grade}>{grade}</Text>
          {atRisk && <StatusChip kind="missing" label="Below 60%" />}
          <Text style={styles.chevron}>{expanded ? "Hide ▲" : "Show ▼"}</Text>
        </View>
      </Pressable>
      {expanded && (
        <View style={styles.details}>
          <View style={{ marginTop: 10, alignItems: "flex-start" }}>
            <Button label={`View ${student.name} details`} onPress={() => onOpen(student)} secondary />
          </View>
          {TYPES.map((type) => (
            <View key={type} style={styles.group}>
              <Text style={styles.groupTitle} accessibilityRole="header">{TYPE_LABEL[type]}</Text>
              {student.items.filter((i) => i.type === type).map((i) => {
                const st = itemStatus(i);
                return (
                  <View key={i.id} style={styles.item} accessible accessibilityLabel={`${i.title}. ${st.label}. ${st.detail}`}>
                    <Text style={styles.itemTitle}>{i.title}</Text>
                    <StatusChip kind={st.kind} label={st.label} />
                    <Text style={styles.itemDetail}>{st.detail}</Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export const StudentRowView = memo(Row);

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.card, marginHorizontal: 12, marginVertical: 5, borderWidth: 1, borderColor: colors.border },
  header: { flexDirection: "row", alignItems: "flex-start", padding: 14, minHeight: 64, gap: 12, borderRadius: radius.card },
  pressed: { backgroundColor: "#eef2f9" },
  headerText: { flex: 1, flexShrink: 1, gap: 6 },
  name: { fontSize: 17, fontWeight: "700", color: colors.text, flexShrink: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, alignItems: "center" },
  summary: { fontSize: 14, color: colors.muted, flexShrink: 1 },
  gradeBox: { alignItems: "flex-end", gap: 4, maxWidth: "42%" },
  grade: { fontSize: 20, fontWeight: "800", color: colors.text, textAlign: "right" },
  chevron: { fontSize: 13, color: colors.primary, fontWeight: "600" },
  details: { borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 14, paddingBottom: 10 },
  group: { marginTop: 12 },
  groupTitle: { fontSize: 13, fontWeight: "800", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.6 },
  item: { paddingVertical: 8, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  itemTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  itemDetail: { fontSize: 14, color: colors.muted },
});
