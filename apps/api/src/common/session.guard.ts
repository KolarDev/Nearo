import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request } from 'express';
import { getAuth } from '../auth';
export type SessionRequest = Request & { userId: string };
@Injectable()
export class SessionGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const session = await getAuth().api.getSession({
      headers: fromNodeHeaders(request.headers),
    });
    if (!session?.user?.id) throw new UnauthorizedException();
    request.userId = session.user.id;
    return true;
  }
}
