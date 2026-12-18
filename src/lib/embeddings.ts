import { IS_VERCEL, getModelsDir } from "./db";

export const DEFAULT_EMBEDDING_MODEL =
  process.env.EMBEDDING_MODEL?.trim() || "Xenova/multilingual-e5-small";
export const EMBEDDING_DIM = 384;

export function isLocalEmbeddingEnabled(): boolean {
  return !IS_VERCEL && process.env.DISABLE_LOCAL_EMBEDDING !== "1";
}

type FeatureExtractionPipeline = (
  inputs: string | string[],
  options?: { pooling?: "mean" | "cls" | "none"; normalize?: boolean }
) => Promise<{ data: Float32Array | number[]; dims: number[] }>;

declare global {
  var __sotayEmbedderPromise: Promise<FeatureExtractionPipeline> | undefined;
  var __sotayEmbedderFailedAt: number | undefined;
}

const FAILED_COOLDOWN_MS = 60_000;

async function getEmbedder(allowRetry = false): Promise<FeatureExtractionPipeline | null> {
  if (!isLocalEmbeddingEnabled()) {
    return null;
  }

  if (globalThis.__sotayEmbedderPromise) {
    try {
      return await globalThis.__sotayEmbedderPromise;
    } catch {
      globalThis.__sotayEmbedderPromise = undefined;
    }
  }

  if (
    !allowRetry &&
    globalThis.__sotayEmbedderFailedAt &&
    Date.now() - globalThis.__sotayEmbedderFailedAt < FAILED_COOLDOWN_MS
  ) {
    return null;
  }

  const loadPromise = (async () => {
    const transformers = await import("@huggingface/transformers");
    transformers.env.cacheDir = getModelsDir();
    transformers.env.allowLocalModels = true;

    const extractor = await transformers.pipeline(
      "feature-extraction",
      DEFAULT_EMBEDDING_MODEL,
      { dtype: "q8" }
    );
    return extractor as unknown as FeatureExtractionPipeline;
  })();

  globalThis.__sotayEmbedderPromise = loadPromise;
  try {
    const pipe = await loadPromise;
    globalThis.__sotayEmbedderFailedAt = undefined;
    return pipe;
  } catch (err) {
    console.error(
      "[Embedding] Không thể khởi tạo model embedding:",
      err instanceof Error ? err.message : err
    );
    globalThis.__sotayEmbedderPromise = undefined;
    globalThis.__sotayEmbedderFailedAt = Date.now();
    return null;
  }
}

function toFloat32Vector(raw: Float32Array | number[]): Float32Array {
  return raw instanceof Float32Array ? new Float32Array(raw) : Float32Array.from(raw);
}

/**
 * Tạo vector embedding chuẩn E5 cho một đoạn văn bản nguồn (gắn tiền tố `passage: `).
 */
export async function embedPassage(
  text: string,
  allowRetry = false
): Promise<Float32Array | null> {
  const pipe = await getEmbedder(allowRetry);
  if (!pipe) return null;

  const clean = text.trim().slice(0, 1500);
  if (!clean) return null;

  const out = await pipe(`passage: ${clean}`, { pooling: "mean", normalize: true });
  return toFloat32Vector(out.data);
}

/**
 * Tạo vector embedding theo lô để tối ưu tốc độ index toàn bộ knowledge-base.
 */
export async function embedPassagesBatch(
  texts: string[],
  batchSize = 16,
  allowRetry = false
): Promise<Array<Float32Array | null>> {
  if (texts.length === 0) return [];
  const pipe = await getEmbedder(allowRetry);
  if (!pipe) return texts.map(() => null);

  const results: Array<Float32Array | null> = new Array(texts.length).fill(null);

  for (let start = 0; start < texts.length; start += batchSize) {
    const slice = texts.slice(start, start + batchSize);
    const inputs = slice.map((t) => `passage: ${t.trim().slice(0, 1500)}`);
    const out = await pipe(inputs, { pooling: "mean", normalize: true });
    const dim = out.dims.length >= 2 ? out.dims[out.dims.length - 1] : EMBEDDING_DIM;
    const flat = toFloat32Vector(out.data);

    for (let j = 0; j < slice.length; j++) {
      const vecStart = j * dim;
      if (vecStart + dim <= flat.length) {
        results[start + j] = flat.slice(vecStart, vecStart + dim);
      }
    }
  }

  return results;
}

/**
 * Tạo vector embedding chuẩn E5 cho câu hỏi người dùng (gắn tiền tố `query: `).
 */
export async function embedQuery(query: string): Promise<Float32Array | null> {
  const pipe = await getEmbedder(false);
  if (!pipe) return null;

  const clean = query.trim().slice(0, 600);
  if (!clean) return null;

  const out = await pipe(`query: ${clean}`, { pooling: "mean", normalize: true });
  return toFloat32Vector(out.data);
}

export function float32ToBlob(vec: Float32Array): Uint8Array {
  return new Uint8Array(vec.buffer, vec.byteOffset, vec.byteLength);
}

/**
 * Đọc BLOB từ SQLite thành Float32Array an toàn kể cả khi byteOffset không chia hết cho 4.
 */
export function blobToFloat32(blob: unknown): Float32Array | null {
  if (!blob) return null;
  let bytes: Uint8Array;
  if (blob instanceof Uint8Array) {
    bytes = blob;
  } else if (blob instanceof ArrayBuffer) {
    bytes = new Uint8Array(blob);
  } else {
    return null;
  }

  if (bytes.byteLength === 0 || bytes.byteLength % 4 !== 0) {
    return null;
  }

  // Copy ra buffer mới nếu byteOffset không thẳng hàng 4-byte để tránh RangeError
  const aligned =
    bytes.byteOffset % 4 === 0 ? bytes : Uint8Array.from(bytes);
  return new Float32Array(aligned.buffer, aligned.byteOffset, aligned.byteLength / 4);
}

export function cosineSimilarityNormalized(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}
