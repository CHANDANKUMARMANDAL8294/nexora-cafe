import { AuditLog } from '../models/saasEntities.js';

export async function logAudit({ req = null, tenantId = null, actor = null, action, resourceType = '', resourceId = '', details = {} }) {
  try {
    const user = actor || req?.user || null;
    await AuditLog.create({
      tenantId: tenantId || user?.tenantId || null,
      actorUserId: user?._id || null,
      actorEmail: user?.email || 'system',
      actorRole: user?.role || 'system',
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      details,
      ipAddress: req?.ip || '',
    });
  } catch (err) {
    console.error('[AuditLog] Write failed:', err.message);
  }
}
