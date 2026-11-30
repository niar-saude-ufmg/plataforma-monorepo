import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Readable } from "node:stream";
import { unzipSync } from "fflate";
import { createProjectDocumentsArchive } from "../src/storage/project-document-archive.js";

const consume = async (stream: Readable): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
};

describe("ZIP de documentos por streaming", () => {
  let directory: string;
  beforeAll(async () => { directory = await mkdtemp(join(tmpdir(), "niar-zip-")); });
  afterAll(async () => { await rm(directory, { recursive: true, force: true }); });

  it("preserva conteúdo binário maior que o buffer e nomes Unicode", async () => {
    const content = Buffer.alloc(262144, 223);
    const filePath = join(directory, "arquivo.bin");
    await writeFile(filePath, content);
    const zip = await consume(createProjectDocumentsArchive([{ filePath, entryName: "versão-1/relatório.bin" }]));
    expect(Buffer.from(unzipSync(zip)["versão-1/relatório.bin"])).toEqual(content);
  });

  it("propaga erro se um arquivo desaparecer antes da leitura", async () => {
    await expect(consume(createProjectDocumentsArchive([{ filePath: join(directory, "inexistente"), entryName: "documento" }]))).rejects.toMatchObject({ code: "ENOENT" });
  });
});
