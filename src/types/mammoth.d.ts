declare module "mammoth/mammoth.browser.min.js" {
  interface Result {
    value: string;
    messages: { type: string; message: string }[];
  }
  export function extractRawText(input: { arrayBuffer: ArrayBuffer }): Promise<Result>;
}
