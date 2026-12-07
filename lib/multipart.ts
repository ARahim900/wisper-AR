// Builds the body of a file upload ("multipart/form-data") by hand.
//
// Why by hand: the upload is one audio file and a few short settings.
// Writing the bytes ourselves keeps the request identical on every
// platform and lets the tests check it. One file, no imports.

export type UploadFile = {
  field: string;
  filename: string;
  contentType: string;
  bytes: Uint8Array;
};

export function buildMultipart(
  fields: Record<string, string>,
  file: UploadFile,
  boundary: string,
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  let head = "";
  for (const [name, value] of Object.entries(fields)) {
    head += `--${boundary}\r\ncontent-disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`;
  }
  head +=
    `--${boundary}\r\ncontent-disposition: form-data; name="${file.field}"; filename="${file.filename}"\r\n` +
    `content-type: ${file.contentType}\r\n\r\n`;

  const start = encoder.encode(head);
  const end = encoder.encode(`\r\n--${boundary}--\r\n`);
  const body = new Uint8Array(start.length + file.bytes.length + end.length);
  body.set(start, 0);
  body.set(file.bytes, start.length);
  body.set(end, start.length + file.bytes.length);
  return body;
}

// A boundary is a marker line that must not appear inside the content.
export function newBoundary(): string {
  return `----wisper${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}
