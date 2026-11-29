import fs from 'node:fs';
import {
  exportBetaPortfolioHtml,
  exportBetaPortfolioZip,
} from '@beta/core/export-v2';
import { BetaPortfolioDocumentSchema } from '@beta/core/types';

async function main() {
  const stdinRaw = fs.readFileSync(0, 'utf8');
  const raw = JSON.parse(stdinRaw);
  const doc = BetaPortfolioDocumentSchema.parse(raw);
  const inlineHtml = exportBetaPortfolioHtml(doc);
  const zipBlob = await exportBetaPortfolioZip(doc);
  const zipBase64 = Buffer.from(await zipBlob.arrayBuffer()).toString('base64');
  process.stdout.write(JSON.stringify({ inlineHtml, zipBase64 }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
