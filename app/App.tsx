import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { fetchStudents } from "./src/api";
import { API_BASE_URL } from "./src/config";
import { StudentRowView } from "./src/StudentRowView";
import { StudentRow } from "./src/types";

// Phase 2: first page only (20 students), expansion uses data already in the list.
export default function App() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStudents((await fetchStudents(1)).students);
    } catch (e: any) {
      setError(e.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = useCallback((id: number) => setExpandedId((cur) => (cur === id ? null : id)), []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        <Text style={styles.title} accessibilityRole="header">Gradebook</Text>
        {loading && <ActivityIndicator size="large" style={styles.center} accessibilityLabel="Loading students" />}
        {error && !loading && (
          <View style={styles.center}>
            <Text style={styles.errorText}>Couldn't load students: {error}</Text>
            <Text style={styles.hint}>API: {API_BASE_URL}</Text>
            <Pressable onPress={load} accessibilityRole="button" style={styles.button}>
              <Text style={styles.buttonText}>Retry</Text>
            </Pressable>
          </View>
        )}
        {!loading && !error && (
          <FlatList
            data={students}
            keyExtractor={(s) => String(s.id)}
            renderItem={({ item }) => <StudentRowView student={item} expanded={item.id === expandedId} onToggle={toggle} />}
            extraData={expandedId}
            contentContainerStyle={{ paddingBottom: 24 }}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f3f4f6" },
  title: { fontSize: 26, fontWeight: "800", color: "#111827", paddingHorizontal: 16, paddingVertical: 10 },
  center: { padding: 24, alignItems: "center", gap: 10 },
  errorText: { fontSize: 16, color: "#991b1b", textAlign: "center" },
  hint: { fontSize: 13, color: "#4b5563", textAlign: "center" },
  button: { minHeight: 48, minWidth: 120, paddingHorizontal: 20, justifyContent: "center", alignItems: "center", backgroundColor: "#1d4ed8", borderRadius: 10 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
