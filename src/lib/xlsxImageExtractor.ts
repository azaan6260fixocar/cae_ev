import { Product } from '../types';

export interface ExtractedSheetImage {
  id: string;
  sheetName: string;
  rowNumber: number; // 1-indexed spreadsheet row
  colIndex: number;  // 0-indexed column
  mediaPath: string;
  mimeType: string;
  blob: Blob;
  previewDataUrl: string;
  rowTexts: string[];
  matchedProductId: string | null;
  matchReason: string;
  matchConfidence: 'high' | 'medium' | 'none';
}

export interface SheetSummary {
  name: string;
  sheetPath: string;
  imageCount: number;
}

export interface WorkbookExtractionResult {
  sheets: SheetSummary[];
  images: ExtractedSheetImage[];
}

function getMimeType(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() || 'png';
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    case 'bmp':
      return 'image/bmp';
    default:
      return 'image/png';
  }
}

function resolveZipPath(baseDir: string, relativeTarget: string): string {
  if (relativeTarget.startsWith('/')) {
    return relativeTarget.replace(/^\/+/, '');
  }
  const baseParts = baseDir.split('/').filter(Boolean);
  const relParts = relativeTarget.split('/').filter(Boolean);
  for (const part of relParts) {
    if (part === '..') {
      baseParts.pop();
    } else if (part !== '.') {
      baseParts.push(part);
    }
  }
  return baseParts.join('/');
}

function parseXml(xmlText: string): Document {
  return new DOMParser().parseFromString(xmlText, 'application/xml');
}

function parseRels(xmlText: string): Record<string, string> {
  const doc = parseXml(xmlText);
  const map: Record<string, string> = {};
  const rels = doc.getElementsByTagName('Relationship');
  for (let i = 0; i < rels.length; i++) {
    const id = rels[i].getAttribute('Id');
    const target = rels[i].getAttribute('Target');
    if (id && target) map[id] = target;
  }
  return map;
}

function colLettersToIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

/**
 * Compresses an image Blob into a sharp, storage-friendly JPEG data URL.
 */
export async function compressImageBlobToDataUrl(blob: Blob, maxSize = 280, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        if (width >= height) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      // Fallback to FileReader raw data URL
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    };
    img.src = url;
  });
}

function normalizeText(val: string): string {
  return val.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function matchProductForRow(rowTexts: string[], products: Product[]): { productId: string | null; reason: string; confidence: 'high' | 'medium' | 'none' } {
  const cleanedCells = rowTexts.map(t => t.trim()).filter(Boolean);
  if (cleanedCells.length === 0) {
    return { productId: null, reason: 'No text found in row', confidence: 'none' };
  }

  const joined = cleanedCells.join(' ');
  const joinedLower = joined.toLowerCase();

  // 1. Exact SKU match in any cell or parenthetical code like (09c5)
  for (const p of products) {
    const skuLower = p.sku.toLowerCase();
    if (skuLower.length >= 3) {
      if (cleanedCells.some(c => c.toLowerCase() === skuLower)) {
        return { productId: p.id, reason: `SKU match (${p.sku})`, confidence: 'high' };
      }
      const parenCode = `(${skuLower})`;
      if (joinedLower.includes(parenCode)) {
        return { productId: p.id, reason: `Code match ${parenCode}`, confidence: 'high' };
      }
    }
  }

  // 2. Exact Product Name match or high substring match
  const normalizedRow = normalizeText(joined);
  let bestProduct: Product | null = null;
  let bestScore = 0;

  for (const p of products) {
    const normName = normalizeText(p.name);
    if (!normName) continue;
    if (cleanedCells.some(c => normalizeText(c) === normName)) {
      return { productId: p.id, reason: 'Exact name match', confidence: 'high' };
    }

    const nameTokens = normName.split(' ').filter(t => t.length >= 2);
    if (nameTokens.length === 0) continue;
    let hits = 0;
    for (const tok of nameTokens) {
      if (normalizedRow.includes(tok)) hits++;
    }
    const score = hits / nameTokens.length;
    if (score > bestScore) {
      bestScore = score;
      bestProduct = p;
    }
  }

  if (bestProduct && bestScore >= 0.65) {
    return {
      productId: bestProduct.id,
      reason: `Name match (${Math.round(bestScore * 100)}%)`,
      confidence: bestScore >= 0.85 ? 'high' : 'medium',
    };
  }

  // 3. Serial number match (typically first cell like "1", "3.2", "54.2")
  const firstNumericCell = cleanedCells.find(c => /^\d+(\.\d+)?$/.test(c));
  if (firstNumericCell) {
    const serialMatch = products.find(p => p.serial_no === firstNumericCell);
    if (serialMatch) {
      return { productId: serialMatch.id, reason: `Serial #${firstNumericCell}`, confidence: 'medium' };
    }
  }

  return { productId: null, reason: 'Select product manually', confidence: 'none' };
}

/**
 * Extracts all embedded images from an .xlsx workbook (both floating drawing anchors
 * AND Google Sheets / Excel "Insert image in cell" richData / cellimages) and maps
 * each image to its row's text & matching catalog product.
 */
export async function extractImagesFromXlsx(file: File, products: Product[]): Promise<WorkbookExtractionResult> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(file);

  // 1. Parse Shared Strings
  const sharedStrings: string[] = [];
  const ssFile = zip.file('xl/sharedStrings.xml');
  if (ssFile) {
    const ssDoc = parseXml(await ssFile.async('string'));
    const siNodes = ssDoc.getElementsByTagName('si');
    for (let i = 0; i < siNodes.length; i++) {
      const tNodes = siNodes[i].getElementsByTagName('t');
      let combined = '';
      for (let j = 0; j < tNodes.length; j++) {
        combined += tNodes[j].textContent || '';
      }
      sharedStrings.push(combined);
    }
  }

  // 2. Build "Insert image in cell" lookup (Google Sheets & modern Excel)
  // vm (1-indexed) -> metadata.xml rvb index -> rdrichvalue.xml image idx -> richValueRel.xml rId -> xl/media/*
  const vmToMediaPath: Record<number, string> = {};
  const metaFile = zip.file('xl/metadata.xml');
  const richValFile = zip.file('xl/richData/rdrichvalue.xml');
  const richRelFile = zip.file('xl/richData/richValueRel.xml');
  const richRelRelsFile = zip.file('xl/richData/_rels/richValueRel.xml.rels');

  if (metaFile && richValFile && richRelFile && richRelRelsFile) {
    const relRels = parseRels(await richRelRelsFile.async('string'));
    const richRelDoc = parseXml(await richRelFile.async('string'));
    const relEntries = richRelDoc.getElementsByTagName('rel');
    const relIdxToMedia: string[] = [];
    for (let i = 0; i < relEntries.length; i++) {
      const rId =
        relEntries[i].getAttribute('r:id') ||
        relEntries[i].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      if (rId && relRels[rId]) {
        relIdxToMedia.push(resolveZipPath('xl/richData', relRels[rId]));
      } else {
        relIdxToMedia.push('');
      }
    }

    const richValDoc = parseXml(await richValFile.async('string'));
    const rvNodes = richValDoc.getElementsByTagName('rv');
    const rvIdxToMedia: string[] = [];
    for (let i = 0; i < rvNodes.length; i++) {
      const vNodes = rvNodes[i].getElementsByTagName('v');
      let mediaPath = '';
      if (vNodes.length > 0) {
        const localIdx = parseInt(vNodes[0].textContent || '-1', 10);
        if (!Number.isNaN(localIdx) && relIdxToMedia[localIdx]) {
          mediaPath = relIdxToMedia[localIdx];
        }
      }
      rvIdxToMedia.push(mediaPath);
    }

    const metaDoc = parseXml(await metaFile.async('string'));
    const rvbNodes = metaDoc.getElementsByTagName('*');
    const rvbIndices: number[] = [];
    for (let i = 0; i < rvbNodes.length; i++) {
      if (rvbNodes[i].localName === 'rvb') {
        const idxAttr = rvbNodes[i].getAttribute('i');
        if (idxAttr !== null) rvbIndices.push(parseInt(idxAttr, 10));
      }
    }

    // Also map valueMetadata bk -> rc/@v (0-indexed into rvbIndices)
    const vmParent = Array.from(metaDoc.getElementsByTagName('*')).find(el => el.localName === 'valueMetadata');
    if (vmParent) {
      const bkNodes = Array.from(vmParent.children).filter(el => el.localName === 'bk');
      bkNodes.forEach((bk, zeroIdx) => {
        const rc = Array.from(bk.children).find(el => el.localName === 'rc');
        const vIdx = rc ? parseInt(rc.getAttribute('v') || String(zeroIdx), 10) : zeroIdx;
        const rvIdx = rvbIndices[vIdx] ?? vIdx;
        if (rvIdxToMedia[rvIdx]) {
          vmToMediaPath[zeroIdx + 1] = rvIdxToMedia[rvIdx];
        }
      });
    } else {
      rvbIndices.forEach((rvIdx, zeroIdx) => {
        if (rvIdxToMedia[rvIdx]) {
          vmToMediaPath[zeroIdx + 1] = rvIdxToMedia[rvIdx];
        }
      });
    }
  }

  // 3. Parse Workbook sheets
  const wbFile = zip.file('xl/workbook.xml');
  const wbRelsFile = zip.file('xl/_rels/workbook.xml.rels');
  if (!wbFile || !wbRelsFile) {
    throw new Error('Invalid .xlsx file: missing workbook metadata.');
  }

  const wbRels = parseRels(await wbRelsFile.async('string'));
  const wbDoc = parseXml(await wbFile.async('string'));
  const sheetNodes = wbDoc.getElementsByTagName('sheet');

  const sheets: SheetSummary[] = [];
  const extractedImages: ExtractedSheetImage[] = [];

  for (let s = 0; s < sheetNodes.length; s++) {
    const sheetName = sheetNodes[s].getAttribute('name') || `Sheet ${s + 1}`;
    const rId =
      sheetNodes[s].getAttribute('r:id') ||
      sheetNodes[s].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    if (!rId || !wbRels[rId]) continue;

    const sheetPath = resolveZipPath('xl', wbRels[rId]);
    const sheetFile = zip.file(sheetPath);
    if (!sheetFile) continue;

    const sheetDoc = parseXml(await sheetFile.async('string'));

    // Extract text per row (1-indexed) and detect vm (in-cell) images
    const rowTextMap: Record<number, string[]> = {};
    const inCellAnchors: { rowNumber: number; colIndex: number; mediaPath: string }[] = [];

    const rowNodes = sheetDoc.getElementsByTagName('row');
    for (let r = 0; r < rowNodes.length; r++) {
      const rowNum = parseInt(rowNodes[r].getAttribute('r') || String(r + 1), 10);
      const texts: string[] = [];
      const cells = rowNodes[r].getElementsByTagName('c');

      for (let c = 0; c < cells.length; c++) {
        const cell = cells[c];
        const ref = cell.getAttribute('r') || '';
        const type = cell.getAttribute('t');
        const vmAttr = cell.getAttribute('vm');

        if (vmAttr) {
          const vmNum = parseInt(vmAttr, 10);
          if (vmToMediaPath[vmNum]) {
            inCellAnchors.push({
              rowNumber: rowNum,
              colIndex: colLettersToIndex(ref),
              mediaPath: vmToMediaPath[vmNum],
            });
          }
        }

        let cellVal = '';
        if (type === 's') {
          const vNode = cell.getElementsByTagName('v')[0];
          const idx = parseInt(vNode?.textContent || '-1', 10);
          if (!Number.isNaN(idx) && sharedStrings[idx] !== undefined) {
            cellVal = sharedStrings[idx];
          }
        } else if (type === 'inlineStr') {
          const tNodes = cell.getElementsByTagName('t');
          for (let t = 0; t < tNodes.length; t++) {
            cellVal += tNodes[t].textContent || '';
          }
        } else {
          const vNode = cell.getElementsByTagName('v')[0];
          if (vNode?.textContent) cellVal = vNode.textContent;
        }

        if (cellVal.trim()) texts.push(cellVal.trim());
      }

      if (texts.length > 0) {
        rowTextMap[rowNum] = texts;
      }
    }

    // Extract floating drawing anchors (xl/worksheets/_rels/sheetN.xml.rels -> xl/drawings/drawingM.xml)
    const floatingAnchors: { rowNumber: number; colIndex: number; mediaPath: string }[] = [];
    const sheetDir = sheetPath.substring(0, sheetPath.lastIndexOf('/'));
    const sheetFileName = sheetPath.substring(sheetPath.lastIndexOf('/') + 1);
    const sheetRelsPath = `${sheetDir}/_rels/${sheetFileName}.rels`;
    const sheetRelsFile = zip.file(sheetRelsPath);

    if (sheetRelsFile) {
      const sheetRels = parseRels(await sheetRelsFile.async('string'));
      const drawingTargets = Object.values(sheetRels).filter(t => t.includes('drawing'));

      for (const target of drawingTargets) {
        const drawingPath = resolveZipPath(sheetDir, target);
        const drawingFile = zip.file(drawingPath);
        if (!drawingFile) continue;

        const drawingDir = drawingPath.substring(0, drawingPath.lastIndexOf('/'));
        const drawingFileName = drawingPath.substring(drawingPath.lastIndexOf('/') + 1);
        const drawingRelsFile = zip.file(`${drawingDir}/_rels/${drawingFileName}.rels`);
        if (!drawingRelsFile) continue;

        const drawingRels = parseRels(await drawingRelsFile.async('string'));
        const drawingDoc = parseXml(await drawingFile.async('string'));

        const allNodes = drawingDoc.getElementsByTagName('*');
        for (let i = 0; i < allNodes.length; i++) {
          const node = allNodes[i];
          if (node.localName !== 'twoCellAnchor' && node.localName !== 'oneCellAnchor') continue;

          let fromRow = -1;
          let fromCol = 0;
          let embedId: string | null = null;

          const descendants = node.getElementsByTagName('*');
          let insideFrom = false;
          for (let d = 0; d < descendants.length; d++) {
            const el = descendants[d];
            if (el.localName === 'from') {
              insideFrom = true;
              const fromChildren = el.children;
              for (let fc = 0; fc < fromChildren.length; fc++) {
                if (fromChildren[fc].localName === 'row') {
                  fromRow = parseInt(fromChildren[fc].textContent || '-1', 10);
                } else if (fromChildren[fc].localName === 'col') {
                  fromCol = parseInt(fromChildren[fc].textContent || '0', 10);
                }
              }
            } else if (el.localName === 'blip') {
              embedId =
                el.getAttribute('r:embed') ||
                el.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed');
            }
          }

          if (insideFrom && fromRow >= 0 && embedId && drawingRels[embedId]) {
            floatingAnchors.push({
              rowNumber: fromRow + 1, // convert 0-indexed anchor row to 1-indexed spreadsheet row
              colIndex: fromCol,
              mediaPath: resolveZipPath(drawingDir, drawingRels[embedId]),
            });
          }
        }
      }
    }

    const allAnchors = [...inCellAnchors, ...floatingAnchors].sort((a, b) => a.rowNumber - b.rowNumber);
    let sheetImgCount = 0;

    for (let idx = 0; idx < allAnchors.length; idx++) {
      const anchor = allAnchors[idx];
      const mediaFile = zip.file(anchor.mediaPath);
      if (!mediaFile) continue;

      const mimeType = getMimeType(anchor.mediaPath);
      const arrayBuf = await mediaFile.async('arraybuffer');
      const blob = new Blob([arrayBuf], { type: mimeType });
      const previewDataUrl = await compressImageBlobToDataUrl(blob, 280, 0.78);

      // Sometimes floating images slightly overlap the row above or below; check exact row first, then adjacent
      const rowTexts =
        rowTextMap[anchor.rowNumber] ||
        rowTextMap[anchor.rowNumber + 1] ||
        rowTextMap[anchor.rowNumber - 1] ||
        [];

      const match = matchProductForRow(rowTexts, products);

      extractedImages.push({
        id: `${s}_${anchor.rowNumber}_${idx}`,
        sheetName,
        rowNumber: anchor.rowNumber,
        colIndex: anchor.colIndex,
        mediaPath: anchor.mediaPath,
        mimeType,
        blob,
        previewDataUrl,
        rowTexts,
        matchedProductId: match.productId,
        matchReason: match.reason,
        matchConfidence: match.confidence,
      });
      sheetImgCount++;
    }

    sheets.push({
      name: sheetName,
      sheetPath,
      imageCount: sheetImgCount,
    });
  }

  return {
    sheets,
    images: extractedImages,
  };
}
