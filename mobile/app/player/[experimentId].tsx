import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CheckCircle2, Plus, RotateCcw, Save, Send, Trash2 } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CapturedMeasurement,
  NativeSimulationPlayer,
} from '../../src/components/simulations/NativeSimulationPlayer';
import { Button } from '../../src/components/ui/Button';
import { Card, CardHeader } from '../../src/components/ui/Card';
import { ErrorState, LoadingState, OfflineBanner } from '../../src/components/ui/StateNotice';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { useNetworkStatus } from '../../src/hooks/useNetworkStatus';
import { ApiClientError } from '../../src/services/apiClient';
import {
  fetchStudentAssignmentById,
  fetchStudentExperimentById,
  restartStudentSubmission,
  saveStudentSubmissionDraft,
  startStudentExperimentSession,
  submitStudentExperimentResults,
} from '../../src/services/student.service';
import { COLORS, RADIUS, SPACING } from '../../src/theme/tokens';
import { ExperimentRecord, StudentSubmissionRecord } from '../../src/types/api';

function formatElapsedTimestamp(startedAtMs: number): string {
  const totalSec = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `00:${mins}:${secs}`;
}

export default function MobilePlayerScreen() {
  const { experimentId, assignmentId } = useLocalSearchParams<{
    experimentId: string;
    assignmentId?: string;
  }>();
  const router = useRouter();

  const [experiment, setExperiment] = useState<ExperimentRecord | null>(null);
  const [assignmentTitle, setAssignmentTitle] = useState<string | null>(null);
  const [assignmentInstructions, setAssignmentInstructions] = useState<string | null>(null);
  const [submission, setSubmission] = useState<StudentSubmissionRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isOffline } = useNetworkStatus();
  const [banner, setBanner] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);

  const [activeTab, setActiveTab] = useState<'observations' | 'submit' | 'guide'>('observations');
  const [observations, setObservations] = useState<
    Array<{ timestamp: string; note: string; metric?: string }>
  >([]);
  const [measurements, setMeasurements] = useState<
    Array<{
      trialIndex: number;
      inputs: Record<string, unknown>;
      outputs: Record<string, unknown>;
    }>
  >([]);
  const [answers, setAnswers] = useState<Array<{ question: string; answer: string }>>([]);
  const [conclusion, setConclusion] = useState('');
  const [newObsNote, setNewObsNote] = useState('');
  const [resetSignal, setResetSignal] = useState(0);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const localDraftKey = `vsl_draft_${experimentId}_${assignmentId || 'self'}`;

  const initSession = useCallback(async () => {
    if (!experimentId) return;
    setLoading(true);
    setError(null);
    try {
      const exp = await fetchStudentExperimentById(experimentId);
      setExperiment(exp);

      if (assignmentId) {
        const assign = await fetchStudentAssignmentById(assignmentId);
        setAssignmentTitle(assign.title);
        setAssignmentInstructions(assign.instructions ?? null);
      }

      const session = await startStudentExperimentSession({
        experimentId,
        assignmentId: assignmentId || null,
      });
      setSubmission(session);

      // Restore offline local draft if submission is still in_progress and local backup has more entries
      const cachedRaw = await AsyncStorage.getItem(localDraftKey);
      const cached = cachedRaw
        ? (JSON.parse(cachedRaw) as {
            observations?: typeof observations;
            measurements?: typeof measurements;
            answers?: typeof answers;
            conclusion?: string;
          })
        : null;

      if (
        session.status === 'in_progress' &&
        cached &&
        (cached.observations?.length ?? 0) > (session.observations?.length ?? 0)
      ) {
        setObservations(cached.observations ?? []);
        setMeasurements(cached.measurements ?? []);
        setAnswers(
          cached.answers ??
            (exp.questions ?? []).map((q) => ({ question: q.prompt, answer: '' }))
        );
        setConclusion(cached.conclusion ?? '');
        setBanner({ tone: 'info', text: 'Restored unsaved local offline observations.' });
      } else {
        setObservations(session.observations ?? []);
        setMeasurements(session.measurements ?? []);
        setAnswers(
          session.answers && session.answers.length > 0
            ? session.answers
            : (exp.questions ?? []).map((q) => ({ question: q.prompt, answer: '' }))
        );
        setConclusion(session.conclusion ?? '');
      }

      startedAtRef.current = Date.now();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to start experiment session.'
      );
    } finally {
      setLoading(false);
    }
  }, [experimentId, assignmentId, localDraftKey]);

  useEffect(() => {
    void initSession();
  }, [initSession]);

  // Persist local AsyncStorage backup whenever notebook edits happen while in progress
  useEffect(() => {
    if (!submission || submission.status !== 'in_progress') return;
    void AsyncStorage.setItem(
      localDraftKey,
      JSON.stringify({ observations, measurements, answers, conclusion })
    );
  }, [submission, localDraftKey, observations, measurements, answers, conclusion]);

  const isLocked = Boolean(submission && submission.status !== 'in_progress');

  function handleCaptureMeasurement(measurement: CapturedMeasurement) {
    if (isLocked) return;
    const trialIndex = measurements.length + 1;
    setMeasurements((prev) => [
      ...prev,
      { trialIndex, inputs: measurement.inputs, outputs: measurement.outputs },
    ]);
    setObservations((prev) => [
      ...prev,
      {
        timestamp: formatElapsedTimestamp(startedAtRef.current),
        note: `Trial #${trialIndex}: ${measurement.summaryNote}`,
        metric: `Trial ${trialIndex}`,
      },
    ]);
    setBanner({ tone: 'info', text: `Captured Trial #${trialIndex} into your notebook.` });
  }

  function handleAddManualObservation() {
    const trimmed = newObsNote.trim();
    if (!trimmed || isLocked) return;
    setObservations((prev) => [
      ...prev,
      { timestamp: formatElapsedTimestamp(startedAtRef.current), note: trimmed },
    ]);
    setNewObsNote('');
  }

  async function handleSaveDraft() {
    if (!submission || isLocked) return;
    setSavingDraft(true);
    setBanner(null);
    try {
      const elapsedMins = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 60000));
      const updated = await saveStudentSubmissionDraft(submission._id, {
        observations,
        measurements,
        answers,
        conclusion,
        durationMinutes: elapsedMins,
      });
      setSubmission(updated);
      setBanner({ tone: 'info', text: 'Draft synced to your lab notebook.' });
    } catch (err) {
      setBanner({
        tone: 'error',
        text: err instanceof ApiClientError ? err.message : 'Saved locally; sync failed while offline.',
      });
    } finally {
      setSavingDraft(false);
    }
  }

  function promptRestart() {
    if (!submission || isLocked) return;
    Alert.alert(
      'Restart Experiment?',
      'This clears your recorded measurements and observations for this run.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restart',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                const updated = await restartStudentSubmission(submission._id);
                setSubmission(updated);
                setObservations([]);
                setMeasurements([]);
                await AsyncStorage.removeItem(localDraftKey);
                startedAtRef.current = Date.now();
                setResetSignal((n) => n + 1);
                setBanner({ tone: 'info', text: 'Experiment restarted cleanly.' });
              } catch (err) {
                setBanner({
                  tone: 'error',
                  text: err instanceof ApiClientError ? err.message : 'Unable to restart session.',
                });
              }
            })();
          },
        },
      ]
    );
  }

  function promptSubmit() {
    if (!submission || isLocked) return;
    if (observations.length === 0) {
      setBanner({
        tone: 'error',
        text: 'Record at least one observation before submitting your experiment.',
      });
      return;
    }
    if (conclusion.trim().length < 10) {
      setBanner({
        tone: 'error',
        text: 'Write a brief conclusion (at least 10 characters) before submitting.',
      });
      return;
    }

    Alert.alert(
      'Submit Experiment Results?',
      'Once submitted, observations and answers are locked for teacher review.',
      [
        { text: 'Review Draft', style: 'cancel' },
        {
          text: 'Submit Final Report',
          onPress: () => {
            void (async () => {
              setSubmitting(true);
              setBanner(null);
              try {
                const elapsedMins = Math.max(
                  1,
                  Math.round((Date.now() - startedAtRef.current) / 60000)
                );
                const submitted = await submitStudentExperimentResults(submission._id, {
                  observations,
                  measurements,
                  answers,
                  conclusion: conclusion.trim(),
                  durationMinutes: elapsedMins,
                });
                setSubmission(submitted);
                await AsyncStorage.removeItem(localDraftKey);
                router.replace('/(tabs)/progress');
              } catch (err) {
                setBanner({
                  tone: 'error',
                  text: err instanceof ApiClientError ? err.message : 'Submission failed.',
                });
              } finally {
                setSubmitting(false);
              }
            })();
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View style={styles.padded}>
        <LoadingState label="Initializing virtual laboratory..." />
      </View>
    );
  }

  if (error || !experiment || !submission) {
    return (
      <View style={styles.padded}>
        <ErrorState
          message={error || 'Experiment session could not be initialized.'}
          onRetry={() => void initSession()}
        />
      </View>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <OfflineBanner visible={isOffline} />

          {/* Header Summary */}
          <View style={styles.topHeader}>
            <View style={styles.titleBlock}>
              <Text style={styles.title}>{experiment.title}</Text>
              <Text style={styles.subtitle}>
                {assignmentTitle ? `Assignment: ${assignmentTitle}` : `${experiment.subject.toUpperCase()} · Self-Guided`}
              </Text>
            </View>
            <StatusBadge
              tone={isLocked ? 'healthy' : 'warning'}
              label={isLocked ? submission.status : 'In Progress'}
            />
          </View>

          {isLocked ? (
            <View style={styles.lockedBanner}>
              <CheckCircle2 size={16} color={COLORS.emeraldText} />
              <Text style={styles.lockedText}>
                Submitted ({submission.status}). You can continue exploring the simulation; notebook entries are locked.
              </Text>
            </View>
          ) : null}

          {banner ? (
            <View
              style={[
                styles.banner,
                banner.tone === 'error' ? styles.bannerError : styles.bannerInfo,
              ]}
            >
              <Text
                style={banner.tone === 'error' ? styles.bannerTextErr : styles.bannerTextInfo}
              >
                {banner.text}
              </Text>
            </View>
          ) : null}

          {assignmentInstructions ? (
            <View style={styles.instrBox}>
              <Text style={styles.instrText}>
                <Text style={styles.bold}>Teacher Instructions: </Text>
                {assignmentInstructions}
              </Text>
            </View>
          ) : null}

          {!isLocked ? (
            <View style={styles.sessionBar}>
              <Button
                title="Restart Run"
                size="sm"
                variant="outline"
                icon={<RotateCcw size={14} color={COLORS.text} />}
                onPress={promptRestart}
              />
              <Button
                title={savingDraft ? 'Saving...' : 'Save Draft'}
                size="sm"
                variant="secondary"
                loading={savingDraft}
                icon={<Save size={14} color={COLORS.primaryDark} />}
                onPress={() => void handleSaveDraft()}
              />
            </View>
          ) : null}

          {/* Interactive Simulation */}
          <Card>
            <CardHeader title="Interactive Laboratory Bench" />
            <NativeSimulationPlayer
              experiment={experiment}
              onCaptureMeasurement={handleCaptureMeasurement}
              resetSignal={resetSignal}
            />
          </Card>

          {/* Lab Notebook Tabs */}
          <Card>
            <View style={styles.notebookTabs}>
              {[
                { key: 'observations' as const, label: `Observations (${observations.length})` },
                { key: 'submit' as const, label: 'Questions & Submit' },
                { key: 'guide' as const, label: 'Lab Guide' },
              ].map((t) => {
                const active = activeTab === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setActiveTab(t.key)}
                    style={[styles.nbTab, active && styles.nbTabActive]}
                  >
                    <Text style={[styles.nbTabText, active && styles.nbTabTextActive]}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {activeTab === 'observations' ? (
              <View style={styles.tabBody}>
                {!isLocked ? (
                  <View style={styles.obsInputRow}>
                    <TextInput
                      value={newObsNote}
                      onChangeText={setNewObsNote}
                      placeholder="Add manual observation note..."
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.obsInput}
                    />
                    <Button
                      title="Add"
                      size="sm"
                      icon={<Plus size={14} color="#ffffff" />}
                      onPress={handleAddManualObservation}
                    />
                  </View>
                ) : null}

                {observations.length === 0 ? (
                  <Text style={styles.mutedNote}>
                    Tap &quot;Record Observation&quot; on the bench above or add notes manually.
                  </Text>
                ) : (
                  observations.map((obs, idx) => (
                    <View key={idx} style={styles.obsItem}>
                      <View style={styles.obsLeft}>
                        <Text style={styles.obsTime}>{obs.timestamp}</Text>
                        <Text style={styles.obsText}>{obs.note}</Text>
                      </View>
                      {!isLocked ? (
                        <Pressable
                          onPress={() =>
                            setObservations((prev) => prev.filter((_, i) => i !== idx))
                          }
                          accessibilityLabel="Delete observation"
                        >
                          <Trash2 size={15} color={COLORS.rose} />
                        </Pressable>
                      ) : null}
                    </View>
                  ))
                )}
              </View>
            ) : null}

            {activeTab === 'submit' ? (
              <View style={styles.tabBody}>
                {answers.map((ans, idx) => (
                  <View key={idx} style={styles.qBox}>
                    <Text style={styles.qPrompt}>{`${idx + 1}. ${ans.question}`}</Text>
                    <TextInput
                      value={ans.answer}
                      editable={!isLocked}
                      multiline
                      onChangeText={(txt) =>
                        setAnswers((prev) =>
                          prev.map((a, i) => (i === idx ? { ...a, answer: txt } : a))
                        )
                      }
                      placeholder="Write your answer..."
                      placeholderTextColor={COLORS.textMuted}
                      style={styles.textArea}
                    />
                  </View>
                ))}

                <View style={styles.qBox}>
                  <Text style={styles.qPrompt}>Experiment Conclusion (min 10 characters)</Text>
                  <TextInput
                    value={conclusion}
                    editable={!isLocked}
                    multiline
                    onChangeText={setConclusion}
                    placeholder="Summarize what your recorded data demonstrated..."
                    placeholderTextColor={COLORS.textMuted}
                    style={[styles.textArea, styles.conclusionArea]}
                  />
                </View>

                {!isLocked ? (
                  <Button
                    title={submitting ? 'Submitting...' : 'Submit Lab Report'}
                    loading={submitting}
                    icon={<Send size={15} color="#ffffff" />}
                    onPress={promptSubmit}
                  />
                ) : null}
              </View>
            ) : null}

            {activeTab === 'guide' ? (
              <View style={styles.tabBody}>
                <Text style={styles.guideHeading}>PROCEDURE</Text>
                {experiment.procedureSteps.map((step, i) => (
                  <Text key={i} style={styles.guideStep}>{`${i + 1}. ${step}`}</Text>
                ))}
                <Text style={[styles.guideHeading, { marginTop: SPACING.md }]}>SAFETY RULES</Text>
                {experiment.safetyInstructions.map((rule, i) => (
                  <Text key={i} style={styles.guideStep}>{`• ${rule}`}</Text>
                ))}
              </View>
            ) : null}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  padded: { flex: 1, padding: SPACING.lg, backgroundColor: COLORS.bg },
  content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 36 },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  titleBlock: { flex: 1 },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  lockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    padding: SPACING.md,
  },
  lockedText: { flex: 1, fontSize: 12, color: COLORS.emeraldText },
  banner: { borderRadius: RADIUS.sm, borderWidth: 1, padding: SPACING.md },
  bannerInfo: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primaryBorder },
  bannerError: { backgroundColor: COLORS.roseSoft, borderColor: COLORS.roseBorder },
  bannerTextInfo: { fontSize: 12, fontWeight: '600', color: COLORS.primaryDark },
  bannerTextErr: { fontSize: 12, fontWeight: '600', color: COLORS.roseText },
  instrBox: {
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.indigoSoft,
    borderWidth: 1,
    borderColor: COLORS.indigoBorder,
    padding: SPACING.md,
  },
  instrText: { fontSize: 12, color: COLORS.text },
  bold: { fontWeight: '700' },
  sessionBar: { flexDirection: 'row', gap: SPACING.sm, justifyContent: 'flex-end' },
  notebookTabs: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SPACING.sm,
  },
  nbTab: {
    flex: 1,
    borderRadius: RADIUS.sm,
    paddingVertical: 8,
    paddingHorizontal: 6,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
  },
  nbTabActive: { backgroundColor: COLORS.primary },
  nbTabText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },
  nbTabTextActive: { color: '#ffffff' },
  tabBody: { gap: SPACING.md },
  obsInputRow: { flexDirection: 'row', gap: SPACING.sm },
  obsInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    minHeight: 38,
    fontSize: 13,
    color: COLORS.text,
  },
  mutedNote: { fontSize: 12, color: COLORS.textMuted },
  obsItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  obsLeft: { flex: 1, gap: 2 },
  obsTime: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted },
  obsText: { fontSize: 12, color: COLORS.text },
  qBox: { gap: 6 },
  qPrompt: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  textArea: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    minHeight: 72,
    textAlignVertical: 'top',
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: COLORS.surface,
  },
  conclusionArea: { minHeight: 96 },
  guideHeading: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  guideStep: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 19 },
});
