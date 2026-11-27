import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  updatePassword,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  OperationType,
  handleFirestoreError,
  testFirestoreConnection,
  translateFirebaseAuthError,
  TranslatedAuthError,
} from '../lib/firebase';
import { SystemConfig, UserPII, UserProfile } from '../types/edusmart';

export interface StudentRegistrationInput {
  fullName: string;
  birthDate: string;
  className: string;
  phone: string;
  email: string;
  password: string;
}

export interface TeacherRegistrationInput {
  fullName: string;
  birthDate: string;
  homeroomClass: string;
  subject: string;
  phone: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  pii: UserPII | null;
  systemConfig: SystemConfig;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isApprovedTeacher: boolean;
  authReady: boolean;
  firestoreConnected: boolean;
  authError: TranslatedAuthError | null;
  clearAuthError: () => void;
  registerStudent: (data: StudentRegistrationInput) => Promise<void>;
  registerTeacher: (data: TeacherRegistrationInput) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<{ needsOnboarding: boolean }>;
  completeGoogleOnboarding: (
    role: 'student' | 'teacher',
    details: {
      fullName: string;
      birthDate: string;
      phone: string;
      className?: string;
      homeroomClass?: string;
      subject?: string;
    }
  ) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  requestPasswordReset: (email: string) => Promise<void>;
  changeUserPassword: (newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
}

const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  aiEnabled: true,
  aiSystemGuidance:
    'Luôn ưu tiên gợi ý từng bước, đặt câu hỏi định hướng và khuyến khích học sinh tự kiểm chứng lại trong sách giáo khoa GDPT 2018.',
  announcementBanner: '',
  academicYear: '2025–2026',
  supportEmail: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  updatedBy: 'system',
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pii, setPii] = useState<UserPII | null>(null);
  const [adminDocRole, setAdminDocRole] = useState<'admin' | 'super_admin' | null>(null);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(DEFAULT_SYSTEM_CONFIG);
  const [authReady, setAuthReady] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(true);
  const [authError, setAuthError] = useState<TranslatedAuthError | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  useEffect(() => {
    testFirestoreConnection().then((ok) => setFirestoreConnected(ok));
  }, []);

  useEffect(() => {
    let unsubProfile: (() => void) | undefined;
    let unsubPii: (() => void) | undefined;
    let unsubAdmin: (() => void) | undefined;
    let unsubConfig: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) unsubProfile();
      if (unsubPii) unsubPii();
      if (unsubAdmin) unsubAdmin();
      if (unsubConfig) unsubConfig();

      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setPii(null);
        setAdminDocRole(null);
        setSystemConfig(DEFAULT_SYSTEM_CONFIG);
        setAuthReady(true);
        return;
      }

      const uid = firebaseUser.uid;

      unsubProfile = onSnapshot(
        doc(db, 'users', uid),
        async (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setProfile(data);
            if (firebaseUser.emailVerified && !data.emailVerified) {
              try {
                await updateDoc(doc(db, 'users', uid), {
                  emailVerified: true,
                  updatedAt: serverTimestamp(),
                });
              } catch {
                // Non-blocking sync
              }
            }
          } else {
            setProfile(null);
          }
          setAuthReady(true);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${uid}`);
        }
      );

      unsubPii = onSnapshot(
        doc(db, 'users', uid, 'private', 'pii'),
        (snap) => {
          setPii(snap.exists() ? (snap.data() as UserPII) : null);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${uid}/private/pii`);
        }
      );

      unsubAdmin = onSnapshot(
        doc(db, 'admins', uid),
        (snap) => {
          if (snap.exists()) {
            const role = (snap.data() as { role?: 'admin' | 'super_admin' }).role;
            setAdminDocRole(role ?? 'admin');
          } else {
            setAdminDocRole(null);
          }
        },
        () => {
          setAdminDocRole(null);
        }
      );

      unsubConfig = onSnapshot(
        doc(db, 'systemConfig', 'main'),
        (snap) => {
          if (snap.exists()) {
            setSystemConfig(snap.data() as SystemConfig);
          } else {
            setSystemConfig(DEFAULT_SYSTEM_CONFIG);
          }
        },
        () => {
          setSystemConfig(DEFAULT_SYSTEM_CONFIG);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubPii) unsubPii();
      if (unsubAdmin) unsubAdmin();
      if (unsubConfig) unsubConfig();
    };
  }, []);

  const isBootstrappedSuperAdmin = Boolean(
    user?.email &&
      user.email.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL &&
      user.emailVerified
  );

  const isSuperAdmin = Boolean(
    isBootstrappedSuperAdmin ||
      (user?.emailVerified && (adminDocRole === 'super_admin' || profile?.role === 'super_admin'))
  );

  const isAdmin = Boolean(
    isSuperAdmin ||
      (user?.emailVerified && (adminDocRole === 'admin' || profile?.role === 'admin'))
  );

  const isApprovedTeacher = Boolean(
    user?.emailVerified &&
      profile?.role === 'teacher' &&
      profile?.approvalStatus === 'approved'
  );

  const registerStudent = async (data: StudentRegistrationInput) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
      const uid = cred.user.uid;
      await sendEmailVerification(cred.user);

      try {
        await setDoc(doc(db, 'users', uid), {
          uid,
          fullName: data.fullName.trim(),
          role: 'student',
          approvalStatus: 'approved',
          className: data.className.trim(),
          emailVerified: cred.user.emailVerified,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'users', uid, 'private', 'pii'), {
          uid,
          email: data.email.trim(),
          phone: data.phone.trim(),
          birthDate: data.birthDate,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.CREATE, `users/${uid}`);
      }
    } catch (err) {
      const translated = translateFirebaseAuthError(err);
      setAuthError(translated);
      throw new Error(translated.message);
    }
  };

  const registerTeacher = async (data: TeacherRegistrationInput) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
      const uid = cred.user.uid;
      await sendEmailVerification(cred.user);

      try {
        await setDoc(doc(db, 'users', uid), {
          uid,
          fullName: data.fullName.trim(),
          role: 'teacher',
          approvalStatus: 'pending',
          homeroomClass: data.homeroomClass.trim(),
          assignedClasses: [],
          subject: data.subject.trim(),
          emailVerified: cred.user.emailVerified,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'users', uid, 'private', 'pii'), {
          uid,
          email: data.email.trim(),
          phone: data.phone.trim(),
          birthDate: data.birthDate,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.CREATE, `users/${uid}`);
      }
    } catch (err) {
      const translated = translateFirebaseAuthError(err);
      setAuthError(translated);
      throw new Error(translated.message);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const translated = translateFirebaseAuthError(err);
      setAuthError(translated);
      throw new Error(translated.message);
    }
  };

  const loginWithGoogle = async (): Promise<{ needsOnboarding: boolean }> => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const uid = cred.user.uid;
      const snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) {
        // If this is the bootstrapped Super Admin signing in with Google for the first time
        if (
          cred.user.email?.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL &&
          cred.user.emailVerified
        ) {
          await setDoc(doc(db, 'users', uid), {
            uid,
            fullName: cred.user.displayName || 'Quản trị viên hệ thống',
            role: 'super_admin',
            approvalStatus: 'approved',
            emailVerified: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', uid, 'private', 'pii'), {
            uid,
            email: cred.user.email,
            phone: '',
            birthDate: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return { needsOnboarding: false };
        }
        return { needsOnboarding: true };
      }
      return { needsOnboarding: false };
    } catch (err) {
      const translated = translateFirebaseAuthError(err);
      setAuthError(translated);
      throw new Error(translated.message);
    }
  };

  const completeGoogleOnboarding = async (
    role: 'student' | 'teacher',
    details: {
      fullName: string;
      birthDate: string;
      phone: string;
      className?: string;
      homeroomClass?: string;
      subject?: string;
    }
  ) => {
    if (!auth.currentUser) throw new Error('Không tìm thấy phiên đăng nhập Google.');
    const uid = auth.currentUser.uid;
    try {
      await setDoc(doc(db, 'users', uid), {
        uid,
        fullName: details.fullName.trim(),
        role,
        approvalStatus: role === 'student' ? 'approved' : 'pending',
        ...(role === 'student'
          ? { className: (details.className || '10A1').trim() }
          : {
              homeroomClass: (details.homeroomClass || 'Không áp dụng').trim(),
              assignedClasses: [],
              subject: (details.subject || 'Toán học').trim(),
            }),
        emailVerified: auth.currentUser.emailVerified,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', uid, 'private', 'pii'), {
        uid,
        email: auth.currentUser.email || '',
        phone: details.phone.trim(),
        birthDate: details.birthDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
    }
  };

  const resendVerificationEmail = async () => {
    setAuthError(null);
    if (!auth.currentUser) throw new Error('Vui lòng đăng nhập trước khi gửi lại email xác minh.');
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      const translated = translateFirebaseAuthError(err);
      setAuthError(translated);
      throw new Error(translated.message);
    }
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    if (refreshed.emailVerified && profile && !profile.emailVerified) {
      await updateDoc(doc(db, 'users', refreshed.uid), {
        emailVerified: true,
        updatedAt: serverTimestamp(),
      });
    }
    return refreshed.emailVerified;
  };

  const requestPasswordReset = async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const translated = translateFirebaseAuthError(err);
      setAuthError(translated);
      throw new Error(translated.message);
    }
  };

  const changeUserPassword = async (newPassword: string) => {
    setAuthError(null);
    if (!auth.currentUser) throw new Error('Vui lòng đăng nhập để đặt lại mật khẩu.');
    try {
      await updatePassword(auth.currentUser, newPassword);
    } catch (err) {
      const translated = translateFirebaseAuthError(err);
      setAuthError(translated);
      throw new Error(translated.message);
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        pii,
        systemConfig,
        isAdmin,
        isSuperAdmin,
        isApprovedTeacher,
        authReady,
        firestoreConnected,
        authError,
        clearAuthError,
        registerStudent,
        registerTeacher,
        loginWithEmail,
        loginWithGoogle,
        completeGoogleOnboarding,
        resendVerificationEmail,
        refreshVerificationStatus,
        requestPasswordReset,
        changeUserPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
