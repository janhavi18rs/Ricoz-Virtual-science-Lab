import { useRouter } from 'expo-router';
import { Clock, PlayCircle, Search, SlidersHorizontal } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { OptionPickerModal } from '../../src/components/ui/OptionPickerModal';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/ui/StateNotice';
import { StatusBadge } from '../../src/components/ui/StatusBadge';
import { ApiClientError } from '../../src/services/apiClient';
import { fetchPublishedExperiments } from '../../src/services/student.service';
import { COLORS, RADIUS, SPACING } from '../../src/theme/tokens';
import {
  ExperimentDifficulty,
  ExperimentRecord,
  LabSubject,
  PaginationMeta,
} from '../../src/types/api';

const SUBJECT_TABS: Array<{ key: LabSubject | ''; label: string }> = [
  { key: '', label: 'All Labs' },
  { key: 'physics', label: 'Physics' },
  { key: 'chemistry', label: 'Chemistry' },
  { key: 'biology', label: 'Biology' },
];

const GRADE_OPTIONS = [
  { label: 'All Grades', value: '' },
  { label: 'Grade 8', value: 'Grade 8' },
  { label: 'Grade 9', value: 'Grade 9' },
  { label: 'Grade 10', value: 'Grade 10' },
  { label: 'Grade 11', value: 'Grade 11' },
  { label: 'Grade 12', value: 'Grade 12' },
];

const DIFFICULTY_OPTIONS = [
  { label: 'All Levels', value: '' },
  { label: 'Beginner', value: 'beginner' },
  { label: 'Intermediate', value: 'intermediate' },
  { label: 'Advanced', value: 'advanced' },
];

export default function StudentExperimentsCatalogueScreen() {
  const router = useRouter();
  const [experiments, setExperiments] = useState<ExperimentRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [subject, setSubject] = useState<LabSubject | ''>('');
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [difficulty, setDifficulty] = useState<ExperimentDifficulty | ''>('');
  const [page, setPage] = useState(1);

  const [showFilters, setShowFilters] = useState(false);
  const [pickerType, setPickerType] = useState<'grade' | 'difficulty' | null>(null);

  const loadCatalogue = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await fetchPublishedExperiments({
          subject,
          search: search.trim() || undefined,
          topic: topic.trim() || undefined,
          gradeLevel: gradeLevel || undefined,
          difficulty,
          page,
          limit: 10,
        });
        setExperiments(res.experiments);
        setMeta(res.meta);
      } catch (err) {
        setError(
          err instanceof ApiClientError ? err.message : 'Unable to load experiment catalogue.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [subject, search, topic, gradeLevel, difficulty, page]
  );

  useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  return (
    <View style={styles.root}>
      {/* Top Subject Filter Tabs */}
      <View style={styles.controlsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
          {SUBJECT_TABS.map((tab) => {
            const active = subject === tab.key;
            return (
              <Pressable
                key={tab.label}
                onPress={() => {
                  setSubject(tab.key);
                  setPage(1);
                }}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Search size={16} color={COLORS.textMuted} />
            <TextInput
              value={search}
              onChangeText={(txt) => {
                setSearch(txt);
                setPage(1);
              }}
              placeholder="Search experiments..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
            />
          </View>
          <Pressable
            onPress={() => setShowFilters((s) => !s)}
            style={[styles.filterBtn, showFilters && styles.filterBtnActive]}
            accessibilityLabel="Toggle additional filters"
          >
            <SlidersHorizontal size={16} color={showFilters ? '#ffffff' : COLORS.text} />
          </Pressable>
        </View>

        {showFilters ? (
          <View style={styles.extraFilters}>
            <TextInput
              value={topic}
              onChangeText={(txt) => {
                setTopic(txt);
                setPage(1);
              }}
              placeholder="Topic (e.g., Mechanics, Enzymes)"
              placeholderTextColor={COLORS.textMuted}
              style={styles.topicInput}
            />
            <View style={styles.pickerRow}>
              <Pressable onPress={() => setPickerType('grade')} style={styles.pickerTrigger}>
                <Text style={styles.pickerText}>{gradeLevel || 'All Grades'}</Text>
              </Pressable>
              <Pressable onPress={() => setPickerType('difficulty')} style={styles.pickerTrigger}>
                <Text style={styles.pickerText}>{difficulty || 'All Levels'}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      {loading && experiments.length === 0 ? (
        <View style={styles.padded}>
          <LoadingState label="Loading published laboratories..." />
        </View>
      ) : error ? (
        <View style={styles.padded}>
          <ErrorState message={error} onRetry={() => void loadCatalogue()} />
        </View>
      ) : (
        <FlatList
          data={experiments}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadCatalogue(true)}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No experiments match"
              description="Clear filters or switch subject tabs to explore available labs."
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.expCard}>
              <View style={styles.expBadges}>
                <StatusBadge tone="neutral" label={item.subject} />
                <StatusBadge tone="healthy" label={item.difficulty} />
              </View>
              <Text style={styles.expTitle}>{item.title}</Text>
              <Text style={styles.expTopic}>
                {item.topic || 'General Science'} · {item.gradeLevels.join(', ')}
              </Text>
              <Text style={styles.expSummary} numberOfLines={3}>
                {item.summary}
              </Text>
              <View style={styles.expFooter}>
                <View style={styles.durationRow}>
                  <Clock size={14} color={COLORS.textMuted} />
                  <Text style={styles.durationText}>{item.estimatedDurationMinutes} mins</Text>
                </View>
                <View style={styles.expActions}>
                  <Button
                    title="Details"
                    size="sm"
                    variant="outline"
                    onPress={() => router.push(`/experiments/${item._id}`)}
                  />
                  <Button
                    title="Launch"
                    size="sm"
                    icon={<PlayCircle size={14} color="#ffffff" />}
                    onPress={() => router.push(`/player/${item._id}`)}
                  />
                </View>
              </View>
            </Card>
          )}
          ListFooterComponent={
            meta.totalPages > 1 ? (
              <View style={styles.paginationRow}>
                <Button
                  title="Previous"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                />
                <Text style={styles.pageInfo}>
                  Page {meta.page} / {meta.totalPages}
                </Text>
                <Button
                  title="Next"
                  size="sm"
                  variant="outline"
                  disabled={page >= meta.totalPages}
                  onPress={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                />
              </View>
            ) : undefined
          }
        />
      )}

      <OptionPickerModal
        visible={pickerType === 'grade'}
        title="Filter by Grade Level"
        options={GRADE_OPTIONS}
        selectedValue={gradeLevel}
        onSelect={(val) => {
          setGradeLevel(String(val));
          setPage(1);
        }}
        onClose={() => setPickerType(null)}
      />

      <OptionPickerModal
        visible={pickerType === 'difficulty'}
        title="Filter by Difficulty"
        options={DIFFICULTY_OPTIONS}
        selectedValue={difficulty}
        onSelect={(val) => {
          setDifficulty(val as ExperimentDifficulty | '');
          setPage(1);
        }}
        onClose={() => setPickerType(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  padded: { flex: 1, padding: SPACING.lg },
  controlsBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  tabsRow: { gap: SPACING.sm },
  tabPill: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  tabPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  tabTextActive: { color: '#ffffff' },
  searchRow: { flexDirection: 'row', gap: SPACING.sm },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    minHeight: 40,
    backgroundColor: COLORS.surface,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.text },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  filterBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  extraFilters: { gap: SPACING.sm, paddingTop: SPACING.xs },
  topicInput: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    minHeight: 38,
    fontSize: 13,
    color: COLORS.text,
  },
  pickerRow: { flexDirection: 'row', gap: SPACING.sm },
  pickerTrigger: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    backgroundColor: COLORS.bg,
  },
  pickerText: { fontSize: 12, fontWeight: '600', color: COLORS.text, textTransform: 'capitalize' },
  listContent: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 32 },
  expCard: { gap: SPACING.sm },
  expBadges: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  expTopic: { fontSize: 12, color: COLORS.textMuted },
  expSummary: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  expFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  durationRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  durationText: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
  expActions: { flexDirection: 'row', gap: SPACING.sm },
  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
  },
  pageInfo: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
});
