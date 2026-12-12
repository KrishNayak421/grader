import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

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
  button: { minHeight: 48, minWidth: 96, paddingHorizontal: 18, paddingVertical: 10, justifyContent: "center", alignItems: "center", backgroundColor: "#1d4ed8", borderRadius: 10, borderWidth: 2, borderColor: "#1d4ed8" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700", textAlign: "center" },
  secondary: { backgroundColor: "#fff" },
  secondaryText: { color: "#1d4ed8" },
});
