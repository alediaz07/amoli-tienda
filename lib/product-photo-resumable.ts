export const RESUMABLE_CHUNK_BYTES = 6 * 1024 * 1024;

export async function uploadResumablePhoto({
  endpoint, token, bucket, path, blob, onProgress,
}: {
  endpoint: string;
  token: string;
  bucket: string;
  path: string;
  blob: Blob;
  onProgress?: (bytes: number) => void;
}) {
  const { Upload } = await import("tus-js-client");

  return new Promise<void>((resolve, reject) => {
    const upload = new Upload(blob, {
      endpoint,
      headers: {
        authorization: `Bearer ${token}`,
        ...(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ? { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY } : {}),
      },
      metadata: { bucketName: bucket, objectName: path, contentType: blob.type, cacheControl: "31536000" },
      fingerprint: async () => `amoli-photo:${endpoint}:${bucket}:${path}`,
      retryDelays: [0, 1000, 3000, 5000, 10000],
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: RESUMABLE_CHUNK_BYTES,
      onError: reject,
      onSuccess: () => resolve(),
      onProgress,
    });

    void upload.findPreviousUploads().then((previous) => {
      if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
      upload.start();
    }).catch(reject);
  });
}
