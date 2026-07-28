// modules/dataFetcher.ts
import * as FileSystem from 'expo-file-system/legacy';
import {
  CardResource,
  getCachedCardNames,
  importSharedImageToSandbox,
  initDirectories,
  listSharedImageFiles,
  loadCardIndex,
  saveCardIndex,
} from './fileManager';

export interface ImageItem {
  name: string;
  uri: string;
  comments: string;
}

/**
 * Decode mixed "pseudo-big-endian / true little-endian" EXIF text bytes.
 */
function decodeTwistedBytes(uint8Array: Uint8Array): string {
  let result = '';
  const len = uint8Array.length;

  for (let i = 0; i < len - 1; i += 2) {
    const b1 = uint8Array[i];
    const b2 = uint8Array[i + 1];
    const realCharCode = (b2 << 8) | b1;

    if (realCharCode === 0x0000) break;
    if (realCharCode > 0x001f && realCharCode !== 0xfffd) {
      result += String.fromCharCode(realCharCode);
    }
  }

  return result
    .replace(/\[.*?\]/g, '')
    .replace(/\uFFFD/g, '')
    .trim();
}

/**
 * Extract a Windows XP EXIF text tag from a JPEG buffer.
 */
function parseExifTagFromBuffer(arrayBuffer: ArrayBuffer, targetTag: number): string | null {
  const dataView = new DataView(arrayBuffer);
  const uint8Array = new Uint8Array(arrayBuffer);
  const length = arrayBuffer.byteLength;

  if (dataView.getUint16(0, false) !== 0xffd8) return null;

  let offset = 2;
  while (offset < length - 4) {
    const marker = dataView.getUint16(offset, false);
    const blockLength = dataView.getUint16(offset + 2, false);

    if (marker === 0xffe1) {
      const exifHeaderOffset = offset + 4;
      if (dataView.getUint32(exifHeaderOffset, false) === 0x45786966) {
        const tiffHeaderOffset = exifHeaderOffset + 6;
        const byteOrder = dataView.getUint16(tiffHeaderOffset, false);
        const isLittleEndian = byteOrder === 0x4949;

        const firstIFDOffset = dataView.getUint32(tiffHeaderOffset + 4, isLittleEndian);
        let dirOffset = tiffHeaderOffset + firstIFDOffset;

        if (dirOffset >= length) return null;

        const entriesCount = dataView.getUint16(dirOffset, isLittleEndian);
        dirOffset += 2;

        for (let i = 0; i < entriesCount; i++) {
          const tagId = dataView.getUint16(dirOffset, isLittleEndian);
          const count = dataView.getUint32(dirOffset + 4, isLittleEndian);
          const valueOffset = dataView.getUint32(dirOffset + 8, isLittleEndian);

          if (tagId === targetTag) {
            let dataTrueStart = valueOffset + tiffHeaderOffset;

            if (dataTrueStart + count > length) {
              dataTrueStart = dirOffset + 8;
            }

            const rawBytes = uint8Array.subarray(dataTrueStart, dataTrueStart + count);
            const cleanedText = decodeTwistedBytes(rawBytes);
            if (
              cleanedText &&
              (cleanedText.includes('源') ||
                cleanedText.includes('德语') ||
                cleanedText.includes('追溯'))
            ) {
              return cleanedText;
            }
          }
          dirOffset += 12;
        }
      }
      break;
    }
    offset += 2 + blockLength;
  }
  return null;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function readFileArrayBuffer(fileUri: string): Promise<ArrayBuffer> {
  const base64 = await FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return base64ToArrayBuffer(base64);
}

async function extractCommentsFromImage(fileUri: string, fileName: string): Promise<string> {
  const pureName = fileName.replace(/\.[^/.]+$/, '');
  const fallback = `【${pureName}】\n未能在该图片的底层物理二进制数据流中拦截到“源自...”等词根信息。`;

  try {
    const arrayBuffer = await readFileArrayBuffer(fileUri);
    let extractedText = parseExifTagFromBuffer(arrayBuffer, 0x9c9b);
    if (!extractedText) {
      extractedText = parseExifTagFromBuffer(arrayBuffer, 0x9c9c);
    }
    if (extractedText) {
      console.log(`✨ [EXIF] Decoded comments for "${fileName}"`);
      return extractedText;
    }
  } catch (error) {
    console.warn(`[dataFetcher] EXIF parse failed for ${fileName}:`, error);
  }

  return fallback;
}

async function importNewCard(fileName: string): Promise<CardResource> {
  console.log(`[dataFetcher] Importing new card: ${fileName}`);
  const sandboxUri = await importSharedImageToSandbox(fileName);
  const comments = await extractCommentsFromImage(sandboxUri, fileName);
  return {
    name: fileName,
    uri: sandboxUri,
    comments,
  };
}

/**
 * Load German cards with incremental sandbox caching:
 * 1. Read existing card resources from the app sandbox.
 * 2. Compare names with files in the shared exposed folder.
 * 3. Only import / parse / save cards that are new.
 */
async function isSandboxFilePresent(card: CardResource): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(card.uri);
    return !!info.exists;
  } catch {
    return false;
  }
}

export async function fetchGermanImages(): Promise<ImageItem[]> {
  try {
    await initDirectories();

    const cachedCards = await loadCardIndex();
    console.log(`[dataFetcher] Sandbox index has ${cachedCards.length} card(s).`);

    // Drop index entries whose sandbox image file is missing (e.g. cache cleared).
    const validCached: CardResource[] = [];
    const missingCachedNames: string[] = [];
    for (const card of cachedCards) {
      if (await isSandboxFilePresent(card)) {
        validCached.push(card);
      } else {
        missingCachedNames.push(card.name);
      }
    }

    const cachedNames = getCachedCardNames(validCached);
    const sharedFiles = await listSharedImageFiles();
    console.log(`[dataFetcher] Shared folder has ${sharedFiles.length} image(s).`);

    const newFiles = sharedFiles.filter(
      (file) => !cachedNames.has(file.name) || missingCachedNames.includes(file.name)
    );
    console.log(`[dataFetcher] Cards to import (new or missing): ${newFiles.length}`);

    let allCards = [...validCached];
    let indexDirty = missingCachedNames.length > 0;

    if (newFiles.length > 0) {
      const imported: CardResource[] = [];
      for (const file of newFiles) {
        try {
          // Avoid duplicates if we are re-importing a missing cached name.
          allCards = allCards.filter((card) => card.name !== file.name);
          imported.push(await importNewCard(file.name));
        } catch (error) {
          console.error(`[dataFetcher] Failed to import ${file.name}:`, error);
        }
      }

      if (imported.length > 0) {
        allCards = [...allCards, ...imported];
        indexDirty = true;
      }
    } else if (validCached.length === 0) {
      console.log('[dataFetcher] No shared images and no sandbox cache yet.');
    } else {
      console.log('[dataFetcher] No new cards — using sandbox cache only.');
    }

    if (indexDirty) {
      await saveCardIndex(allCards);
    }

    // Stable order by file name for consistent sidebar display.
    allCards.sort((a, b) => a.name.localeCompare(b.name, 'zh'));

    return allCards.map((card) => ({
      name: card.name,
      uri: card.uri,
      comments: card.comments,
    }));
  } catch (error) {
    console.error('[dataFetcher] fetchGermanImages failed:', error);
    return [];
  }
}
