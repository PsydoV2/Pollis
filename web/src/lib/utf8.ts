const encoder = new TextEncoder();

/** Byte length as Solidity's `bytes(str).length` sees it. */
export const utf8Length = (str: string) => encoder.encode(str).length;
