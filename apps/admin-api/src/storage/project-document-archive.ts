import { createReadStream, type ReadStream } from "node:fs";
import { once } from "node:events";
import { PassThrough } from "node:stream";
import { Zip, ZipPassThrough } from "fflate";

export type ArchiveDocument = { filePath: string; entryName: string };

/** Streams existing files without persisting a ZIP or loading all documents into memory. */
export const createProjectDocumentsArchive = (documents: ArchiveDocument[]): PassThrough => {
  const output = new PassThrough();
  let input: ReadStream | undefined;
  const zip = new Zip((error, chunk, final) => {
    if (error) output.destroy(error);
    else if (!output.destroyed) {
      output.write(chunk);
      if (final) output.end();
    }
  });
  output.once("close", () => {
    input?.destroy();
    zip.terminate();
  });
  const pump = async () => {
    for (const document of documents) {
      if (output.destroyed) return;
      const entry = new ZipPassThrough(document.entryName);
      zip.add(entry);
      input = createReadStream(document.filePath);
      for await (const chunk of input) {
        if (output.destroyed) return;
        entry.push(chunk, false);
        if (output.writableNeedDrain) await once(output, "drain");
      }
      entry.push(new Uint8Array(0), true);
    }
    zip.end();
  };
  queueMicrotask(() => { void pump().catch((error: Error) => output.destroy(error)); });
  return output;
};
