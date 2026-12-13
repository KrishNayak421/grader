import React, { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { AskError, postAsk } from "./api";
import type { AskAction, AskResponse } from "./types";
import { Button } from "./ui";
import { colors } from "./theme";

interface Msg { id: number; role: "user" | "assistant"; text: string; res?: AskResponse }

const EXAMPLES = ["Who missed Quiz 5?", "Show students below 60%", "How is the class doing?"];

export function AskScreen({ onAction, onClose }: { onAction: (a: AskAction) => void; onClose: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ text: string; setup: boolean } | null>(null);
  const nextId = useRef(1);

  const send = useCallback(async (override?: string) => {
    const text = (override ?? draft).trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await postAsk(text);
      // Only on success: log the exchange and clear the draft. On failure the draft stays as typed.
      setMessages((m) => [...m, { id: nextId.current++, role: "user", text }, { id: nextId.current++, role: "assistant", text: res.reply, res }]);
      if (override === undefined || override === draft.trim()) setDraft("");
    } catch (e) {
      const err = e as AskError;
      setError({ text: err.message, setup: err.code === "GEMINI_NOT_CONFIGURED" });
    } finally {
      setSending(false);
    }
  }, [draft, sending]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.top}>
        <Button label="← Gradebook" onPress={onClose} secondary />
        <Text style={styles.title} accessibilityRole="header">Ask the Class</Text>
      </View>
      <FlatList
        data={messages}
        keyExtractor={(m) => String(m.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 12, gap: 10 }}
        ListEmptyComponent={
          <View style={{ gap: 8 }}>
            <Text style={styles.hint}>Ask about grades, missing work or work awaiting grading. Answers come from the real gradebook; I can't change anything.</Text>
            {EXAMPLES.map((ex) => <Button key={ex} label={ex} onPress={() => setDraft(ex)} secondary />)}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === "user" ? styles.user : styles.bot]} accessible={item.role === "user"} accessibilityLabel={item.role === "user" ? `You asked: ${item.text}` : undefined}>
            <Text style={styles.who}>{item.role === "user" ? "You" : item.res?.refused ? "Can't do that" : "Answer"}</Text>
            <Text style={styles.text}>{item.text}</Text>
            {item.res?.action && <View style={styles.actions}><Button label={item.res.action.label} onPress={() => onAction(item.res!.action!)} /></View>}
            {item.res?.clarification && (
              <View style={styles.actions}>
                {item.res.clarification.candidates.map((c) => (
                  <Button key={c.id} label={`Open ${c.name}`} onPress={() => onAction({ type: "openStudent", studentId: c.id, name: c.name, label: c.name })} secondary />
                ))}
              </View>
            )}
          </View>
        )}
      />
      {error && (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{error.setup ? "Setup needed: " : "Couldn't get an answer: "}{error.text}</Text>
          {!error.setup && <Text style={styles.errorText}>Your question is still in the box.</Text>}
          <Button label="Try again" onPress={() => send()} secondary />
        </View>
      )}
      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Ask a question about the class"
          accessibilityLabel="Question"
          style={styles.input}
          multiline
          maxLength={500}
        />
        {sending ? <ActivityIndicator accessibilityLabel="Waiting for answer" /> : <Button label="Send" onPress={() => send()} />}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, flexWrap: "wrap" },
  title: { fontSize: 22, fontWeight: "800", color: colors.text, flexShrink: 1 },
  hint: { fontSize: 15, color: colors.muted },
  bubble: { borderRadius: 12, padding: 12, borderWidth: 1, gap: 4 },
  user: { backgroundColor: "#dbeafe", borderColor: "#93c5fd", alignSelf: "flex-end", maxWidth: "90%" },
  bot: { backgroundColor: colors.card, borderColor: colors.border, alignSelf: "stretch" },
  who: { fontSize: 13, fontWeight: "700", color: colors.muted },
  text: { fontSize: 16, color: colors.text },
  actions: { marginTop: 6, gap: 6, alignItems: "flex-start" },
  error: { backgroundColor: colors.dangerBg, margin: 12, padding: 12, borderRadius: 10, gap: 8 },
  errorText: { fontSize: 15, color: colors.danger },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
  input: { flex: 1, minHeight: 48, maxHeight: 140, borderWidth: 1, borderColor: "#9ca3af", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16 },
});
