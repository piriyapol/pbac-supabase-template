import { NextResponse } from 'next/server';
import { logAuditEvent } from '@/lib/logger';

export async function POST(request: Request) {
  try {
    const { ipAddress, userAgent, path, reason, actorId, actorEmail } = await request.json();

    await logAuditEvent({
      actorId,
      actorEmail,
      ipAddress,
      userAgent,
      action: 'UNAUTHORIZED_ACCESS',
      status: 'failure',
      severity: 'warning',
      resourceType: 'system',
      metadata: { path, reason: reason || 'Missing token' }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to log anomaly:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
