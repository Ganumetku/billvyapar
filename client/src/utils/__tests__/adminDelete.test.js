import { describe, it, expect, vi } from 'vitest';
import {
  ADMIN_DELETE_CONFIRM_TEXT,
  isDeleteConfirmationValid,
  isProtectedOwnerAccount,
  deleteAdminUserInSupabase
} from '../adminActions';

describe('Admin user deletion helpers', () => {
  it('validates the exact GitHub-style Yes Delete confirmation text', () => {
    expect(ADMIN_DELETE_CONFIRM_TEXT).toBe('Yes Delete');
    expect(isDeleteConfirmationValid('Yes Delete')).toBe(true);
    expect(isDeleteConfirmationValid('')).toBe(false);
    expect(isDeleteConfirmationValid('yes delete')).toBe(false);
    expect(isDeleteConfirmationValid('Yes Delete ')).toBe(false);
    expect(isDeleteConfirmationValid('delete')).toBe(false);
  });

  it('protects owner admin emails and currently logged-in admin account from deletion', () => {
    expect(isProtectedOwnerAccount({ email: 'ganeshmetku7832@gmail.com', userId: 'u1' })).toBe(true);
    expect(isProtectedOwnerAccount({ email: 'GANESH.TECHNICUL@gmail.com', userId: 'u2' })).toBe(true);
    expect(
      isProtectedOwnerAccount(
        { email: 'shop@example.com', userId: 'u3' },
        { id: 'u3', email: 'other@example.com' }
      )
    ).toBe(true);
    expect(
      isProtectedOwnerAccount(
        { email: 'perf_after@example.com', userId: 'u4' },
        { id: 'admin-1', email: 'ganeshmetku7832@gmail.com' }
      )
    ).toBe(false);
  });

  it('uses admin_delete_user RPC when installed and deletes auth.users cleanly', async () => {
    const rpcMock = vi.fn().mockResolvedValue({ data: { deleted: true, user_id: 'test-u1' }, error: null });
    const client = { rpc: rpcMock };

    const res = await deleteAdminUserInSupabase(client, 'test-u1', {
      currentUser: { id: 'owner-1', email: 'ganeshmetku7832@gmail.com' }
    });

    expect(rpcMock).toHaveBeenCalledWith('admin_delete_user', { target_user_id: 'test-u1' });
    expect(res).toMatchObject({ success: true, fullAuthDelete: true });
  });

  it('refuses deleting protected owner even via direct deleteAdminUserInSupabase call', async () => {
    const rpcMock = vi.fn();
    const client = { rpc: rpcMock };

    const res = await deleteAdminUserInSupabase(client, 'owner-1', {
      currentUser: { id: 'owner-1', email: 'ganeshmetku7832@gmail.com' }
    });

    expect(res.success).toBe(false);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('falls back to deleting tenant rows when admin_delete_user RPC does not exist yet', async () => {
    const rpcMock = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Could not find the function public.admin_delete_user' }
    });

    const deletedTables = [];
    const fromMock = vi.fn((table) => ({
      delete: () => ({
        eq: (_col, val) => {
          deletedTables.push({ table, val });
          if (table === 'business_profiles') {
            return {
              select: () => Promise.resolve({ data: [{ user_id: val }], error: null })
            };
          }
          return Promise.resolve({ error: null });
        }
      })
    }));

    const res = await deleteAdminUserInSupabase(
      { rpc: rpcMock, from: fromMock },
      'test-u2',
      { currentUser: { id: 'owner-1', email: 'ganeshmetku7832@gmail.com' } }
    );

    expect(res.success).toBe(true);
    expect(res.fullAuthDelete).toBe(false);
    expect(deletedTables.map((d) => d.table)).toContain('business_profiles');
    expect(deletedTables.map((d) => d.table)).toContain('invoices');
  });

  it('surfaces needsSqlSetup when RLS blocks deleting business_profiles row', async () => {
    const rpcMock = vi.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Could not find the function public.admin_delete_user' }
    });

    const fromMock = vi.fn((table) => ({
      delete: () => ({
        eq: () => {
          if (table === 'business_profiles') {
            return {
              select: () => Promise.resolve({ data: [], error: null })
            };
          }
          return Promise.resolve({ error: null });
        }
      })
    }));

    const res = await deleteAdminUserInSupabase(
      { rpc: rpcMock, from: fromMock },
      'test-u3',
      { currentUser: { id: 'owner-1', email: 'ganeshmetku7832@gmail.com' } }
    );

    expect(res.success).toBe(false);
    expect(res.needsSqlSetup).toBe(true);
  });
});
