export const ADMIN_DELETE_CONFIRM_TEXT = 'Yes Delete';

export const PROTECTED_OWNER_EMAILS = [
  'ganeshmetku7832@gmail.com',
  'ganesh.technicul@gmail.com',
  'developertechx@gmail.com'
];

export const ADMIN_DELETE_USER_SQL = `-- Run once in Supabase SQL Editor to allow Admin Panel to permanently delete users (including auth.users)
CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id UUID)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    caller_email TEXT := LOWER(COALESCE(auth.jwt()->>'email', ''));
    target_email TEXT;
    is_caller_admin BOOLEAN := (
        caller_email IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com', 'developertechx@gmail.com')
        OR COALESCE(auth.jwt()->'app_metadata'->>'role', '') = 'admin'
        OR COALESCE(auth.jwt()->'user_metadata'->>'role', '') = 'admin'
    );
BEGIN
    IF NOT is_caller_admin THEN
        RAISE EXCEPTION 'Unauthorized: only owner admins can delete accounts';
    END IF;

    IF target_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Cannot delete your own active admin account';
    END IF;

    SELECT LOWER(COALESCE(email, '')) INTO target_email FROM auth.users WHERE id = target_user_id;
    IF target_email IN ('ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com', 'developertechx@gmail.com') THEN
        RAISE EXCEPTION 'Protected owner account cannot be deleted';
    END IF;

    DELETE FROM public.invoices WHERE user_id = target_user_id;
    DELETE FROM public.customers WHERE user_id = target_user_id;
    DELETE FROM public.items WHERE user_id = target_user_id;
    DELETE FROM public.subscriptions WHERE user_id = target_user_id;
    DELETE FROM public.business_profiles WHERE user_id = target_user_id;
    DELETE FROM public.contact_tickets WHERE user_id = target_user_id;
    DELETE FROM auth.users WHERE id = target_user_id;

    RETURN jsonb_build_object('deleted', true, 'user_id', target_user_id);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_user(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(UUID) TO authenticated;`;

export function isDeleteConfirmationValid(value) {
  return String(value ?? '') === ADMIN_DELETE_CONFIRM_TEXT;
}

export function isProtectedOwnerAccount(user, currentUser = null, extraAdminEmail = '') {
  if (!user) return false;
  const targetEmail = String(user.email || '').toLowerCase().trim();
  const currentEmail = String(currentUser?.email || '').toLowerCase().trim();
  const normalizedExtra = String(extraAdminEmail || '').toLowerCase().trim();
  const targetId = String(user.userId || user.id || user.uid || '').trim();
  const currentId = String(currentUser?.id || currentUser?.uid || '').trim();

  if (targetId && currentId && targetId === currentId) return true;
  if (targetEmail && currentEmail && targetEmail === currentEmail) return true;
  if (targetEmail && normalizedExtra && targetEmail === normalizedExtra) return true;
  return PROTECTED_OWNER_EMAILS.includes(targetEmail);
}

function isRpcMissingError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST202' ||
    code === '42883' ||
    msg.includes('could not find the function') ||
    (msg.includes('admin_delete_user') && msg.includes('does not exist'))
  );
}

/**
 * Deletes a user account from Supabase for Owner Admin Panel.
 * Uses SECURITY DEFINER RPC `admin_delete_user` first (deletes auth.users + cascades),
 * and falls back to RLS-scoped direct table deletion when the SQL RPC has not been installed.
 */
export async function deleteAdminUserInSupabase(supabaseClient, targetUserId, options = {}) {
  const cleanUserId = String(targetUserId || '').trim();
  if (!cleanUserId) {
    return { success: false, error: 'Invalid user ID.' };
  }

  const { currentUser = null, targetUser = null } = options;
  if (
    isProtectedOwnerAccount(
      targetUser || { userId: cleanUserId },
      currentUser
    )
  ) {
    return { success: false, error: 'Protected owner account cannot be deleted.' };
  }

  if (!supabaseClient) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  // 1. Preferred path: full cascade including auth.users via SECURITY DEFINER RPC
  try {
    const { data: rpcData, error: rpcError } = await supabaseClient.rpc('admin_delete_user', {
      target_user_id: cleanUserId
    });

    if (!rpcError) {
      return {
        success: true,
        fullAuthDelete: true,
        data: rpcData,
        message: 'User account and all GST records permanently deleted.'
      };
    }

    if (!isRpcMissingError(rpcError)) {
      return {
        success: false,
        error: rpcError.message || 'Failed to delete user via admin RPC.'
      };
    }
  } catch (err) {
    return { success: false, error: err?.message || 'Admin delete request failed.' };
  }

  // 2. Fallback path: delete user rows via admin RLS policies
  const tablesToClean = ['invoices', 'subscriptions', 'contact_tickets', 'customers', 'items'];
  for (const table of tablesToClean) {
    try {
      await supabaseClient.from(table).delete().eq('user_id', cleanUserId);
    } catch (_) {}
  }

  try {
    const { data: deletedProfiles, error: profileErr } = await supabaseClient
      .from('business_profiles')
      .delete()
      .eq('user_id', cleanUserId)
      .select('user_id');

    if (profileErr || !Array.isArray(deletedProfiles) || deletedProfiles.length === 0) {
      return {
        success: false,
        needsSqlSetup: true,
        error:
          profileErr?.message ||
          'Database RLS ne profile delete block kiya. Ek baar Supabase SQL Editor mein admin_delete_user function run karein.'
      };
    }

    return {
      success: true,
      fullAuthDelete: false,
      message: 'User profile, subscription & invoices Admin Panel se delete ho gaye.'
    };
  } catch (err) {
    return {
      success: false,
      needsSqlSetup: true,
      error: err?.message || 'Failed to delete business profile.'
    };
  }
}
