import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  auth,
  defaultAuth,
  defaultDb,
  isFirebaseConfigured,
  getDedicatedTenantFirebase,
  switchActiveTenantDb,
  resetActiveTenantDb
} from '../firebase/config';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const isSuperAdminEmail = (email) => {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  const envAdmin = (import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'mahin.webservice@gmail.com')
    .trim()
    .toLowerCase();
  return clean === envAdmin || clean === 'mahin.webservice@gmail.com';
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const imp = sessionStorage.getItem('webcms_impersonation');
      if (imp) return JSON.parse(imp);
      const saved = localStorage.getItem('webcms_user_profile');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(defaultAuth, async (user) => {
      if (!user) {
        // Keep active impersonation or dedicated tenant session if any?
        // If no user on defaultAuth, check if dedicated auth session is stored
        const savedProfileRaw = localStorage.getItem('webcms_user_profile');
        if (!savedProfileRaw) {
          setCurrentUser(null);
          setUserProfile(null);
        }
        setLoading(false);
        return;
      }

      setCurrentUser(user);

      // Check active impersonation first
      const impRaw = sessionStorage.getItem('webcms_impersonation');
      if (impRaw) {
        try {
          const imp = JSON.parse(impRaw);
          if (imp?.isImpersonating && imp?.tenantId) {
            if (imp.databaseType === 'Dedicated' && imp.dedicatedFirebaseConfig?.projectId) {
              const ded = getDedicatedTenantFirebase(imp.dedicatedFirebaseConfig, imp.tenantId);
              switchActiveTenantDb(ded.db, ded.auth, imp.tenantId);
            }
            setUserProfile(imp);
            setLoading(false);
            return;
          }
        } catch {
          // ignore
        }
      }

      try {
        const userSnap = await getDoc(doc(defaultDb, 'users', user.uid));
        let profile = null;
        if (userSnap.exists()) {
          profile = userSnap.data();
        } else if (isSuperAdminEmail(user.email)) {
          profile = {
            uid: user.uid,
            email: user.email,
            role: 'super_admin',
            createdAt: new Date().toISOString()
          };
          await setDoc(doc(defaultDb, 'users', user.uid), profile, { merge: true }).catch(() => {});
        }

        if (profile?.tenantId) {
          const tSnap = await getDoc(doc(defaultDb, 'tenants', profile.tenantId));
          if (tSnap.exists()) {
            const tData = tSnap.data();
            if (tData.databaseType === 'Dedicated' && tData.dedicatedFirebaseConfig?.projectId) {
              const ded = getDedicatedTenantFirebase(tData.dedicatedFirebaseConfig, profile.tenantId);
              switchActiveTenantDb(ded.db, ded.auth, profile.tenantId);
            }
          }
        }

        if (profile) {
          setUserProfile(profile);
          localStorage.setItem('webcms_user_profile', JSON.stringify(profile));
        }
      } catch (err) {
        console.error('Auth profile fetch error:', err);
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  /**
   * Super Admin Login (/mahinerp)
   */
  const loginSuperAdmin = async (email, password) => {
    if (!isFirebaseConfigured()) {
      // Local Demo Super Admin fallback if .env is not yet configured
      if (isSuperAdminEmail(email) && password === '123456') {
        const demoProfile = { uid: 'demo-super', email, role: 'super_admin', isDemo: true };
        setCurrentUser({ uid: 'demo-super', email });
        setUserProfile(demoProfile);
        localStorage.setItem('webcms_user_profile', JSON.stringify(demoProfile));
        return { success: true };
      }
      throw new Error('Firebase .env কনফিগার করা নেই। ডেমো টেস্টের জন্য mahin.webservice@gmail.com / 123456 ব্যবহার করুন অথবা .env.local সেট করুন।');
    }

    resetActiveTenantDb();
    sessionStorage.removeItem('webcms_impersonation');

    const cred = await signInWithEmailAndPassword(defaultAuth, email.trim(), password);
    const user = cred.user;

    const uSnap = await getDoc(doc(defaultDb, 'users', user.uid));
    const uData = uSnap.exists() ? uSnap.data() : null;

    const isSuper = uData?.role === 'super_admin' || isSuperAdminEmail(user.email);
    if (!isSuper) {
      await signOut(defaultAuth);
      throw new Error('এই অ্যাকাউন্টটির সুপার এডমিন অনুমতি নেই! ক্লায়েন্ট প্যানেলের জন্য /weberp ব্যবহার করুন।');
    }

    const profile = uData || { uid: user.uid, email: user.email, role: 'super_admin' };
    if (!uSnap.exists()) {
      await setDoc(doc(defaultDb, 'users', user.uid), profile, { merge: true });
    }

    setCurrentUser(user);
    setUserProfile(profile);
    localStorage.setItem('webcms_user_profile', JSON.stringify(profile));
    return { success: true };
  };

  /**
   * Super Admin initial signup (only allowed for VITE_SUPER_ADMIN_EMAIL)
   */
  const signupSuperAdmin = async (email, password) => {
    if (!isSuperAdminEmail(email)) {
      throw new Error('শুধুমাত্র নির্ধারিত সুপার এডমিন ইমেইল দিয়ে অ্যাকাউন্ট তৈরি করা যাবে।');
    }
    const cred = await createUserWithEmailAndPassword(defaultAuth, email.trim(), password);
    const profile = {
      uid: cred.user.uid,
      email: cred.user.email,
      role: 'super_admin',
      createdAt: new Date().toISOString()
    };
    await setDoc(doc(defaultDb, 'users', cred.user.uid), profile, { merge: true });
    setCurrentUser(cred.user);
    setUserProfile(profile);
    localStorage.setItem('webcms_user_profile', JSON.stringify(profile));
    return { success: true };
  };

  /**
   * Client Admin Login (/weberp)
   */
  const loginClientAdmin = async (tenantId, email, password) => {
    const cleanTenantId = (tenantId || '').trim().toLowerCase();
    const cleanEmail = (email || '').trim().toLowerCase();

    if (!cleanTenantId || !cleanEmail || !password) {
      throw new Error('টেন্যান্ট আইডি, ইমেইল এবং পাসওয়ার্ড দিন।');
    }

    if (!isFirebaseConfigured()) {
      // Demo mode client login
      const demoProfile = {
        uid: `demo-${cleanTenantId}`,
        email: cleanEmail,
        role: 'client_admin',
        tenantId: cleanTenantId,
        brandNameBn: 'ডেমো একাডেমি',
        preset: cleanTenantId.includes('coach') ? 'coaching' : 'course',
        isDemo: true
      };
      setCurrentUser({ uid: demoProfile.uid, email: cleanEmail });
      setUserProfile(demoProfile);
      localStorage.setItem('webcms_user_profile', JSON.stringify(demoProfile));
      localStorage.setItem('lastTenantId', cleanTenantId);
      return { success: true };
    }

    sessionStorage.removeItem('webcms_impersonation');

    // 1. Verify tenant in central registry
    const tSnap = await getDoc(doc(defaultDb, 'tenants', cleanTenantId));
    if (!tSnap.exists()) {
      throw new Error('ভুল টেন্যান্ট আইডি! এই কোডের কোনো ক্লায়েন্ট পাওয়া যায়নি।');
    }
    const tData = tSnap.data();
    if (tData.status === 'Suspended') {
      throw new Error('এই অ্যাকাউন্টটি সাময়িকভাবে স্থগিত রয়েছে। সুপার এডমিনের সাথে যোগাযোগ করুন।');
    }

    // 2. Determine target Auth (Shared or Dedicated Firebase)
    let targetAuth = defaultAuth;
    if (tData.databaseType === 'Dedicated' && tData.dedicatedFirebaseConfig?.projectId) {
      const ded = getDedicatedTenantFirebase(tData.dedicatedFirebaseConfig, cleanTenantId);
      switchActiveTenantDb(ded.db, ded.auth, cleanTenantId);
      // Try signing into dedicated auth first, or fallback to defaultAuth
      targetAuth = ded.auth || defaultAuth;
    } else {
      resetActiveTenantDb();
    }

    let cred;
    try {
      cred = await signInWithEmailAndPassword(targetAuth, cleanEmail, password);
    } catch (err) {
      // Fallback to defaultAuth if client user was created in primary Firebase Auth
      if (targetAuth !== defaultAuth) {
        cred = await signInWithEmailAndPassword(defaultAuth, cleanEmail, password);
      } else {
        throw err;
      }
    }

    const user = cred.user;

    // Verify user belongs to this tenant (or matches tenant adminEmail)
    const uSnap = await getDoc(doc(defaultDb, 'users', user.uid));
    const uData = uSnap.exists() ? uSnap.data() : null;

    const matchesTenant =
      uData?.tenantId === cleanTenantId ||
      (tData.adminEmail && tData.adminEmail.toLowerCase() === cleanEmail);

    if (!matchesTenant && uData?.role !== 'super_admin') {
      await signOut(targetAuth).catch(() => {});
      throw new Error('এই ইমেইলটি উক্ত টেন্যান্টের অ্যাডমিন হিসেবে অনুমোদিত নয়।');
    }

    const profile = {
      uid: user.uid,
      email: user.email,
      role: 'client_admin',
      tenantId: cleanTenantId,
      brandNameBn: tData.brandNameBn || '',
      brandNameEn: tData.brandNameEn || '',
      preset: tData.preset || 'course',
      databaseType: tData.databaseType || 'Shared'
    };

    setCurrentUser(user);
    setUserProfile(profile);
    localStorage.setItem('webcms_user_profile', JSON.stringify(profile));
    localStorage.setItem('lastTenantId', cleanTenantId);
    return { success: true };
  };

  /**
   * Super Admin 1-Click Impersonation into a Client Admin Dashboard
   */
  const impersonateTenant = async (tenantData) => {
    if (!tenantData?.tenantId) return;
    if (tenantData.databaseType === 'Dedicated' && tenantData.dedicatedFirebaseConfig?.projectId) {
      const ded = getDedicatedTenantFirebase(tenantData.dedicatedFirebaseConfig, tenantData.tenantId);
      switchActiveTenantDb(ded.db, ded.auth, tenantData.tenantId);
    } else {
      resetActiveTenantDb();
    }

    const impProfile = {
      uid: currentUser?.uid || 'super-impersonator',
      email: currentUser?.email || 'superadmin',
      role: 'client_admin',
      tenantId: tenantData.tenantId,
      brandNameBn: tenantData.brandNameBn || '',
      brandNameEn: tenantData.brandNameEn || '',
      preset: tenantData.preset || 'course',
      databaseType: tenantData.databaseType || 'Shared',
      dedicatedFirebaseConfig: tenantData.dedicatedFirebaseConfig || null,
      isImpersonating: true,
      originalRole: 'super_admin'
    };

    sessionStorage.setItem('webcms_impersonation', JSON.stringify(impProfile));
    setUserProfile(impProfile);
    return true;
  };

  const exitImpersonation = async () => {
    sessionStorage.removeItem('webcms_impersonation');
    resetActiveTenantDb();
    if (currentUser && isFirebaseConfigured()) {
      const uSnap = await getDoc(doc(defaultDb, 'users', currentUser.uid));
      const profile = uSnap.exists()
        ? uSnap.data()
        : { uid: currentUser.uid, email: currentUser.email, role: 'super_admin' };
      setUserProfile(profile);
      localStorage.setItem('webcms_user_profile', JSON.stringify(profile));
    } else {
      setUserProfile({ uid: 'demo-super', email: 'mahin.webservice@gmail.com', role: 'super_admin', isDemo: true });
    }
  };

  const logout = async () => {
    resetActiveTenantDb();
    sessionStorage.removeItem('webcms_impersonation');
    localStorage.removeItem('webcms_user_profile');
    setCurrentUser(null);
    setUserProfile(null);
    try {
      await signOut(defaultAuth);
      await signOut(auth);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userProfile,
        loading,
        loginSuperAdmin,
        signupSuperAdmin,
        loginClientAdmin,
        impersonateTenant,
        exitImpersonation,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
