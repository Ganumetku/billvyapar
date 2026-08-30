/**
 * Shared Multi-Business Tenant & Workspace Isolation Utility for BillVyapar
 * Supports multiple business profiles/GSTINs under a single user account.
 */

export function getBaseTenantId() {
  try {
    const activeSession = localStorage.getItem('gst_app_active_session');
    if (activeSession) {
      const parsed = JSON.parse(activeSession);
      if (parsed.email) {
        const cleanEmail = parsed.email.toLowerCase().trim();
        return 'user_' + btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
      }
      if (parsed.uid) {
        const cleanUid = parsed.uid.replace(/^user_/, '');
        return 'user_' + cleanUid;
      }
    }
    const demoToken = localStorage.getItem('demo_token');
    if (demoToken) {
      const clean = demoToken.replace(/^token_/, '').replace(/^user_/, '');
      return 'user_' + clean;
    }
  } catch (e) {}
  return 'default_tenant';
}

export function getActiveBusinessId() {
  try {
    return localStorage.getItem('billvyapar_active_business_id') || 'default';
  } catch (e) {
    return 'default';
  }
}

export function getTenantId() {
  const base = getBaseTenantId();
  const activeBiz = getActiveBusinessId();
  if (!activeBiz || activeBiz === 'default' || activeBiz === 'primary') {
    return base;
  }
  return `${base}_${activeBiz}`;
}

export function setActiveBusiness(bizId) {
  try {
    localStorage.setItem('billvyapar_active_business_id', bizId);
    window.dispatchEvent(new CustomEvent('billvyapar_business_switched', { detail: { businessId: bizId } }));
  } catch (e) {}
}

export function getBusinessProfilesList() {
  try {
    const base = getBaseTenantId();
    const key = `billvyapar_businesses_${base}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }

    // Default to the main business profile if list not created yet
    const cloudRaw = localStorage.getItem('billvyapar_cloud_db_v2');
    let mainProfile = null;
    if (cloudRaw) {
      const store = JSON.parse(cloudRaw);
      mainProfile = store.profiles?.[base] || store.profiles?.['default_tenant'] || null;
    }

    const defaultBiz = {
      id: 'default',
      businessName: mainProfile?.businessName || 'Primary Business',
      legalName: mainProfile?.legalName || '',
      gstin: mainProfile?.gstin || '',
      stateCode: mainProfile?.stateCode || '27',
      stateName: mainProfile?.stateName || 'Maharashtra',
      city: mainProfile?.city || '',
      phone: mainProfile?.phone || '',
      email: mainProfile?.email || '',
      isPrimary: true
    };

    localStorage.setItem(key, JSON.stringify([defaultBiz]));
    return [defaultBiz];
  } catch (e) {
    return [{ id: 'default', businessName: 'Primary Business', gstin: '', isPrimary: true }];
  }
}

export function saveBusinessProfileToRegistry(businessData) {
  try {
    const base = getBaseTenantId();
    const key = `billvyapar_businesses_${base}`;
    const list = getBusinessProfilesList();
    const bizId = businessData.id || `biz_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;

    const newRecord = {
      ...businessData,
      id: bizId,
      updatedAt: new Date().toISOString()
    };

    const existingIndex = list.findIndex(b => b.id === bizId);
    let updatedList;
    if (existingIndex !== -1) {
      updatedList = list.map(b => b.id === bizId ? { ...b, ...newRecord } : b);
    } else {
      updatedList = [...list, newRecord];
    }

    localStorage.setItem(key, JSON.stringify(updatedList));
    window.dispatchEvent(new CustomEvent('billvyapar_business_list_updated', { detail: { businesses: updatedList } }));
    return newRecord;
  } catch (e) {
    console.error('Error saving business profile to registry:', e);
    return businessData;
  }
}

export function deleteBusinessProfileFromRegistry(bizId) {
  try {
    if (bizId === 'default') return false;
    const base = getBaseTenantId();
    const key = `billvyapar_businesses_${base}`;
    const list = getBusinessProfilesList();
    const filtered = list.filter(b => b.id !== bizId);
    localStorage.setItem(key, JSON.stringify(filtered));

    if (getActiveBusinessId() === bizId) {
      setActiveBusiness('default');
    }

    window.dispatchEvent(new CustomEvent('billvyapar_business_list_updated', { detail: { businesses: filtered } }));
    return true;
  } catch (e) {
    return false;
  }
}
