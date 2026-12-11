import { Request, Response } from 'express';
import { sendSuccess } from '../utils/apiResponse';

export function verifyRoleScope(expectedScope: string) {
  return (req: Request, res: Response): Response => {
    return sendSuccess(
      res,
      {
        scope: expectedScope,
        userId: req.user!.id,
        role: req.user!.role,
        schoolId: req.user!.schoolId,
      },
      200,
      `Authorized for ${expectedScope} scope`
    );
  };
}
