import 'express-session';
import type { IUser, UserRole } from '../models/user.model';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    userRole?: UserRole;
    csrfToken?: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}
