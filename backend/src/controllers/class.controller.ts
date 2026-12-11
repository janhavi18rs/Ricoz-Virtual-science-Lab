import { Request, Response } from 'express';
import {
  addStudentsToClass,
  assignTeachersToClass,
  createSchoolClass,
  getSchoolClassDetails,
  listSchoolClasses,
  removeStudentFromClass,
  updateSchoolClass,
} from '../services/class.service';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import {
  CreateClassInput,
  ListClassesQueryInput,
  UpdateClassInput,
} from '../validators/class.validator';

export const getClasses = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ListClassesQueryInput;
  const result = await listSchoolClasses(req.user!, query);
  return sendSuccess(res, { classes: result.classes }, 200, undefined, result.meta);
});

export const postClass = asyncHandler(async (req: Request, res: Response) => {
  const created = await createSchoolClass(req.user!, req.body as CreateClassInput);
  return sendSuccess(res, { classInfo: created }, 201, 'Class created successfully');
});

export const getClassDetails = asyncHandler(async (req: Request, res: Response) => {
  const details = await getSchoolClassDetails(req.user!, req.params.id);
  return sendSuccess(res, details, 200);
});

export const patchClass = asyncHandler(async (req: Request, res: Response) => {
  const updated = await updateSchoolClass(
    req.user!,
    req.params.id,
    req.body as UpdateClassInput
  );
  return sendSuccess(res, { classInfo: updated }, 200, 'Class updated successfully');
});

export const putClassTeachers = asyncHandler(async (req: Request, res: Response) => {
  const { teacherIds } = req.body as { teacherIds: string[] };
  const updated = await assignTeachersToClass(req.user!, req.params.id, teacherIds);
  return sendSuccess(res, { classInfo: updated }, 200, 'Class teachers updated');
});

export const postClassStudents = asyncHandler(async (req: Request, res: Response) => {
  const { studentIds } = req.body as { studentIds: string[] };
  const updated = await addStudentsToClass(req.user!, req.params.id, studentIds);
  return sendSuccess(res, { classInfo: updated }, 200, 'Students added to class');
});

export const deleteClassStudent = asyncHandler(async (req: Request, res: Response) => {
  const updated = await removeStudentFromClass(
    req.user!,
    req.params.id,
    req.params.studentId
  );
  return sendSuccess(res, { classInfo: updated }, 200, 'Student removed from class');
});
