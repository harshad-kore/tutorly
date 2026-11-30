/**
 * Firebase Storage helpers for study-material uploads (falls back to local data URLs when unconfigured).
 */
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage, isFirebaseConfigured } from '../config/firebase';
import { localFiles } from './local-backend';

export async function uploadFile(path: string, file: File): Promise<string> {
  if (!isFirebaseConfigured || !storage) {
    return localFiles.uploadFile(path, file);
  }
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

export async function deleteFile(path: string): Promise<void> {
  if (!isFirebaseConfigured || !storage || !path) return;
  try {
    await deleteObject(ref(storage, path));
  } catch {
    // ignore – file may already be gone
  }
}
