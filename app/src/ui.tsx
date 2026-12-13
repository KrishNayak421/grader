import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ChipKind, chipColors, colors, radius } from "./theme";

/** Status is conveyed by a glyph AND words; the tint is only reinforcement. */
export function StatusChip({ kind, label }: { kind: ChipKind; label: string }) {
  const c = chipColors[kind];
  return (
    <View style={[styles.chip, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={[styles.chipText, { color: c.fg }]} importantForAccessibility="no">{c.glyph} </Text>
      <Text style={[styles.chipText, { color: c.fg, flexShrink: 1 }]}>{label}</Text>
    </View>
  );
}

export function Button({ label, onPress, secondary }: { label: string; onPress: () => void; secondary?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, secondary && styles.secondary, pressed && { opacity: 0.8 }]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: "row", alignSelf: "flex-start", alignItems: "center", borderWidth: 1, borderRadius: radius.chip, paddingHorizontal: 10, paddingVertical: 3, maxWidth: "100%" },
  chipText: { fontSize: 13, fontWeight: "700" },
  button: { minHeight: 48, minWidth: 96, paddingHorizontal: 18, paddingVertical: 10, justifyContent: "center", alignItems: "center", backgroundColor: colors.primary, borderRadius: radius.control, borderWidth: 2, borderColor: colors.primary },
  buttonText: { color: colors.onPrimary, fontSize: 16, fontWeight: "700", textAlign: "center" },
  secondary: { backgroundColor: colors.card },
  secondaryText: { color: colors.primary },
});
