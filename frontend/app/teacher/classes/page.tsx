'use client';

import { Eye, Plus, Search, Trash2, UserPlus, Users } from 'lucide-react';
import * as React from 'react';
import { TeacherShell } from '@/components/layout/TeacherShell';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateNotice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiClientError } from '@/services/apiClient';
import {
  addStudentsToTeacherClass,
  createTeacherClass,
  fetchRosterCandidates,
  fetchTeacherClassDetails,
  fetchTeacherClasses,
  fetchTeacherStudentDetails,
  removeStudentFromTeacherClass,
} from '@/services/teacher.service';
import {
  ClassDetailsResponse,
  ClassRecord,
  ClassSubject,
  PaginationMeta,
  TeacherStudentDetails,
} from '@/types/api';

export default function TeacherClassesPage() {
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
  const [page, setPage] = React.useState(1);

  // Create class modal
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState({
    name: '',
    code: '',
    subject: 'physics' as ClassSubject,
    gradeLevel: 'Grade 10',
    academicYear: '2026-2027',
    description: '',
  });
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);

  // Class Roster Modal
  const [rosterOpen, setRosterOpen] = React.useState(false);
  const [rosterLoading, setRosterLoading] = React.useState(false);
  const [rosterData, setRosterData] = React.useState<ClassDetailsResponse | null>(null);

  // Add Students Modal
  const [addStudentsOpen, setAddStudentsOpen] = React.useState(false);
  const [targetClass, setTargetClass] = React.useState<ClassRecord | null>(null);
  const [candidates, setCandidates] = React.useState<
    Array<{ id: string; firstName: string; lastName: string; email: string; gradeOrSubject: string }>
  >([]);
  const [candidateSearch, setCandidateSearch] = React.useState('');
  const [selectedStudentIds, setSelectedStudentIds] = React.useState<string[]>([]);
  const [savingMembership, setSavingMembership] = React.useState(false);

  // Student Details Modal
  const [studentDetailsOpen, setStudentDetailsOpen] = React.useState(false);
  const [studentDetailsLoading, setStudentDetailsLoading] = React.useState(false);
  const [studentDetails, setStudentDetails] = React.useState<TeacherStudentDetails | null>(null);

  const loadClasses = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchTeacherClasses({
        search: search.trim() || undefined,
        subject: subjectFilter,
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
  }, [search, subjectFilter, page]);

  React.useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      await createTeacherClass({
        name: createForm.name.trim(),
        code: createForm.code.trim() || undefined,
        subject: createForm.subject,
        gradeLevel: createForm.gradeLevel.trim(),
        academicYear: createForm.academicYear.trim(),
        description: createForm.description.trim() || undefined,
      });
      setCreateOpen(false);
      setCreateForm({
        name: '',
        code: '',
        subject: 'physics',
        gradeLevel: 'Grade 10',
        academicYear: '2026-2027',
        description: '',
      });
      await loadClasses();
    } catch (err) {
      setCreateError(err instanceof ApiClientError ? err.message : 'Unable to create class.');
    } finally {
      setCreating(false);
    }
  }

  async function openRosterModal(classId: string) {
    setRosterOpen(true);
    setRosterLoading(true);
    try {
      const details = await fetchTeacherClassDetails(classId);
      setRosterData(details);
    } catch {
      setRosterData(null);
    } finally {
      setRosterLoading(false);
    }
  }

  async function openAddStudents(cls: ClassRecord) {
    setTargetClass(cls);
    setSelectedStudentIds([]);
    setCandidateSearch('');
    setAddStudentsOpen(true);
    try {
      const list = await fetchRosterCandidates();
      setCandidates(list);
    } catch {
      setCandidates([]);
    }
  }

  async function handleAddSelectedStudents() {
    if (!targetClass || selectedStudentIds.length === 0) return;
    setSavingMembership(true);
    try {
      await addStudentsToTeacherClass(targetClass._id, selectedStudentIds);
      setAddStudentsOpen(false);
      await loadClasses();
      if (rosterOpen && rosterData?.classInfo._id === targetClass._id) {
        await openRosterModal(targetClass._id);
      }
    } finally {
      setSavingMembership(false);
    }
  }

  async function handleRemoveStudent(classId: string, studentId: string) {
    await removeStudentFromTeacherClass(classId, studentId);
    await openRosterModal(classId);
    await loadClasses();
  }

  async function openStudentProfile(studentId: string) {
    setStudentDetailsOpen(true);
    setStudentDetailsLoading(true);
    setStudentDetails(null);
    try {
      const details = await fetchTeacherStudentDetails(studentId);
      setStudentDetails(details);
    } finally {
      setStudentDetailsLoading(false);
    }
  }

  const filteredCandidates = candidates.filter((c) => {
    const term = candidateSearch.trim().toLowerCase();
    if (!term) return true;
    return (
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(term) ||
      c.email.toLowerCase().includes(term)
    );
  });

  return (
    <TeacherShell
      title="Classes &amp; Students"
      subtitle="Create classes, inspect class lists, view student details, and manage class membership."
      actions={
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Class
        </Button>
      }
    >
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-3">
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
              placeholder="Search your classes by name, code, or grade..."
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
        </CardContent>
      </Card>

      {loading && classes.length === 0 ? (
        <LoadingState label="Loading your classes..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadClasses()} />
      ) : classes.length === 0 ? (
        <EmptyState
          title="No classes assigned yet"
          description="Create a new class or ask your School Administrator to assign you to an existing class."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              Create Class
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E1EAE4] bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="Teacher classes table" className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-[#E1EAE4] bg-[#F8FBF9] text-xs font-semibold text-[#4E6073] uppercase">
                <tr>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Subject &amp; Grade</th>
                  <th className="px-4 py-3">Enrolled Students</th>
                  <th className="px-4 py-3">Assigned Labs</th>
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
                    <td className="px-4 py-3 text-xs text-[#3B4D61]">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#7D8E9E]" aria-hidden="true" />
                        {cls.studentsCount ?? cls.studentIds.length} students
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#3B4D61]">
                      {cls.assignedExperimentsCount ?? 0} experiments
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void openRosterModal(cls._id)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Class Roster
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => void openAddStudents(cls)}
                        >
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Students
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

      {/* Create Class Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Class"
      >
        <form onSubmit={(e) => void handleCreateClass(e)} className="space-y-4">
          {createError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {createError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="tc-name" className="block text-xs font-medium text-[#3B4D61]">
                Class Name
              </label>
              <input
                id="tc-name"
                required
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Grade 10 Chemistry Honors"
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tc-code" className="block text-xs font-medium text-[#3B4D61]">
                Class Code
              </label>
              <input
                id="tc-code"
                value={createForm.code}
                onChange={(e) => setCreateForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="e.g. CHM-10H"
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tc-subj" className="block text-xs font-medium text-[#3B4D61]">
                Subject
              </label>
              <select
                id="tc-subj"
                value={createForm.subject}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, subject: e.target.value as ClassSubject }))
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
              <label htmlFor="tc-grade" className="block text-xs font-medium text-[#3B4D61]">
                Grade Level
              </label>
              <input
                id="tc-grade"
                required
                value={createForm.gradeLevel}
                onChange={(e) => setCreateForm((f) => ({ ...f, gradeLevel: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="tc-year" className="block text-xs font-medium text-[#3B4D61]">
                Academic Year
              </label>
              <input
                id="tc-year"
                required
                value={createForm.academicYear}
                onChange={(e) => setCreateForm((f) => ({ ...f, academicYear: e.target.value }))}
                className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={creating}>
              Create Class
            </Button>
          </div>
        </form>
      </Modal>

      {/* Class Roster & Student Membership Modal */}
      <Modal
        open={rosterOpen}
        onClose={() => setRosterOpen(false)}
        title={rosterData?.classInfo.name ?? 'Class Roster'}
        subtitle={
          rosterData
            ? `${rosterData.classInfo.subject.replace('_', ' ')} • ${rosterData.classInfo.gradeLevel}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {rosterLoading ? (
          <LoadingState label="Loading class roster..." />
        ) : !rosterData ? (
          <ErrorState message="Unable to load class roster." />
        ) : (
          <div className="space-y-4 text-xs">
            {rosterData.classInfo.studentIds.length === 0 ? (
              <EmptyState
                title="No students enrolled"
                description="Use Add Students to enroll students from your school."
              />
            ) : (
              <div className="max-h-72 overflow-y-auto rounded-lg border border-[#E1EAE4]">
                <table className="w-full text-left">
                  <thead className="sticky top-0 border-b border-[#E1EAE4] bg-[#F8FBF9] text-[#4E6073]">
                    <tr>
                      <th className="px-3 py-2">Student</th>
                      <th className="px-3 py-2">Grade</th>
                      <th className="px-3 py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF3EF]">
                    {rosterData.classInfo.studentIds.map((st) => (
                      <tr key={st._id}>
                        <td className="px-3 py-2">
                          <p className="font-medium text-[#1B2838]">
                            {st.firstName} {st.lastName}
                          </p>
                          <p className="text-[#6E7F91]">{st.email}</p>
                        </td>
                        <td className="px-3 py-2 text-[#4E6073]">{st.gradeOrSubject || '—'}</td>
                        <td className="px-3 py-2">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => void openStudentProfile(st._id)}
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Details
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                void handleRemoveStudent(rosterData.classInfo._id, st._id)
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                              Remove
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add Students to Class Modal */}
      <Modal
        open={addStudentsOpen}
        onClose={() => setAddStudentsOpen(false)}
        title={`Add Students to ${targetClass?.name ?? ''}`}
      >
        <div className="space-y-3">
          <input
            type="search"
            value={candidateSearch}
            onChange={(e) => setCandidateSearch(e.target.value)}
            placeholder="Search school students..."
            className="h-9 w-full rounded-lg border border-[#CDDBD2] px-3 text-sm"
          />
          <div className="max-h-60 space-y-2 overflow-y-auto">
            {filteredCandidates.map((st) => {
              const enrolled = targetClass?.studentIds.some(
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
                      {st.email} &middot; {st.gradeOrSubject}
                      {enrolled ? ' • Already enrolled' : ''}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={enrolled}
                    checked={enrolled || selectedStudentIds.includes(st.id)}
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
          <div className="flex justify-end gap-2 border-t border-[#EDF3EF] pt-3">
            <Button variant="outline" size="sm" onClick={() => setAddStudentsOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={savingMembership}
              disabled={selectedStudentIds.length === 0}
              onClick={() => void handleAddSelectedStudents()}
            >
              Add Selected Students
            </Button>
          </div>
        </div>
      </Modal>

      {/* Student Details Modal */}
      <Modal
        open={studentDetailsOpen}
        onClose={() => setStudentDetailsOpen(false)}
        title={
          studentDetails
            ? `${studentDetails.student.firstName} ${studentDetails.student.lastName}`
            : 'Student Details'
        }
        subtitle={studentDetails?.student.email}
        maxWidthClass="max-w-xl"
      >
        {studentDetailsLoading ? (
          <LoadingState label="Loading student details..." />
        ) : !studentDetails ? (
          <ErrorState message="Unable to load student details." />
        ) : (
          <div className="space-y-4 text-xs">
            <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[#F8FBF9] p-3">
              <div>
                <dt className="text-[#6E7F91]">Grade</dt>
                <dd className="mt-0.5 font-medium text-[#1B2838]">
                  {studentDetails.student.gradeOrSubject || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[#6E7F91]">Enrolled Classes (Yours)</dt>
                <dd className="mt-0.5 font-medium text-[#1B2838]">
                  {studentDetails.classes.map((c) => c.name).join(', ')}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-1.5 font-semibold text-[#4E6073] uppercase">
                Recent Lab Submissions ({studentDetails.submissions.length})
              </h3>
              {studentDetails.submissions.length === 0 ? (
                <p className="text-[#6E7F91]">No submissions yet in your classes.</p>
              ) : (
                <ul className="divide-y divide-[#EDF3EF] rounded-lg border border-[#E1EAE4]">
                  {studentDetails.submissions.map((sub) => (
                    <li
                      key={sub._id}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                    >
                      <div>
                        <p className="font-medium text-[#1B2838]">
                          {sub.experimentId?.title ?? 'Experiment'}
                        </p>
                        <p className="text-[#6E7F91]">
                          {sub.classId?.name ?? 'Class'} &middot;{' '}
                          {sub.score !== null && sub.score !== undefined
                            ? `Score: ${sub.score}%`
                            : 'Not scored'}
                        </p>
                      </div>
                      <StatusBadge
                        tone={
                          sub.status === 'reviewed' || sub.status === 'graded'
                            ? 'healthy'
                            : 'warning'
                        }
                        label={sub.status}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </TeacherShell>
  );
}
