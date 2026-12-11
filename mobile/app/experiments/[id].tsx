import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  BookOpen,
  CheckSquare,
  Clock,
  ListChecks,
  PlayCircle,
  ShieldAlert,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../src/components/ui/Button';
import { Card, CardHeader } from '../../src/components/ui/Card';
import { ErrorState, LoadingState } from '../../src/components/ui/StateNotice';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { ApiClientError } from '../../src/services/apiClient';
import { fetchStudentExperimentById } from '../../src/services/student.service';
import { COLORS, RADIUS, SPACING } from '../../src/theme/tokens';
import { ExperimentRecord } from '../../src/types/api';

export default function ExperimentDetailsScreen() {
  const { id, assignmentId } = useLocalSearchParams<{ id: string; assignmentId?: string }>();
  const router = useRouter();

  const [experiment, setExperiment] = useState<ExperimentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const exp = await fetchStudentExperimentById(id);
      setExperiment(exp);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load experiment details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  if (loading) {
    return (
      <View style={styles.padded}>
        <LoadingState label="Loading experiment details..." />
      </View>
    );
  }

  if (error || !experiment) {
    return (
      <View style={styles.padded}>
        <ErrorState
          message={error || 'Experiment not found.'}
          onRetry={() => void loadDetails()}
        />
      </View>
    );
  }

  const playerRoute = assignmentId
    ? `/player/${experiment._id}?assignmentId=${assignmentId}`
    : `/player/${experiment._id}`;

  return (
    <SafeAreaView edges={['bottom']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.headerCard}>
          <View style={styles.badgeRow}>
            <StatusBadge tone="neutral" label={experiment.subject} />
            <StatusBadge tone="neutral" label={experiment.topic || 'General'} />
            <StatusBadge tone="healthy" label={experiment.difficulty} />
          </View>
          <Text style={styles.title}>{experiment.title}</Text>
          <Text style={styles.summary}>{experiment.summary}</Text>
          <View style={styles.metaRow}>
            <Clock size={15} color={COLORS.primary} />
            <Text style={styles.metaText}>
              Estimated time: {experiment.estimatedDurationMinutes} mins ·{' '}
              {experiment.gradeLevels.join(', ')}
            </Text>
          </View>
        </Card>

        {/* Learning Objectives & Prerequisites */}
        <Card>
          <CardHeader
            title="Learning Objectives"
            right={<CheckSquare size={18} color={COLORS.emerald} />}
          />
          {experiment.learningObjectives.length === 0 ? (
            <Text style={styles.bodyText}>No specific learning objectives listed.</Text>
          ) : (
            <View style={styles.bulletList}>
              {experiment.learningObjectives.map((obj, idx) => (
                <Text key={idx} style={styles.bulletText}>{`• ${obj}`}</Text>
              ))}
            </View>
          )}

          {experiment.prerequisites && experiment.prerequisites.length > 0 ? (
            <View style={styles.prereqBox}>
              <Text style={styles.subHeading}>PREREQUISITES</Text>
              {experiment.prerequisites.map((pre, idx) => (
                <Text key={idx} style={styles.bulletText}>{`• ${pre}`}</Text>
              ))}
            </View>
          ) : null}
        </Card>

        {/* Safety Instructions */}
        <Card style={styles.safetyCard}>
          <CardHeader
            title="Laboratory Safety Instructions"
            right={<ShieldAlert size={18} color={COLORS.amber} />}
          />
          {experiment.safetyInstructions.length === 0 ? (
            <Text style={styles.bodyText}>Follow standard secondary laboratory practices.</Text>
          ) : (
            <View style={styles.bulletList}>
              {experiment.safetyInstructions.map((rule, idx) => (
                <Text key={idx} style={styles.safetyText}>{`• ${rule}`}</Text>
              ))}
            </View>
          )}
        </Card>

        {/* Theory & Background */}
        <Card>
          <CardHeader
            title="Theory & Scientific Background"
            right={<BookOpen size={18} color={COLORS.primary} />}
          />
          <Text style={styles.bodyText}>{experiment.theory || experiment.description}</Text>
        </Card>

        {/* Procedure Steps */}
        <Card>
          <CardHeader
            title="Step-by-Step Instructions"
            right={<ListChecks size={18} color={COLORS.indigo} />}
          />
          {experiment.procedureSteps.length === 0 ? (
            <Text style={styles.bodyText}>Follow on-screen interactive controls inside the lab.</Text>
          ) : (
            <View style={styles.bulletList}>
              {experiment.procedureSteps.map((step, idx) => (
                <Text key={idx} style={styles.bulletText}>{`${idx + 1}. ${step}`}</Text>
              ))}
            </View>
          )}
        </Card>
      </ScrollView>

      <View style={styles.stickyFooter}>
        <Button
          title="Start Interactive Experiment"
          icon={<PlayCircle size={18} color="#ffffff" />}
          onPress={() => router.push(playerRoute)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  padded: { flex: 1, padding: SPACING.lg, backgroundColor: COLORS.bg },
  content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 24 },
  headerCard: { gap: SPACING.sm },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  title: { fontSize: 19, fontWeight: '800', color: COLORS.text },
  summary: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  metaText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  bulletList: { gap: 6 },
  bulletText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  bodyText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  prereqBox: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 4,
  },
  subHeading: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  safetyCard: { backgroundColor: COLORS.amberSoft, borderColor: COLORS.amberBorder },
  safetyText: { fontSize: 13, color: COLORS.amberText, lineHeight: 20 },
  stickyFooter: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.md,
  },
});
