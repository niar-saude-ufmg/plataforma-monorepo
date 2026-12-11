import { z } from 'zod';

export const projectStartSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título do projeto.'),
  source: z.enum(['blank', 'text', 'docx']),
  text: z.string(),
  file: z.instanceof(File).nullable(),
}).superRefine(({ source, text, file }, context) => {
  if (source === 'text' && !text.trim()) {
    context.addIssue({ code: 'custom', path: ['text'], message: 'Informe o texto do projeto.' });
  }
  if (source === 'docx' && !file) {
    context.addIssue({ code: 'custom', path: ['file'], message: 'Selecione um arquivo .docx.' });
  }
  if (source === 'docx' && file && !file.name.toLowerCase().endsWith('.docx')) {
    context.addIssue({ code: 'custom', path: ['file'], message: 'Selecione um arquivo no formato .docx.' });
  }
});

export const projectTitleSchema = z.string().trim().min(1, 'Informe o título do projeto.');
