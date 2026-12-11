import { Router } from 'express';
import {
  exportReports,
  getAssignments,
  getDashboard,
  getProgress,
  getReports,
  getRosterCandidates,
  getStudentDetails,
  getStudents,
  getSubmission,
  getSubmissions,
  patchAssignment,
  patchSubmissionReview,
  postAssignment,
} from '../controllers/teacher.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { idParamSchema } from '../validators/common.validator';
import {
  createAssignmentSchema,
  listAssignmentsQuerySchema,
  listSubmissionsQuerySchema,
  reviewSubmissionSchema,
  teacherProgressQuerySchema,
  teacherReportsQuerySchema,
  updateAssignmentSchema,
} from '../validators/teacher.validator';

const router = Router();

router.use(authenticate);
router.use(authorizeRoles('teacher'));

router.get('/dashboard', getDashboard);
router.get('/students', getStudents);
router.get('/students/:id', validateRequest({ params: idParamSchema }), getStudentDetails);
router.get('/roster-candidates', getRosterCandidates);

router.get(
  '/assignments',
  validateRequest({ query: listAssignmentsQuerySchema }),
  getAssignments
);
router.post(
  '/assignments',
  validateRequest({ body: createAssignmentSchema }),
  postAssignment
);
router.patch(
  '/assignments/:id',
  validateRequest({ params: idParamSchema, body: updateAssignmentSchema }),
  patchAssignment
);

router.get(
  '/progress',
  validateRequest({ query: teacherProgressQuerySchema }),
  getProgress
);
router.get(
  '/reports',
  validateRequest({ query: teacherReportsQuerySchema }),
  getReports
);
router.get(
  '/reports/export',
  validateRequest({ query: teacherReportsQuerySchema }),
  exportReports
);

router.get(
  '/submissions',
  validateRequest({ query: listSubmissionsQuerySchema }),
  getSubmissions
);
router.get(
  '/submissions/:id',
  validateRequest({ params: idParamSchema }),
  getSubmission
);
router.patch(
  '/submissions/:id/review',
  validateRequest({ params: idParamSchema, body: reviewSubmissionSchema }),
  patchSubmissionReview
);

export default router;
