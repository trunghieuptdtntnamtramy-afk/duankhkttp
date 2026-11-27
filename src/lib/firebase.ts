import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'trunghieuptdtntnamtramy@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Không thể kết nối tới Cloud Firestore. Vui lòng kiểm tra cấu hình mạng và Firebase.');
    }
    return false;
  }
}

export interface TranslatedAuthError {
  code: string;
  message: string;
  needsDomainSetup?: boolean;
  needsProviderSetup?: boolean;
}

export function translateFirebaseAuthError(error: unknown): TranslatedAuthError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error);

  if (code === 'auth/unauthorized-domain' || rawMessage.includes('auth/unauthorized-domain')) {
    return {
      code: 'auth/unauthorized-domain',
      message:
        'Tên miền hiện tại chưa được cấp phép trong Firebase Authentication (auth/unauthorized-domain). Vui lòng thêm tên miền này vào mục Authorized domains trong Firebase Console theo hướng dẫn bên dưới.',
      needsDomainSetup: true,
    };
  }

  if (code === 'auth/operation-not-allowed' || rawMessage.includes('auth/operation-not-allowed')) {
    return {
      code: 'auth/operation-not-allowed',
      message:
        'Phương thức đăng nhập Email/Mật khẩu hoặc Google chưa được bật trong Firebase Console > Authentication > Sign-in method.',
      needsProviderSetup: true,
    };
  }

  switch (code) {
    case 'auth/email-already-in-use':
      return {
        code,
        message: 'Địa chỉ Gmail này đã được đăng ký tài khoản. Vui lòng chuyển sang đăng nhập hoặc khôi phục mật khẩu.',
      };
    case 'auth/invalid-email':
      return {
        code,
        message: 'Địa chỉ email không đúng định dạng. Vui lòng kiểm tra lại.',
      };
    case 'auth/weak-password':
      return {
        code,
        message: 'Mật khẩu quá yếu. Vui lòng sử dụng mật khẩu có ít nhất 6 ký tự.',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message: 'Email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại thông tin đăng nhập.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message: 'Bạn đã thực hiện quá nhiều lần thử trong thời gian ngắn. Vui lòng đợi ít phút rồi thử lại.',
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: 'Cửa sổ đăng nhập Google đã được đóng trước khi hoàn tất.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: 'Trình duyệt đã chặn cửa sổ bật lên (Popup). Vui lòng cho phép popup cho trang web này để đăng nhập Google.',
      };
    case 'auth/requires-recent-login':
      return {
        code,
        message: 'Để đảm bảo an toàn, vui lòng đăng xuất và đăng nhập lại trước khi đổi mật khẩu.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Lỗi kết nối mạng tới máy chủ xác thực. Vui lòng kiểm tra đường truyền Internet.',
      };
    default:
      return {
        code: code || 'auth/unknown',
        message: `Đã xảy ra lỗi xác thực (${code || 'không xác định'}). Vui lòng thử lại hoặc liên hệ quản trị viên.`,
      };
  }
}

export function formatFirestoreErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Missing or insufficient permissions') || raw.includes('PERMISSION_DENIED')) {
    return 'Bạn chưa đủ quyền thực hiện thao tác này hoặc email chưa được xác minh. Vui lòng kiểm tra trạng thái tài khoản.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'Hệ thống cơ sở dữ liệu tạm thời đạt giới hạn lượt truy cập miễn phí trong ngày. Vui lòng thử lại vào ngày mai.';
  }
  return 'Không thể đồng bộ dữ liệu với hệ thống lúc này. Vui lòng kiểm tra kết nối và thử lại.';
}
