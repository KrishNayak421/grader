import React, { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { itemStatus, pct, summary, TYPE_LABEL } from "./format";
import { ItemType, StudentRow } from "./types";
import { Button } from "./ui";

const TYPES: ItemType[] = ["quiz", "assignment", "midterm"];

function Row({ student, expanded, onToggle, onOpen }: { student: StudentRow; expanded: boolean; onToggle: (id: number) => void; onOpen: (s: StudentRow) => void }) {
  const grade = pct(student.grade);
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => onToggle(student.id)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${student.name}. Grade ${grade}. ${summary(student)}. ${expanded ? "Collapse" : "Expand"} details.`}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        <View style={styles.headerText}>
          <Text style={styles.name}>{student.name}</Text>
          <Text style={styles.summary}>{summary(student)}</Text>
        </View>
        <View style={styles.gradeBox}>
          <Text style={styles.grade}>{grade}</Text>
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
                    <Text style={styles.itemStatus}>{st.label}</Text>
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
  card: { backgroundColor: "#fff", borderRadius: 12, marginHorizontal: 12, marginVertical: 5, borderWidth: 1, borderColor: "#d8dde6" },
  header: { flexDirection: "row", alignItems: "center", padding: 14, minHeight: 64, gap: 12 },
  pressed: { backgroundColor: "#eef2f9" },
  headerText: { flex: 1, flexShrink: 1 },
  name: { fontSize: 17, fontWeight: "700", color: "#111827", flexShrink: 1 },
  summary: { fontSize: 14, color: "#4b5563", marginTop: 2, flexShrink: 1 },
  gradeBox: { alignItems: "flex-end", maxWidth: "40%" },
  grade: { fontSize: 18, fontWeight: "800", color: "#111827", textAlign: "right" },
  chevron: { fontSize: 13, color: "#1d4ed8", marginTop: 2 },
  details: { borderTopWidth: 1, borderTopColor: "#e5e7eb", paddingHorizontal: 14, paddingBottom: 10 },
  group: { marginTop: 10 },
  groupTitle: { fontSize: 14, fontWeight: "700", color: "#374151", textTransform: "uppercase", letterSpacing: 0.5 },
  item: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#d1d5db" },
  itemTitle: { fontSize: 16, fontWeight: "600", color: "#111827" },
  itemStatus: { fontSize: 14, fontWeight: "700", color: "#1f2937", marginTop: 1 },
  itemDetail: { fontSize: 14, color: "#4b5563" },
});
