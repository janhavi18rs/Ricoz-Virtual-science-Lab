import { Router } from 'express';
import {
  exportReports,
  getAssignmentDetails,
  getDashboard,
  getReports,
  getSubmission,
  getSubmissions,
  patchSubmissionDraft,
  postRestartSubmission,
  postStartSession,
  postSubmitExperiment,
} from '../controllers/student.controller';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { idParamSchema } from '../validators/common.validator';
import {
  listStudentSubmissionsQuerySchema,
  startSubmissionSchema,
  studentReportsQuerySchema,
  submitExperimentSchema,
  updateSubmissionDraftSchema,
} from '../validators/student.validator';

const router = Router();

router.use(authenticate);
router.use(authorizeRoles('student'));

router.get('/dashboard', getDashboard);
router.get(
  '/reports',
  validateRequest({ query: studentReportsQuerySchema }),
  getReports
);
router.get(
  '/reports/export',
  validateRequest({ query: studentReportsQuerySchema }),
  exportReports
);
router.get(
  '/assignments/:id',
  validateRequest({ params: idParamSchema }),
  getAssignmentDetails
);

router.post(
  '/submissions/start',
  validateRequest({ body: startSubmissionSchema }),
  postStartSession
);
router.get(
  '/submissions',
  validateRequest({ query: listStudentSubmissionsQuerySchema }),
  getSubmissions
);
router.get(
  '/submissions/:id',
  validateRequest({ params: idParamSchema }),
  getSubmission
);
router.patch(
  '/submissions/:id',
  validateRequest({ params: idParamSchema, body: updateSubmissionDraftSchema }),
  patchSubmissionDraft
);
router.post(
  '/submissions/:id/restart',
  validateRequest({ params: idParamSchema }),
  postRestartSubmission
);
router.post(
  '/submissions/:id/submit',
  validateRequest({ params: idParamSchema, body: submitExperimentSchema }),
  postSubmitExperiment
);

export default router;
