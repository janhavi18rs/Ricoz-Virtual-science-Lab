import { useRouter } from 'expo-router';
import { CheckCircle2, Clock, FlaskConical, PlayCircle } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../src/components/ui/Button';
import { Card, CardHeader } from '../../src/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '../../src/components/ui/StatusBadge';
import { useAuth } from '../../src/hooks/useAuth';
import { ApiClientError } from '../../src/services/apiClient';
import { fetchStudentDashboard } from '../../src/services/student.service';
import { COLORS, RADIUS, SPACING } from '../../src/theme/tokens';
import { StudentDashboardData } from '../../src/types/api';
import { formatShortDate } from '../../src/utils/roleRoutes';

function stateTone(state: string, overdue: boolean): StatusTone {
  if (overdue) return 'error';
  if (state === 'reviewed' || state === 'graded') return 'healthy';
  if (state === 'submitted' || state === 'completed' || state === 'in_progress') {
    return 'warning';
  }
  return 'neutral';
}

export default function StudentHomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentDashboard();
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load your student dashboard.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <View style={styles.padded}>
        <LoadingState label="Loading your virtual lab workspace..." />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.padded}>
        <ErrorState message={error} onRetry={() => void loadDashboard()} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadDashboard(true)}
          tintColor={COLORS.primary}
        />
      }
    >
      {/* Welcome Banner */}
      <View style={styles.welcomeCard}>
        <Text style={styles.welcomeTitle}>Welcome back, {user?.firstName ?? 'Student'}!</Text>
        <Text style={styles.welcomeSub}>
          {user?.school?.name || 'Virtual Science Lab'}
          {user?.gradeOrSubject ? ` · ${user.gradeOrSubject}` : ''}
        </Text>
        <Button
          title="Explore Experiment Catalogue"
          size="sm"
          variant="secondary"
          icon={<FlaskConical size={14} color={COLORS.primaryDark} />}
          onPress={() => router.push('/(tabs)/experiments')}
          style={styles.exploreBtn}
        />
      </View>

      {!data ? (
        <EmptyState title="No dashboard data" description="Pull down to refresh your workspace." />
      ) : (
        <>
          {/* Learning Progress */}
          <Card>
            <CardHeader
              title="Learning Progress"
              subtitle={`${data.totals.reviewedExperiments} reviewed · ${data.totals.enrolledClasses} classes`}
              right={
                <Text style={styles.progressPct}>{data.totals.completionRate}%</Text>
              }
            />
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${data.totals.completionRate}%` }]}
              />
            </View>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiItem}>
                <Text style={styles.kpiValue}>{data.totals.assignedExperiments}</Text>
                <Text style={styles.kpiLabel}>Assigned</Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={[styles.kpiValue, { color: COLORS.amber }]}>
                  {data.totals.pendingActivities}
                </Text>
                <Text style={styles.kpiLabel}>Pending</Text>
              </View>
              <View style={styles.kpiItem}>
                <Text style={[styles.kpiValue, { color: COLORS.emerald }]}>
                  {data.totals.completedExperiments}
                </Text>
                <Text style={styles.kpiLabel}>Completed</Text>
              </View>
            </View>
          </Card>

          {/* Pending Assignments */}
          <Card>
            <CardHeader
              title={`Pending Activities (${data.pendingActivities.length})`}
              subtitle="Continue in-progress labs or start new assignments"
            />
            {data.pendingActivities.length === 0 ? (
              <View style={styles.mutedBox}>
                <Text style={styles.mutedText}>
                  No pending assignments! Browse the Labs tab to practice any published experiment.
                </Text>
              </View>
            ) : (
              <View style={styles.listGap}>
                {data.pendingActivities.map((item) => (
                  <View key={item.assignmentId} style={styles.assignmentRow}>
                    <View style={styles.rowHeader}>
                      <Text style={styles.rowTitle}>{item.title}</Text>
                      <StatusBadge
                        tone={stateTone(item.progressState, item.isOverdue)}
                        label={item.isOverdue ? 'Overdue' : item.progressState.replace('_', ' ')}
                      />
                    </View>
                    <Text style={styles.rowMeta}>
                      {item.classInfo?.name ?? 'Class'} · {item.experiment?.title ?? 'Experiment'}
                      {item.dueDate ? ` · Due ${formatShortDate(item.dueDate)}` : ''}
                    </Text>
                    {item.experiment?._id ? (
                      <Button
                        title={item.progressState === 'in_progress' ? 'Continue Lab' : 'Start Lab'}
                        size="sm"
                        icon={<PlayCircle size={14} color="#ffffff" />}
                        onPress={() =>
                          router.push(
                            `/player/${item.experiment!._id}?assignmentId=${item.assignmentId}`
                          )
                        }
                      />
                    ) : null}
                  </View>
                ))}
              </View>
            )}
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader
              title="Recent Lab Activity"
              subtitle="Latest saved drafts, submissions, and teacher reviews"
            />
            {data.recentActivity.length === 0 ? (
              <View style={styles.mutedBox}>
                <Text style={styles.mutedText}>
                  No lab sessions yet. Start an experiment to capture observations.
                </Text>
              </View>
            ) : (
              <View style={styles.listGap}>
                {data.recentActivity.map((act) => (
                  <View key={act._id} style={styles.activityRow}>
                    <View style={styles.activityLeft}>
                      {act.status === 'reviewed' || act.status === 'graded' ? (
                        <CheckCircle2 size={18} color={COLORS.emerald} />
                      ) : (
                        <Clock size={18} color={COLORS.amber} />
                      )}
                      <View style={styles.activityInfo}>
                        <Text style={styles.rowTitle}>
                          {act.experimentId?.title ?? 'Virtual Experiment'}
                        </Text>
                        <Text style={styles.rowMeta}>
                          {act.subject} · Updated {formatShortDate(act.updatedAt)}
                        </Text>
                      </View>
                    </View>
                    <StatusBadge
                      tone={stateTone(act.status, false)}
                      label={act.status.replace('_', ' ')}
                    />
                  </View>
                ))}
              </View>
            )}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: 32 },
  padded: { flex: 1, padding: SPACING.lg, backgroundColor: COLORS.bg },
  welcomeCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
    gap: SPACING.xs,
  },
  welcomeTitle: { fontSize: 19, fontWeight: '800', color: '#ffffff' },
  welcomeSub: { fontSize: 12, color: '#e0f2fe', marginBottom: SPACING.sm },
  exploreBtn: { alignSelf: 'flex-start' },
  progressPct: { fontSize: 18, fontWeight: '800', color: COLORS.primaryDark },
  progressTrack: {
    height: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
  },
  kpiGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  kpiItem: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  kpiValue: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  kpiLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  mutedBox: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
  },
  mutedText: { fontSize: 12, color: COLORS.textMuted },
  listGap: { gap: SPACING.md },
  assignmentRow: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    gap: SPACING.xs,
    backgroundColor: COLORS.bg,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  rowTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, flex: 1 },
  rowMeta: { fontSize: 12, color: COLORS.textMuted },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceMuted,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  activityLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flex: 1 },
  activityInfo: { flex: 1 },
});
