import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage } from './firebase.ts';
import { ResourceCategory } from '../types/lms.ts';

export const ALLOWED_EXTENSIONS: Record<ResourceCategory, string[]> = {
  pkt: ['.pkt', '.pka', '.zip', '.txt'],
  pdf: ['.pdf'],
  support: ['.pdf', '.txt', '.md', '.zip', '.csv', '.json'],
  image: ['.png', '.jpg', '.jpeg', '.webp'],
};

export const MAX_SIZE_BYTES: Record<ResourceCategory, number> = {
  pkt: 15 * 1024 * 1024, // 15 Mo
  pdf: 20 * 1024 * 1024, // 20 Mo
  support: 20 * 1024 * 1024, // 20 Mo
  image: 5 * 1024 * 1024, // 5 Mo
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

export function sanitizeStorageFileName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 120);
}

export function validateUploadFile(file: File, category: ResourceCategory): string | null {
  const ext = getFileExtension(file.name);
  const allowed = ALLOWED_EXTENSIONS[category];
  if (!allowed.includes(ext)) {
    return `Format non autorisé (${ext || 'sans extension'}). Formats acceptés : ${allowed.join(', ')}.`;
  }
  const maxBytes = MAX_SIZE_BYTES[category];
  if (file.size <= 0) {
    return 'Le fichier sélectionné est vide.';
  }
  if (file.size > maxBytes) {
    return `Fichier trop volumineux (${formatFileSize(file.size)}). Taille maximale autorisée : ${formatFileSize(maxBytes)}.`;
  }
  return null;
}

export function mapStorageError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'storage/unauthorized':
      return 'Accès refusé par les règles Firebase Storage. Vérifiez vos droits et votre session.';
    case 'storage/canceled':
      return 'Téléversement annulé.';
    case 'storage/object-not-found':
      return 'Le fichier demandé est introuvable dans Firebase Storage.';
    case 'storage/retry-limit-exceeded':
      return 'Délai réseau dépassé. Vérifiez votre connexion puis réessayez.';
    case 'storage/bucket-not-found':
    case 'storage/unknown':
      return 'Firebase Storage n’est pas encore activé ou configuré sur ce projet. Activez-le dans la console Firebase (Storage → Get Started) et déployez storage.rules.';
    default:
      return error instanceof Error ? error.message : 'Erreur Firebase Storage.';
  }
}

export interface UploadResult {
  storagePath: string;
  downloadURL: string;
  fileName: string;
  format: string;
  sizeBytes: number;
}

export function uploadFileToStorage(params: {
  file: File;
  category: ResourceCategory;
  storagePath: string;
  onProgress?: (percent: number) => void;
}): Promise<UploadResult> {
  const validationError = validateUploadFile(params.file, params.category);
  if (validationError) {
    return Promise.reject(new Error(validationError));
  }

  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, params.storagePath);
    const task = uploadBytesResumable(storageRef, params.file, {
      contentType: params.file.type || 'application/octet-stream',
      customMetadata: {
        originalName: sanitizeStorageFileName(params.file.name),
        category: params.category,
      },
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          params.onProgress?.(pct);
        }
      },
      (err) => {
        reject(new Error(mapStorageError(err)));
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(task.snapshot.ref);
          resolve({
            storagePath: params.storagePath,
            downloadURL,
            fileName: sanitizeStorageFileName(params.file.name),
            format: getFileExtension(params.file.name).replace('.', '').toUpperCase() || 'BIN',
            sizeBytes: params.file.size,
          });
        } catch (err) {
          reject(new Error(mapStorageError(err)));
        }
      }
    );
  });
}

export async function deleteFileFromStorage(storagePath: string): Promise<void> {
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    throw new Error(mapStorageError(err));
  }
}
