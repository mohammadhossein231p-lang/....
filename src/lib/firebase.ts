import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const authPersistenceReady = setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error('Failed to configure Firebase Auth persistence:', error);
});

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
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: Firestore client is offline.');
    }
  }
}

void testConnection();

export function mapAuthErrorToPersian(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'آدرس ایمیل واردشده معتبر نیست.';
    case 'auth/user-disabled':
      return 'این حساب کاربری غیرفعال شده است.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'ایمیل یا رمز عبور اشتباه است.';
    case 'auth/email-already-in-use':
      return 'این ایمیل قبلاً ثبت شده است. از بخش ورود استفاده کنید.';
    case 'auth/weak-password':
      return 'رمز عبور باید حداقل ۶ کاراکتر باشد.';
    case 'auth/too-many-requests':
      return 'تعداد تلاش‌ها زیاد بوده است. لطفاً کمی بعد دوباره امتحان کنید.';
    case 'auth/network-request-failed':
      return 'خطا در اتصال به اینترنت. لطفاً شبکه خود را بررسی کنید.';
    case 'auth/popup-closed-by-user':
      return 'پنجره ورود با گوگل بسته شد.';
    case 'auth/popup-blocked':
      return 'مرورگر پنجره بازشو (Popup) را مسدود کرده است. اجازه باز شدن پنجره را بدهید.';
    case 'auth/cancelled-popup-request':
      return 'درخواست ورود قبلی لغو شد.';
    case 'auth/operation-not-allowed':
      return 'ورود با ایمیل و رمز عبور در Firebase Console فعال نشده است. می‌توانید همین الان با گوگل وارد شوید یا از بخش Authentication > Sign-in method آن را فعال کنید.';
    case 'auth/unauthorized-domain':
      return 'این دامنه در فهرست دامنه‌های مجاز Firebase Authentication ثبت نشده است.';
    case 'auth/requires-recent-login':
      return 'برای انجام این عملیات لطفاً یک‌بار خارج شوید و دوباره وارد شوید.';
    default:
      return error instanceof Error && error.message
        ? 'خطا در احراز هویت. لطفاً دوباره تلاش کنید.'
        : 'خطای ناشناخته در احراز هویت رخ داد.';
  }
}

export function extractFriendlyFirestoreError(error: unknown): string {
  if (error instanceof Error) {
    const raw = error.message;
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      if (parsed.error?.includes('Quota exceeded')) {
        return 'سهمیه روزانه پایگاه داده به پایان رسیده است. لطفاً فردا دوباره تلاش کنید.';
      }
      if (
        parsed.error?.includes('Missing or insufficient permissions') ||
        parsed.error?.includes('permission-denied')
      ) {
        return 'دسترسی به این بخش مجاز نیست. لطفاً مطمئن شوید با حساب خود وارد شده‌اید.';
      }
      if (parsed.error?.includes('client is offline')) {
        return 'ارتباط با سرور ابری برقرار نیست. اتصال اینترنت خود را بررسی کنید.';
      }
    } catch {
      if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
        return 'دسترسی به این بخش مجاز نیست.';
      }
    }
  }
  return 'خطا در ذخیره یا دریافت اطلاعات ابری رخ داد.';
}
