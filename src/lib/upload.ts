import { auth } from './firebase';

export interface UploadResult {
  url: string;
  kind: 'video' | 'image';
  bytes: number;
  mimeType: string;
}

export async function uploadMediaFile(
  file: File | Blob,
  mimeType: string,
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('يجب تسجيل الدخول أولاً لرفع الملفات.');
  }

  const token = await currentUser.getIdToken();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload', true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', mimeType || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Type', mimeType || 'application/octet-stream');

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && parsed.url) {
          resolve(parsed as UploadResult);
        } else {
          reject(new Error(parsed.error || 'تعذر رفع الملف إلى الخادم.'));
        }
      } catch {
        reject(new Error('استجابة غير متوقعة أثناء الرفع.'));
      }
    };

    xhr.onerror = () => reject(new Error('انقطع الاتصال أثناء رفع الملف.'));
    xhr.send(file);
  });
}

export function extractVideoMetadata(
  file: File
): Promise<{ durationSeconds: number; isVertical: boolean; autoThumbnailBlob: Blob | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.src = '';
    };

    video.onloadeddata = () => {
      const durationSeconds = Number.isFinite(video.duration) ? Math.max(1, Math.round(video.duration)) : 1;
      const isVertical = video.videoHeight > video.videoWidth;
      const seekPoint = Math.min(1, durationSeconds * 0.15);

      const finishWithoutThumb = () => {
        cleanup();
        resolve({ durationSeconds, isVertical, autoThumbnailBlob: null });
      };

      const captureTimer = window.setTimeout(finishWithoutThumb, 2500);

      video.onseeked = () => {
        window.clearTimeout(captureTimer);
        try {
          const canvas = document.createElement('canvas');
          const maxW = 960;
          const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
          canvas.width = Math.max(320, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(180, Math.round(video.videoHeight * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finishWithoutThumb();
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              cleanup();
              resolve({ durationSeconds, isVertical, autoThumbnailBlob: blob });
            },
            'image/jpeg',
            0.84
          );
        } catch {
          finishWithoutThumb();
        }
      };

      try {
        video.currentTime = seekPoint;
      } catch {
        window.clearTimeout(captureTimer);
        finishWithoutThumb();
      }
    };

    video.onerror = () => {
      cleanup();
      resolve({ durationSeconds: 1, isVertical: false, autoThumbnailBlob: null });
    };
  });
}
