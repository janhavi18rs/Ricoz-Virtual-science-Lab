import DateTimePicker from '@react-native-community/datetimepicker';
import { Award, Calendar, Download, Eye, RotateCcw, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  NativeScoreTrendChart,
  NativeSubjectPerformanceBars,
} from '../../src/components/reports/NativeReportVisuals';
import { Button } from '../../src/components/ui/Button';
import { Card, CardHeader } from '../../src/components/ui/Card';
import { OptionPickerModal } from '../../src/components/ui/OptionPickerModal';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateNotice';
import { StatusBadge, StatusTone } from '../../src/components/ui/StatusBadge';
import { ApiClientError } from '../../src/services/apiClient';
import {
  exportStudentReportCsv,
  fetchStudentReports,
  fetchStudentSubmissionDetails,
} from '../../src/services/student.service';
import { COLORS, RADIUS, SPACING } from '../../src/theme/tokens';
import { LabSubject, StudentReportsData, StudentSubmissionRecord } from '../../src/types/api';
import { formatShortDate } from '../../src/utils/roleRoutes';

function statusTone(status: string): StatusTone {
  if (status === 'reviewed' || status === 'graded') return 'healthy';
  if (status === 'submitted' || status === 'completed' || status === 'in_progress') {
    return 'warning';
  }
  return 'neutral';
}

const SUBJECT_OPTIONS = [
  { label: 'All Subjects', value: '' },
  { label: 'Physics', value: 'physics' },
  { label: 'Chemistry', value: 'chemistry' },
  { label: 'Biology', value: 'biology' },
];

export default function StudentProgressScreen() {
  const [reports, setReports] = useState<StudentReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [classId, setClassId] = useState('');
  const [subject, setSubject] = useState<LabSubject | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [pickerOpen, setPickerOpen] = useState<'class' | 'subject' | null>(null);
  const [dateTarget, setDateTarget] = useState<'start' | 'end' | null>(null);

  const [selectedDetail, setSelectedDetail] = useState<StudentSubmissionRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadReports = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await fetchStudentReports({
          classId: classId || undefined,
          subject,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });
        setReports(res);
      } catch (err) {
        setError(
          err instanceof ApiClientError ? err.message : 'Unable to load progress and feedback.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [classId, subject, startDate, endDate]
  );

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      await exportStudentReportCsv({
        classId: classId || undefined,
        subject,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  }

  async function openSubmission(id: string) {
    setDetailLoading(true);
    try {
      const detail = await fetchStudentSubmissionDetails(id);
      setSelectedDetail(detail);
    } finally {
      setDetailLoading(false);
    }
  }

  if (loading && !reports) {
    return (
      <View style={styles.padded}>
        <LoadingState label="Loading your assessment & progress report..." />
      </View>
    );
  }

  if (error && !reports) {
    return (
      <View style={styles.padded}>
        <ErrorState message={error} onRetry={() => void loadReports()} />
      </View>
    );
  }

  const classOptions = [
    { label: 'All Classes', value: '' },
    ...(reports?.classes.map((c) => ({ label: c.name, value: c._id })) ?? []),
  ];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadReports(true)}
          tintColor={COLORS.primary}
        />
      }
    >
      {/* Filters & Export */}
      <Card>
        <CardHeader title="Filter & Export Reports" />
        <View style={styles.filterGrid}>
          <Pressable onPress={() => setPickerOpen('class')} style={styles.filterChip}>
            <Text style={styles.filterLabel}>
              {classOptions.find((c) => c.value === classId)?.label ?? 'All Classes'}
            </Text>
          </Pressable>
          <Pressable onPress={() => setPickerOpen('subject')} style={styles.filterChip}>
            <Text style={styles.filterLabel}>{subject || 'All Subjects'}</Text>
          </Pressable>
          <Pressable onPress={() => setDateTarget('start')} style={styles.filterChip}>
            <Calendar size={13} color={COLORS.textMuted} />
            <Text style={styles.filterLabel}>{startDate || 'From Date'}</Text>
          </Pressable>
          <Pressable onPress={() => setDateTarget('end')} style={styles.filterChip}>
            <Calendar size={13} color={COLORS.textMuted} />
            <Text style={styles.filterLabel}>{endDate || 'To Date'}</Text>
          </Pressable>
        </View>
        <View style={styles.filterActions}>
          <Button
            title="Reset"
            size="sm"
            variant="outline"
            icon={<RotateCcw size={13} color={COLORS.text} />}
            onPress={() => {
              setClassId('');
              setSubject('');
              setStartDate('');
              setEndDate('');
            }}
          />
          <Button
            title="Export CSV"
            size="sm"
            variant="secondary"
            loading={exporting}
            disabled={Boolean(reports && !reports.allowExportReports)}
            icon={<Download size={13} color={COLORS.primaryDark} />}
            onPress={() => void handleExport()}
          />
        </View>
        {reports && !reports.allowExportReports ? (
          <Text style={styles.policyNote}>
            Report export is currently disabled by your platform administrator.
          </Text>
        ) : null}
      </Card>

      {error ? <ErrorState message={error} onRetry={() => void loadReports()} /> : null}

      {reports ? (
        <>
          {/* KPIs */}
          <View style={styles.kpiGrid}>
            <View style={styles.kpiTile}>
              <Text style={styles.kpiNum}>{reports.overview.completionRate}%</Text>
              <Text style={styles.kpiName}>Completion</Text>
            </View>
            <View style={styles.kpiTile}>
              <Text style={[styles.kpiNum, { color: COLORS.primaryDark }]}>
                {reports.overview.avgScore !== null ? `${reports.overview.avgScore}%` : '—'}
              </Text>
              <Text style={styles.kpiName}>Avg Score</Text>
            </View>
            <View style={styles.kpiTile}>
              <Text style={[styles.kpiNum, { color: COLORS.emerald }]}>
                {reports.overview.reviewedRuns}
              </Text>
              <Text style={styles.kpiName}>Reviewed</Text>
            </View>
            <View style={styles.kpiTile}>
              <Text style={styles.kpiNum}>{reports.overview.totalDurationMinutes}m</Text>
              <Text style={styles.kpiName}>Lab Time</Text>
            </View>
          </View>

          <Card>
            <CardHeader title="Assessment Score Trend" />
            <NativeScoreTrendChart data={reports.scoreTrend} />
          </Card>

          <Card>
            <CardHeader title="Progress & Scores by Subject" />
            <NativeSubjectPerformanceBars items={reports.subjectBreakdown} />
          </Card>

          {/* Submission History */}
          <Card>
            <CardHeader
              title={`Experiment History (${reports.history.length})`}
              subtitle="Tap any report to inspect observations, answers, and teacher feedback"
            />
            {reports.history.length === 0 ? (
              <EmptyState
                title="No submissions match filters"
                description="Complete a simulation or adjust your filters to inspect reports."
              />
            ) : (
              <View style={styles.historyList}>
                {reports.history.map((item) => (
                  <View key={item._id} style={styles.historyCard}>
                    <View style={styles.historyTop}>
                      <Text style={styles.historyTitle}>{item.experimentTitle}</Text>
                      <StatusBadge tone={statusTone(item.status)} label={item.status.replace('_', ' ')} />
                    </View>
                    <Text style={styles.historyMeta}>
                      {item.subject} · {item.className} · {item.observationsCount} obs ·{' '}
                      {item.measurementsCount} trials
                    </Text>
                    <View style={styles.historyBottom}>
                      <Text style={styles.scoreLabel}>
                        Score: {item.score !== null ? `${item.score}%` : 'Ungraded'}
                      </Text>
                      <Button
                        title="View Report"
                        size="sm"
                        variant="outline"
                        icon={<Eye size={13} color={COLORS.text} />}
                        onPress={() => void openSubmission(item._id)}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </>
      ) : null}

      <OptionPickerModal
        visible={pickerOpen === 'class'}
        title="Filter by Class"
        options={classOptions}
        selectedValue={classId}
        onSelect={(val) => setClassId(String(val))}
        onClose={() => setPickerOpen(null)}
      />

      <OptionPickerModal
        visible={pickerOpen === 'subject'}
        title="Filter by Subject"
        options={SUBJECT_OPTIONS}
        selectedValue={subject}
        onSelect={(val) => setSubject(val as LabSubject | '')}
        onClose={() => setPickerOpen(null)}
      />

      {dateTarget ? (
        <DateTimePicker
          value={new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_ev, picked) => {
            const target = dateTarget;
            setDateTarget(null);
            if (picked) {
              const iso = picked.toISOString().slice(0, 10);
              if (target === 'start') setStartDate(iso);
              else setEndDate(iso);
            }
          }}
        />
      ) : null}

      {/* Submission Report Modal */}
      <Modal
        visible={Boolean(selectedDetail) || detailLoading}
        animationType="slide"
        onRequestClose={() => setSelectedDetail(null)}
      >
        <View style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedDetail?.experimentId?.title ?? 'Lab Report'}
            </Text>
            <Pressable onPress={() => setSelectedDetail(null)} accessibilityLabel="Close report">
              <X size={22} color={COLORS.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            {detailLoading && !selectedDetail ? (
              <LoadingState label="Loading submission report..." />
            ) : selectedDetail ? (
              <>
                {selectedDetail.teacherFeedback || selectedDetail.score !== null ? (
                  <View style={styles.feedbackCard}>
                    <View style={styles.feedbackTop}>
                      <View style={styles.feedbackLabelRow}>
                        <Award size={16} color={COLORS.emeraldText} />
                        <Text style={styles.feedbackHeading}>Teacher Feedback</Text>
                      </View>
                      {selectedDetail.score !== null && selectedDetail.score !== undefined ? (
                        <Text style={styles.feedbackScore}>{selectedDetail.score}%</Text>
                      ) : null}
                    </View>
                    <Text style={styles.feedbackBody}>
                      {selectedDetail.teacherFeedback || 'Marked as reviewed.'}
                    </Text>
                  </View>
                ) : null}

                <Text style={styles.modalSectionTitle}>
                  RECORDED OBSERVATIONS ({selectedDetail.observations.length})
                </Text>
                {selectedDetail.observations.length === 0 ? (
                  <Text style={styles.mutedText}>No observations recorded.</Text>
                ) : (
                  selectedDetail.observations.map((o, idx) => (
                    <View key={idx} style={styles.modalNoteBox}>
                      <Text style={styles.noteTime}>[{o.timestamp}]</Text>
                      <Text style={styles.noteBody}>{o.note}</Text>
                    </View>
                  ))
                )}

                {selectedDetail.answers.length > 0 ? (
                  <>
                    <Text style={styles.modalSectionTitle}>ANSWERS</Text>
                    {selectedDetail.answers.map((a, idx) => (
                      <View key={idx} style={styles.modalNoteBox}>
                        <Text style={styles.qTitle}>{a.question}</Text>
                        <Text style={styles.noteBody}>{a.answer || '—'}</Text>
                      </View>
                    ))}
                  </>
                ) : null}

                <Text style={styles.modalSectionTitle}>CONCLUSION</Text>
                <View style={styles.modalNoteBox}>
                  <Text style={styles.noteBody}>
                    {selectedDetail.conclusion || 'No conclusion entered.'}
                  </Text>
                </View>
                <Text style={styles.submittedMeta}>
                  Submitted: {formatShortDate(selectedDetail.submittedAt)}
                </Text>
              </>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 32 },
  padded: { flex: 1, padding: SPACING.lg, backgroundColor: COLORS.bg },
  filterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.sm },
  filterChip: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    backgroundColor: COLORS.bg,
  },
  filterLabel: { fontSize: 12, fontWeight: '600', color: COLORS.text, textTransform: 'capitalize' },
  filterActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: SPACING.sm },
  policyNote: { marginTop: 6, fontSize: 11, color: COLORS.amberText },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  kpiTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    alignItems: 'center',
  },
  kpiNum: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  kpiName: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  historyList: { gap: SPACING.sm },
  historyCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bg,
    padding: SPACING.md,
    gap: 6,
  },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  historyTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, flex: 1 },
  historyMeta: { fontSize: 12, color: COLORS.textMuted, textTransform: 'capitalize' },
  historyBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  scoreLabel: { fontSize: 13, fontWeight: '700', color: COLORS.primaryDark },
  modalSafe: { flex: 1, backgroundColor: COLORS.bg, paddingTop: 48 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text, flex: 1 },
  modalBody: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 36 },
  feedbackCard: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    backgroundColor: COLORS.emeraldSoft,
    padding: SPACING.md,
    gap: 6,
  },
  feedbackTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  feedbackLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  feedbackHeading: { fontSize: 13, fontWeight: '700', color: COLORS.emeraldText },
  feedbackScore: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.emeraldText,
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  feedbackBody: { fontSize: 13, color: COLORS.emeraldText },
  modalSectionTitle: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted, marginTop: 4 },
  mutedText: { fontSize: 12, color: COLORS.textMuted },
  modalNoteBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: SPACING.md,
    gap: 4,
  },
  noteTime: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted },
  noteBody: { fontSize: 13, color: COLORS.text },
  qTitle: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  submittedMeta: { fontSize: 11, color: COLORS.textMuted, textAlign: 'right' },
});
