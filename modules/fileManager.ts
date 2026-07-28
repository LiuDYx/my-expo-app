// modules/fileManager.ts
import * as FileSystem from 'expo-file-system/legacy';

export const SHARED_IMAGE_DIR_NAME = 'GermanCards_Images';
export const SANDBOX_DIR_NAME = 'GermanCards_Sandbox';
export const CARD_INDEX_FILE_NAME = 'card_index.json';

/** User-facing shared folder (exposed via Files / iTunes file sharing). */
export const SHARED_IMAGE_DIR = `${FileSystem.documentDirectory}${SHARED_IMAGE_DIR_NAME}/`;

/**
 * Private app sandbox for imported card images + index metadata.
 * Uses cacheDirectory so it is NOT exposed by UIFileSharingEnabled.
 */
export const SANDBOX_DIR = `${FileSystem.cacheDirectory}${SANDBOX_DIR_NAME}/`;

export const CARD_INDEX_PATH = `${SANDBOX_DIR}${CARD_INDEX_FILE_NAME}`;

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

export interface SandboxImageFile {
  name: string;
  uri: string;
}

export interface CardResource {
  name: string;
  /** Absolute file URI inside the app sandbox. */
  uri: string;
  comments: string;
}

export interface CardIndex {
  cards: CardResource[];
  updatedAt: string;
}

function isImageFile(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase();
  return !!ext && IMAGE_EXTENSIONS.includes(ext);
}

async function ensureDir(dirPath: string): Promise<void> {
  const info = await FileSystem.getInfoAsync(dirPath);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dirPath, { intermediates: true });
  }
}

/**
 * Ensure the shared (exposed) folder and private sandbox both exist.
 */
export async function initDirectories(): Promise<void> {
  console.log(`[fileManager] Shared: ${SHARED_IMAGE_DIR}`);
  console.log(`[fileManager] Sandbox: ${SANDBOX_DIR}`);
  await ensureDir(SHARED_IMAGE_DIR);
  await ensureDir(SANDBOX_DIR);
}

/**
 * List image files currently present in the shared / exposed folder.
 */
export async function listSharedImageFiles(): Promise<SandboxImageFile[]> {
  await ensureDir(SHARED_IMAGE_DIR);
  const fileNames = await FileSystem.readDirectoryAsync(SHARED_IMAGE_DIR);
  return fileNames.filter(isImageFile).map((name) => ({
    name,
    uri: `${SHARED_IMAGE_DIR}${name}`,
  }));
}

/**
 * Load previously saved card index from the app sandbox.
 * Returns an empty list when no index exists yet.
 */
export async function loadCardIndex(): Promise<CardResource[]> {
  try {
    await ensureDir(SANDBOX_DIR);
    const info = await FileSystem.getInfoAsync(CARD_INDEX_PATH);
    if (!info.exists) {
      console.log('[fileManager] No sandbox card index yet.');
      return [];
    }

    const raw = await FileSystem.readAsStringAsync(CARD_INDEX_PATH);
    const parsed = JSON.parse(raw) as CardIndex;
    const cards = Array.isArray(parsed?.cards) ? parsed.cards : [];

    // Rebuild absolute URIs in case documentDirectory path changes between updates.
    return cards
      .filter((card) => card?.name)
      .map((card) => ({
        name: card.name,
        comments: card.comments || '',
        uri: `${SANDBOX_DIR}${card.name}`,
      }));
  } catch (error) {
    console.error('[fileManager] Failed to load card index:', error);
    return [];
  }
}

/**
 * Persist full card resource list into the sandbox index file.
 */
export async function saveCardIndex(cards: CardResource[]): Promise<void> {
  await ensureDir(SANDBOX_DIR);
  const payload: CardIndex = {
    cards: cards.map((card) => ({
      name: card.name,
      comments: card.comments,
      // Store relative-friendly absolute path; loadCardIndex rewrites on read.
      uri: `${SANDBOX_DIR}${card.name}`,
    })),
    updatedAt: new Date().toISOString(),
  };

  await FileSystem.writeAsStringAsync(CARD_INDEX_PATH, JSON.stringify(payload, null, 2));
  console.log(`[fileManager] Saved ${cards.length} card(s) to sandbox index.`);
}

/**
 * Copy a shared image into the private sandbox (overwrite if present).
 */
export async function importSharedImageToSandbox(fileName: string): Promise<string> {
  await ensureDir(SANDBOX_DIR);
  const source = `${SHARED_IMAGE_DIR}${fileName}`;
  const destination = `${SANDBOX_DIR}${fileName}`;
  await FileSystem.copyAsync({ from: source, to: destination });
  return destination;
}

/**
 * Names already stored in the sandbox index.
 */
export function getCachedCardNames(cards: CardResource[]): Set<string> {
  return new Set(cards.map((card) => card.name));
}
