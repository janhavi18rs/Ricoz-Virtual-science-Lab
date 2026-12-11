import { Router } from 'express';
import {
  deleteClassStudent,
  getClassDetails,
  getClasses,
  patchClass,
  postClass,
  postClassStudents,
  putClassTeachers,
} from '../controllers/class.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import {
  addStudentsSchema,
  assignTeachersSchema,
  classStudentParamsSchema,
  createClassSchema,
  listClassesQuerySchema,
  updateClassSchema,
} from '../validators/class.validator';
import { idParamSchema } from '../validators/common.validator';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles('school_admin', 'teacher', 'student'),
  validateRequest({ query: listClassesQuerySchema }),
  getClasses
);
router.get(
  '/:id',
  authorizeRoles('school_admin', 'teacher', 'student'),
  validateRequest({ params: idParamSchema }),
  getClassDetails
);

router.post(
  '/',
  authorizeRoles('school_admin', 'teacher'),
  validateRequest({ body: createClassSchema }),
  postClass
);
router.patch(
  '/:id',
  authorizeRoles('school_admin', 'teacher'),
  validateRequest({ params: idParamSchema, body: updateClassSchema }),
  patchClass
);
router.put(
  '/:id/teachers',
  authorizeRoles('school_admin'),
  validateRequest({ params: idParamSchema, body: assignTeachersSchema }),
  putClassTeachers
);
router.post(
  '/:id/students',
  authorizeRoles('school_admin', 'teacher'),
  validateRequest({ params: idParamSchema, body: addStudentsSchema }),
  postClassStudents
);
router.delete(
  '/:id/students/:studentId',
  authorizeRoles('school_admin', 'teacher'),
  validateRequest({ params: classStudentParamsSchema }),
  deleteClassStudent
);

export default router;
