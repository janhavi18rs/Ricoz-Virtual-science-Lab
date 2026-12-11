'use client';

import {
  Archive,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import * as React from 'react';
import { SchoolAdminShell } from '@/components/layout/SchoolAdminShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  addStudentsToClass,
  assignClassTeachers,
  createClass,
  fetchClassDetails,
  fetchClasses,
  fetchSchoolUsers,
  removeStudentFromClass,
  updateClass,
} from '@/services/schoolAdmin.service';
import {
  AuthUser,
  ClassDetailsResponse,
  ClassRecord,
  ClassSubject,
  PaginationMeta,
} from '@/types/api';

export default function SchoolClassesPage() {
  const [classes, setClasses] = React.useState<ClassRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState('');
  const [subjectFilter, setSubjectFilter] = React.useState<ClassSubject | ''>('');
  const [archivedFilter, setArchivedFilter] = React.useState<'false' | 'true' | ''>('false');
  const [page, setPage] = React.useState(1);

  const [schoolTeachers, setSchoolTeachers] = React.useState<AuthUser[]>([]);
  const [schoolStudents, setSchoolStudents] = React.useState<AuthUser[]>([]);

  // Create / Edit Class Modal
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingClass, setEditingClass] = React.useState<ClassRecord | null>(null);
  const [formState, setFormState] = React.useState({
    name: '',
    code: '',
    subject: 'physics' as ClassSubject,
    gradeLevel: 'Grade 10',
    academicYear: '2026-2027',
    description: '',
  });
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // View Class Details & Roster Modal
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [detailsLoading, setDetailsLoading] = React.useState(false);
  const [detailsData, setDetailsData] = React.useState<ClassDetailsResponse | null>(null);

  // Assign Teachers Modal
  const [teachersOpen, setTeachersOpen] = React.useState(false);
  const [rosterClass, setRosterClass] = React.useState<ClassRecord | null>(null);
  const [selectedTeacherIds, setSelectedTeacherIds] = React.useState<string[]>([]);
  const [rosterSaving, setRosterSaving] = React.useState(false);

  // Add Students Modal
  const [studentsOpen, setStudentsOpen] = React.useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = React.useState<string[]>([]);

  // Archive / Restore Confirmation
  const [archiveTarget, setArchiveTarget] = React.useState<ClassRecord | null>(null);
  const [archiveBusy, setArchiveBusy] = React.useState(false);

  const loadClasses = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchClasses({
        search: search.trim() || undefined,
        subject: subjectFilter,
        isArchived: archivedFilter,
        page,
        limit: 10,
      });
      setClasses(res.classes);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load classes.');
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, archivedFilter, page]);

  React.useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  React.useEffect(() => {
    Promise.all([
      fetchSchoolUsers({ role: 'teacher', page: 1, limit: 100 }),
      fetchSchoolUsers({ role: 'student', page: 1, limit: 100 }),
    ])
      .then(([tRes, sRes]) => {
        setSchoolTeachers(tRes.users);
        setSchoolStudents(sRes.users);
      })
      .catch(() => {
        setSchoolTeachers([]);
        setSchoolStudents([]);
      });
  }, []);

  function openCreateModal() {
    setEditingClass(null);
    setFormError(null);
    setFormState({
      name: '',
      code: '',
      subject: 'physics',
      gradeLevel: 'Grade 10',
      academicYear: '2026-2027',
      description: '',
    });
    setFormOpen(true);
  }

  function openEditModal(cls: ClassRecord) {
    setEditingClass(cls);
    setFormError(null);
    setFormState({
      name: cls.name,
      code: cls.code ?? '',
      subject: cls.subject,
      gradeLevel: cls.gradeLevel,
      academicYear: cls.academicYear,
      description: cls.description ?? '',
    });
    setFormOpen(true);
  }

  async function handleSaveClass(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (editingClass) {
        await updateClass(editingClass._id, {
          name: formState.name.trim(),
          code: formState.code.trim() || undefined,
          subject: formState.subject,
          gradeLevel: formState.gradeLevel.trim(),
          academicYear: formState.academicYear.trim(),
          description: formState.description.trim() || undefined,
        });
      } else {
        await createClass({
          name: formState.name.trim(),
          code: formState.code.trim() || undefined,
          subject: formState.subject,
          gradeLevel: formState.gradeLevel.trim(),
          academicYear: formState.academicYear.trim(),
          description: formState.description.trim() || undefined,
        });
      }
      setFormOpen(false);
      await loadClasses();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Unable to save class.');
    } finally {
      setSaving(false);
    }
  }

  async function openDetails(classId: string) {
    setDetailsOpen(true);
    setDetailsLoading(true);
    try {
      const res = await fetchClassDetails(classId);
      setDetailsData(res);
    } catch {
      setDetailsData(null);
    } finally {
      setDetailsLoading(false);
    }
  }

  function openTeachersModal(cls: ClassRecord) {
    setRosterClass(cls);
    const currentIds = cls.teacherIds.map((t) => (typeof t === 'string' ? t : t._id));
    setSelectedTeacherIds(currentIds);
    setTeachersOpen(true);
  }

  async function handleSaveTeachers() {
    if (!rosterClass) return;
    setRosterSaving(true);
    try {
      await assignClassTeachers(rosterClass._id, selectedTeacherIds);
      setTeachersOpen(false);
      await loadClasses();
    } finally {
      setRosterSaving(false);
    }
  }

  function openAddStudentsModal(cls: ClassRecord) {
    setRosterClass(cls);
    setSelectedStudentIds([]);
    setStudentsOpen(true);
  }

  async function handleAddStudents() {
    if (!rosterClass || selectedStudentIds.length === 0) return;
    setRosterSaving(true);
    try {
      await addStudentsToClass(rosterClass._id, selectedStudentIds);
      setStudentsOpen(false);
      await loadClasses();
      if (detailsOpen && detailsData?.classInfo._id === rosterClass._id) {
        await openDetails(rosterClass._id);
      }
    } finally {
      setRosterSaving(false);
    }
  }

  async function handleRemoveStudent(classId: string, studentId: string) {
    await removeStudentFromClass(classId, studentId);
    await openDetails(classId);
    await loadClasses();
  }

  async function handleToggleArchive() {
    if (!archiveTarget) return;
    setArchiveBusy(true);
    try {
      await updateClass(archiveTarget._id, { isArchived: !archiveTarget.isArchived });
      setArchiveTarget(null);
      await loadClasses();
    } finally {
      setArchiveBusy(false);
    }
  }

  return (
    <SchoolAdminShell
      title="Class Management"
      subtitle="Create classes, edit class details, assign teachers, and add or remove students."
      actions={
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Class
        </Button>
      }
    >
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#7D8E9E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search class name, code, or grade..."
              aria-label="Search classes"
              className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white pr-3 pl-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value as ClassSubject | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="">All Subjects</option>
            <option value="physics">Physics</option>
            <option value="chemistry">Chemistry</option>
            <option value="biology">Biology</option>
            <option value="general_science">General Science</option>
          </select>

          <select
            aria-label="Filter by archive status"
            value={archivedFilter}
            onChange={(e) => {
              setArchivedFilter(e.target.value as 'false' | 'true' | '');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#CDDBD2] bg-white px-3 text-sm"
          >
            <option value="false">Active Classes</option>
            <option value="true">Archived Classes</option>
            <option value="">All Classes</option>
          </select>
        </CardContent>
      </Card>

      {loading && classes.length === 0 ? (
        <LoadingState label="Loading school classes..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadClasses()} />
      ) : classes.length === 0 ? (
        <EmptyState
          title="No classes found"
          description="Create your first class or adjust your subject/archive filters."
          action={
            <Button size="sm" onClick={openCreateModal}>
              Create Class
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="School classes table" className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                <tr>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Subject &amp; Grade</th>
                  <th className="px-4 py-3">Roster</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EF]">
                {classes.map((cls) => (
                  <tr key={cls._id} className="hover:bg-[#F4F8F6]/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1B2838]">{cls.name}</p>
                      <p className="text-xs text-[#6E7F91]">
                        {cls.code || 'No code'} &middot; {cls.academicYear}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-[#3B4D61]">
                      {cls.subject.replace('_', ' ')} &middot; {cls.gradeLevel}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4E6073]">
                      {cls.teachersCount ?? cls.teacherIds.length} teachers &middot;{' '}
                      {cls.studentsCount ?? cls.studentIds.length} students
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={cls.isArchived ? 'neutral' : 'healthy'}
                        label={cls.isArchived ? 'Archived' : 'Active'}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void openDetails(cls._id)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Info
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openEditModal(cls)}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openTeachersModal(cls)}
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          Teachers
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => openAddStudentsModal(cls)}
                        >
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Students
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setArchiveTarget(cls)}
                          aria-label={cls.isArchived ? `Restore ${cls.name}` : `Archive ${cls.name}`}
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      {/* Create / Edit Class Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingClass ? `Edit Class: ${editingClass.name}` : 'Create New Class'}
      >
        <form onSubmit={(e) => void handleSaveClass(e)} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="cls-name" className="block text-xs font-medium text-[#3B4D61]">
                Class Name
              </label>
              <input
                id="cls-name"
                required
                value={formState.name}
                onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                placeholder="e.g. Grade 10 Physics - Section A"
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cls-code" className="block text-xs font-medium text-[#3B4D61]">
                Class Code
              </label>
              <input
                id="cls-code"
                value={formState.code}
                onChange={(e) => setFormState((s) => ({ ...s, code: e.target.value }))}
                placeholder="e.g. PHY-10A"
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cls-subj" className="block text-xs font-medium text-[#3B4D61]">
                Subject
              </label>
              <select
                id="cls-subj"
                value={formState.subject}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, subject: e.target.value as ClassSubject }))
                }
                className="h-9 w-full rounded-lg border border-[#CDDBD2] bg-white px-2.5 text-sm"
              >
                <option value="physics">Physics</option>
                <option value="chemistry">Chemistry</option>
                <option value="biology">Biology</option>
                <option value="general_science">General Science</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="cls-grade" className="block text-xs font-medium text-[#3B4D61]">
                Grade Level
              </label>
              <input
                id="cls-grade"
                required
                value={formState.gradeLevel}
                onChange={(e) => setFormState((s) => ({ ...s, gradeLevel: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cls-year" className="block text-xs font-medium text-[#3B4D61]">
                Academic Year
              </label>
              <input
                id="cls-year"
                required
                value={formState.academicYear}
                onChange={(e) => setFormState((s) => ({ ...s, academicYear: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="cls-desc" className="block text-xs font-medium text-[#3B4D61]">
              Description
            </label>
            <textarea
              id="cls-desc"
              rows={2}
              value={formState.description}
              onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
              className="w-full rounded-lg border border-[#CDDBD2] p-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              {editingClass ? 'Save Changes' : 'Create Class'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Class Details & Student Removal Modal */}
      <Modal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title={detailsData?.classInfo.name ?? 'Class Information'}
        subtitle={
          detailsData
            ? `${detailsData.classInfo.subject.replace('_', ' ')} • ${detailsData.classInfo.gradeLevel}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {detailsLoading ? (
          <LoadingState label="Loading class details..." />
        ) : !detailsData ? (
          <ErrorState message="Unable to load class details." />
        ) : (
          <div className="space-y-4 text-xs">
            <dl className="grid grid-cols-3 gap-3 rounded-lg bg-[#F8FBF9] p-3">
              <div>
                <dt className="text-[#6E7F91]">Assigned Experiments</dt>
                <dd className="mt-0.5 font-semibold text-[#1B2838]">
                  {detailsData.stats.assignmentsCount}
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Lab Runs</dt>
                <dd className="mt-0.5 font-semibold text-[#1B2838]">
                  {detailsData.stats.submissionsTotal}
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Completions</dt>
                <dd className="mt-0.5 font-semibold text-[#1B2838]">
                  {detailsData.stats.submissionsCompleted}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-1.5 font-semibold text-[#4E6073] uppercase">
                Assigned Teachers ({detailsData.classInfo.teacherIds.length})
              </h3>
              {detailsData.classInfo.teacherIds.length === 0 ? (
                <p className="text-[#6E7F91]">No teachers assigned yet.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {detailsData.classInfo.teacherIds.map((t) => (
                    <li
                      key={t._id}
                      className="rounded-lg border border-[#E1EAE4] bg-[#F8FBF9] px-2.5 py-1 font-medium text-[#27384B]"
                    >
                      {t.firstName} {t.lastName} ({t.email})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="mb-1.5 font-semibold text-[#4E6073] uppercase">
                Enrolled Students ({detailsData.classInfo.studentIds.length})
              </h3>
              {detailsData.classInfo.studentIds.length === 0 ? (
                <p className="text-[#6E7F91]">No students enrolled in this class yet.</p>
              ) : (
                <div className="max-h-56 overflow-y-auto rounded-lg border border-[#E1EAE4]">
                  <table className="w-full text-left">
                    <tbody className="divide-y divide-[#EDF3EF]">
                      {detailsData.classInfo.studentIds.map((st) => (
                        <tr key={st._id}>
                          <td className="px-3 py-2">
                            <p className="font-medium text-[#1B2838]">
                              {st.firstName} {st.lastName}
                            </p>
                            <p className="text-[#6E7F91]">{st.email}</p>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                void handleRemoveStudent(detailsData.classInfo._id, st._id)
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                              Remove
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Teachers Modal */}
      <Modal
        open={teachersOpen}
        onClose={() => setTeachersOpen(false)}
        title={`Assign Teachers: ${rosterClass?.name ?? ''}`}
      >
        <div className="space-y-4">
          {schoolTeachers.length === 0 ? (
            <p className="text-xs text-[#6E7F91]">
              No teachers exist in your school yet. Add teachers first.
            </p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {schoolTeachers.map((t) => (
                <label
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#E1EAE4] px-3 py-2 text-xs hover:bg-[#F4F8F6]"
                >
                  <div>
                    <p className="font-medium text-[#1B2838]">
                      {t.firstName} {t.lastName}
                    </p>
                    <p className="text-[#6E7F91]">
                      {t.email} &middot; {t.gradeOrSubject || 'Science'}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={selectedTeacherIds.includes(t.id)}
                    onChange={() =>
                      setSelectedTeacherIds((prev) =>
                        prev.includes(t.id)
                          ? prev.filter((id) => id !== t.id)
                          : [...prev, t.id]
                      )
                    }
                  />
                </label>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setTeachersOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={rosterSaving} onClick={() => void handleSaveTeachers()}>
              Save Teachers
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Students Modal */}
      <Modal
        open={studentsOpen}
        onClose={() => setStudentsOpen(false)}
        title={`Add Students: ${rosterClass?.name ?? ''}`}
      >
        <div className="space-y-4">
          {schoolStudents.length === 0 ? (
            <p className="text-xs text-[#6E7F91]">
              No students exist in your school yet. Add students first.
            </p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {schoolStudents.map((st) => {
                const alreadyEnrolled = rosterClass?.studentIds.some(
                  (id) => (typeof id === 'string' ? id : id._id) === st.id
                );
                return (
                  <label
                    key={st.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#E1EAE4] px-3 py-2 text-xs hover:bg-[#F4F8F6]"
                  >
                    <div>
                      <p className="font-medium text-[#1B2838]">
                        {st.firstName} {st.lastName}
                      </p>
                      <p className="text-[#6E7F91]">
                        {st.email} {alreadyEnrolled ? '• Already enrolled' : ''}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      disabled={alreadyEnrolled}
                      checked={alreadyEnrolled || selectedStudentIds.includes(st.id)}
                      onChange={() =>
                        setSelectedStudentIds((prev) =>
                          prev.includes(st.id)
                            ? prev.filter((id) => id !== st.id)
                            : [...prev, st.id]
                        )
                      }
                    />
                  </label>
                );
              })}
            </div>
          )}
          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setStudentsOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={rosterSaving}
              disabled={selectedStudentIds.length === 0}
              onClick={() => void handleAddStudents()}
            >
              Enroll Selected Students
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleToggleArchive}
        loading={archiveBusy}
        destructive={!archiveTarget?.isArchived}
        confirmLabel={archiveTarget?.isArchived ? 'Restore Class' : 'Archive Class'}
        title={
          archiveTarget?.isArchived
            ? `Restore "${archiveTarget.name}"?`
            : `Archive "${archiveTarget?.name}"?`
        }
        description={
          archiveTarget?.isArchived
            ? 'Restoring makes this class active again for assignments and enrollments.'
            : 'Archiving hides this class from active rosters while preserving historical submission data.'
        }
      />
    </SchoolAdminShell>
  );
}
