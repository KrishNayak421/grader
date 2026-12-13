import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, FlatList, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { fetchStudents } from "./src/api";
import { API_BASE_URL } from "./src/config";
import { AskScreen } from "./src/AskScreen";
import { DetailScreen } from "./src/DetailScreen";
import { describeFilter, hasFilter } from "./src/format";
import { OverviewCard } from "./src/OverviewCard";
import { Pager, PagerState } from "./src/pager";
import { StudentRowView } from "./src/StudentRowView";
import type { AskAction, Filter, StudentRow } from "./src/types";
import { Button } from "./src/ui";
import { colors } from "./src/theme";

export default function App() {
  const [filter, setFilter] = useState<Filter>({});
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [selected, setSelected] = useState<{ id: number; name: string } | null>(null);
  const [overviewKey, setOverviewKey] = useState(0);
  const [showAsk, setShowAsk] = useState(false);

  const [state, setState] = useState<PagerState | null>(null);
  const pagerRef = useRef<Pager | null>(null);
  if (!pagerRef.current) pagerRef.current = new Pager(fetchStudents, setState);
  const pager = pagerRef.current;
  useEffect(() => () => pager.dispose(), [pager]);

  // Server-side filtering: any filter change is a fresh load of page 1.
  const filterKey = JSON.stringify(filter);
  useEffect(() => { setExpandedId(null); pager.load(filter); }, [filterKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounce the name search into the filter.
  useEffect(() => {
    const t = setTimeout(() => {
      setFilter((f) => ((f.q ?? "") === search.trim() ? f : { ...f, q: search.trim() || undefined }));
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  // Android back button closes the detail screen.
  useEffect(() => {
    if (!selected) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { setSelected(null); return true; });
    return () => sub.remove();
  }, [selected]);

  const toggle = useCallback((id: number) => setExpandedId((c) => (c === id ? null : id)), []);
  const open = useCallback((s: StudentRow) => setSelected({ id: s.id, name: s.name }), []);
  const onRefresh = useCallback(() => { pager.refresh(); setOverviewKey((k) => k + 1); }, [pager]);
  const applyAction = useCallback((a: AskAction) => {
    setShowAsk(false);
    if (a.type === "showGradebook") { setSearch(a.filter.q ?? ""); setFilter(a.filter); }
    else setSelected({ id: a.studentId, name: a.name });
  }, []);
  const clearFilters = useCallback(() => { setSearch(""); setFilter({}); }, []);
  const toggleBelow = useCallback(() => setFilter((f) => ({ ...f, below: f.below === 60 ? undefined : 60 })), []);

  const header = useMemo(
    () => (
      <View>
        <OverviewCard refreshKey={overviewKey} />
        <View style={styles.filters}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search students by name"
            accessibilityLabel="Search students by name"
            style={styles.input}
            autoCorrect={false}
            returnKeyType="search"
          />
          <View style={styles.chips}>
            <Button label={filter.below === 60 ? "✓ Below 60%" : "Below 60%"} onPress={toggleBelow} secondary />
            {hasFilter(filter) && <Button label="Clear filters" onPress={clearFilters} secondary />}
          </View>
          {hasFilter(filter) && (
            <Text style={styles.active} accessibilityLiveRegion="polite">Showing: {describeFilter(filter).join(" · ")}</Text>
          )}
        </View>
      </View>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [overviewKey, search, filterKey, toggleBelow, clearFilters]
  );

  const s = state;
  const footer = !s ? undefined : (
    <View style={styles.footer}>
      {s.loadingMore && <ActivityIndicator accessibilityLabel="Loading more students" />}
      {s.moreError && (
        <View style={{ gap: 8, alignItems: "center" }}>
          <Text style={styles.error}>Couldn't load more students: {s.moreError}</Text>
          <Button label="Retry loading more" onPress={() => pager.retryMore()} />
        </View>
      )}
      {s.phase === "ready" && s.nextPage === null && s.students.length > 0 && (
        <Text style={styles.hint}>All {s.total} matching students shown.</Text>
      )}
    </View>
  );

  const empty = !s || s.phase === "loading" ? (
    <ActivityIndicator size="large" style={{ margin: 24 }} accessibilityLabel="Loading students" />
  ) : s.phase === "error" ? (
    <View style={styles.center}>
      <Text style={styles.error}>Couldn't load students: {s.error}</Text>
      <Text style={styles.hint}>API: {API_BASE_URL}</Text>
      <Button label="Retry" onPress={() => pager.load()} />
    </View>
  ) : (
    <Text style={[styles.hint, { margin: 24 }]}>No students match these filters.</Text>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        {/* Ask stays mounted (hidden) so the chat and any draft survive navigation. */}
        <View style={{ flex: 1, display: showAsk && !selected ? "flex" : "none" }}>
          <AskScreen onAction={applyAction} onClose={() => setShowAsk(false)} />
        </View>
        {selected ? (
          <DetailScreen key={selected.id} id={selected.id} name={selected.name} onBack={() => setSelected(null)} />
        ) : (
          <View style={{ flex: 1, display: showAsk ? "none" : "flex" }}>
            <View style={styles.titleRow}>
              <Text style={styles.title} accessibilityRole="header">Gradebook</Text>
              <Button label="Ask the Class" onPress={() => setShowAsk(true)} />
            </View>
            {s?.refreshNotice && (
              <Text style={styles.notice} accessibilityLiveRegion="polite">{s.refreshNotice}</Text>
            )}
            <FlatList
              data={s?.phase === "ready" ? s.students : []}
              keyExtractor={(x) => String(x.id)}
              renderItem={({ item }) => <StudentRowView student={item} expanded={item.id === expandedId} onToggle={toggle} onOpen={open} />}
              extraData={expandedId}
              ListHeaderComponent={header}
              ListEmptyComponent={empty}
              ListFooterComponent={footer}
              onEndReached={() => pager.loadMore()}
              onEndReachedThreshold={0.4}
              keyboardShouldPersistTaps="handled"
              refreshControl={<RefreshControl refreshing={!!s?.refreshing} onRefresh={onRefresh} />}
              contentContainerStyle={{ paddingBottom: 24 }}
            />
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", paddingRight: 12 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text, paddingHorizontal: 16, paddingVertical: 10 },
  center: { padding: 24, alignItems: "center", gap: 10 },
  error: { fontSize: 16, color: colors.danger, textAlign: "center" },
  hint: { fontSize: 14, color: colors.muted, textAlign: "center" },
  notice: { backgroundColor: colors.noticeBg, color: colors.noticeText, fontSize: 15, paddingHorizontal: 14, paddingVertical: 8, marginHorizontal: 12, borderRadius: 8 },
  filters: { paddingHorizontal: 12, paddingVertical: 6, gap: 8 },
  input: { minHeight: 48, borderWidth: 1, borderColor: "#9ca3af", borderRadius: 10, paddingHorizontal: 12, fontSize: 16, backgroundColor: colors.card },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  active: { fontSize: 14, color: "#1f2937", fontWeight: "600" },
  footer: { padding: 16, alignItems: "center", gap: 8 },
});
