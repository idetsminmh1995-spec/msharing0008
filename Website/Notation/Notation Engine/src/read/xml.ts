import type { Diagnostic } from "../model.js";
import { diagnostic } from "./types.js";

export interface XmlNode {
  readonly name: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly XmlNode[];
  readonly text: string;
}

export interface XmlParseOptions {
  readonly maxDepth?: number;
  readonly maxNodes?: number;
  readonly maxTextBytes?: number;
}

export interface XmlParseResult {
  readonly root?: XmlNode;
  readonly diagnostics: readonly Diagnostic[];
}

class XmlError extends Error {
  readonly code: string;
  readonly path: string | undefined;

  constructor(code: string, message: string, path?: string) {
    super(message);
    this.name = "XmlError";
    this.code = code;
    this.path = path;
  }
}

function localName(name: string): string {
  const index = name.lastIndexOf(":");
  return index >= 0 ? name.slice(index + 1) : name;
}

function decodeEntities(text: string): string {
  let result = "";
  let index = 0;
  while (index < text.length) {
    const amp = text.indexOf("&", index);
    if (amp < 0) {
      result += text.slice(index);
      break;
    }
    result += text.slice(index, amp);
    const semi = text.indexOf(";", amp + 1);
    if (semi < 0) throw new XmlError("MALFORMED_XML", "Unterminated XML entity");
    const entity = text.slice(amp + 1, semi);
    const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
    if (entity in named) {
      result += named[entity];
    } else if (/^#\d+$/.test(entity)) {
      const codePoint = Number(entity.slice(1));
      if (!Number.isFinite(codePoint) || codePoint > 0x10ffff) throw new XmlError("MALFORMED_XML", "Invalid numeric XML entity");
      result += String.fromCodePoint(codePoint);
    } else if (/^#x[0-9a-fA-F]+$/.test(entity)) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      if (!Number.isFinite(codePoint) || codePoint > 0x10ffff) throw new XmlError("MALFORMED_XML", "Invalid numeric XML entity");
      result += String.fromCodePoint(codePoint);
    } else {
      throw new XmlError("MALFORMED_XML", `Unknown XML entity &${entity};`);
    }
    index = semi + 1;
  }
  return result;
}

class Parser {
  private readonly source: string;
  private readonly maxDepth: number;
  private readonly maxNodes: number;
  private readonly maxTextBytes: number;
  private position = 0;
  private nodes = 0;
  private textBytes = 0;

  constructor(source: string, options: XmlParseOptions) {
    this.source = source;
    this.maxDepth = options.maxDepth ?? 100;
    this.maxNodes = options.maxNodes ?? 200_000;
    this.maxTextBytes = options.maxTextBytes ?? 16 * 1024 * 1024;
  }

  parse(): XmlNode {
    if (this.source.charCodeAt(0) === 0xfeff) this.position = 1;
    this.skipMisc();
    if (this.position >= this.source.length) throw new XmlError("MALFORMED_XML", "XML document is empty");
    if (this.source[this.position] !== "<") throw new XmlError("MALFORMED_XML", "XML document must start with an element");
    const root = this.parseElement(0);
    this.skipMisc();
    if (this.position < this.source.length) throw new XmlError("MALFORMED_XML", "Unexpected content after the root element");
    return root;
  }

  private skipMisc(): void {
    for (;;) {
      while (this.position < this.source.length && /\s/.test(this.source[this.position]!)) this.position += 1;
      if (this.source.startsWith("<!--", this.position)) {
        const end = this.source.indexOf("-->", this.position + 4);
        if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated XML comment");
        this.position = end + 3;
        continue;
      }
      if (this.source.startsWith("<?", this.position)) {
        const end = this.source.indexOf("?>", this.position + 2);
        if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated processing instruction");
        this.position = end + 2;
        continue;
      }
      if (this.source.startsWith("<!DOCTYPE", this.position)) {
        throw new XmlError("UNSAFE_XML_DOCTYPE", "DOCTYPE declarations are not accepted");
      }
      if (this.source.startsWith("<!ENTITY", this.position)) {
        throw new XmlError("UNSAFE_XML_ENTITY", "Entity declarations are not accepted");
      }
      return;
    }
  }

  private parseElement(depth: number): XmlNode {
    if (depth > this.maxDepth) throw new XmlError("XML_TOO_DEEP", "XML nesting is too deep");
    if (this.source[this.position] !== "<") throw new XmlError("MALFORMED_XML", "Expected an element");
    if (this.source.startsWith("</", this.position)) throw new XmlError("MALFORMED_XML", "Unexpected closing tag");
    if (this.source.startsWith("<!", this.position)) {
      if (this.source.startsWith("<![CDATA[", this.position)) throw new XmlError("MALFORMED_XML", "CDATA cannot start an element");
      throw new XmlError("MALFORMED_XML", "Unexpected declaration");
    }
    this.position += 1;
    const name = this.parseName();
    const attributes = this.parseAttributes();
    this.nodes += 1;
    if (this.nodes > this.maxNodes) throw new XmlError("XML_TOO_MANY_NODES", "XML has too many nodes");
    if (this.source.startsWith("/>", this.position)) {
      this.position += 2;
      return { name, attributes, children: [], text: "" };
    }
    if (this.source[this.position] !== ">") throw new XmlError("MALFORMED_XML", `Expected > after <${name}>`);
    this.position += 1;
    const children: XmlNode[] = [];
    let text = "";
    for (;;) {
      if (this.position >= this.source.length) throw new XmlError("MALFORMED_XML", `Unclosed element <${name}>`);
      if (this.source.startsWith("</", this.position)) {
        this.position += 2;
        const closeName = this.parseName();
        if (closeName !== name) throw new XmlError("MALFORMED_XML", `Mismatched closing tag </${closeName}> for <${name}>`);
        while (this.position < this.source.length && /\s/.test(this.source[this.position]!)) this.position += 1;
        if (this.source[this.position] !== ">") throw new XmlError("MALFORMED_XML", "Expected > after closing tag");
        this.position += 1;
        return { name, attributes, children, text };
      }
      if (this.source.startsWith("<!--", this.position)) {
        const end = this.source.indexOf("-->", this.position + 4);
        if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated XML comment");
        this.position = end + 3;
        continue;
      }
      if (this.source.startsWith("<![CDATA[", this.position)) {
        const end = this.source.indexOf("]]>", this.position + 9);
        if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated CDATA section");
        const value = this.source.slice(this.position + 9, end);
        this.addText(value.length);
        text += value;
        this.position = end + 3;
        continue;
      }
      if (this.source.startsWith("<?", this.position)) {
        const end = this.source.indexOf("?>", this.position + 2);
        if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated processing instruction");
        this.position = end + 2;
        continue;
      }
      if (this.source[this.position] === "<") {
        children.push(this.parseElement(depth + 1));
        continue;
      }
      const next = this.source.indexOf("<", this.position);
      const end = next < 0 ? this.source.length : next;
      const raw = this.source.slice(this.position, end);
      const decoded = decodeEntities(raw);
      this.addText(decoded.length);
      text += decoded;
      this.position = end;
    }
  }

  private parseName(): string {
    const start = this.position;
    if (this.position >= this.source.length || !/[A-Za-z_]/.test(this.source[this.position]!)) throw new XmlError("MALFORMED_XML", "Invalid XML name");
    this.position += 1;
    while (this.position < this.source.length && /[A-Za-z0-9_.:-]/.test(this.source[this.position]!)) this.position += 1;
    return localName(this.source.slice(start, this.position));
  }

  private parseAttributes(): Record<string, string> {
    const attributes: Record<string, string> = {};
    for (;;) {
      while (this.position < this.source.length && /\s/.test(this.source[this.position]!)) this.position += 1;
      if (this.position >= this.source.length) throw new XmlError("MALFORMED_XML", "Unterminated start tag");
      if (this.source[this.position] === ">" || this.source.startsWith("/>", this.position)) return attributes;
      const name = this.parseName();
      while (this.position < this.source.length && /\s/.test(this.source[this.position]!)) this.position += 1;
      if (this.source[this.position] !== "=") throw new XmlError("MALFORMED_XML", `Expected = after attribute ${name}`);
      this.position += 1;
      while (this.position < this.source.length && /\s/.test(this.source[this.position]!)) this.position += 1;
      const quote = this.source[this.position];
      if (quote !== '"' && quote !== "'") throw new XmlError("MALFORMED_XML", "Attribute value must be quoted");
      this.position += 1;
      const end = this.source.indexOf(quote, this.position);
      if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated attribute value");
      const value = decodeEntities(this.source.slice(this.position, end));
      this.position = end + 1;
      if (name in attributes) throw new XmlError("MALFORMED_XML", `Duplicate attribute ${name}`);
      attributes[name] = value;
    }
  }

  private addText(length: number): void {
    this.textBytes += length;
    if (this.textBytes > this.maxTextBytes) throw new XmlError("XML_TOO_LARGE", "XML text is too large");
  }
}

export function parseXml(source: string, options: XmlParseOptions = {}): XmlParseResult {
  try {
    return { root: new Parser(source, options).parse(), diagnostics: [] };
  } catch (error) {
    if (error instanceof XmlError) return { diagnostics: [diagnostic(error.code, error.message, error.path)] };
    return { diagnostics: [diagnostic("MALFORMED_XML", "XML parsing failed")] };
  }
}

export function child(node: XmlNode | undefined, name: string): XmlNode | undefined {
  return node?.children.find((candidate) => candidate.name === name);
}

export function children(node: XmlNode | undefined, name: string): XmlNode[] {
  return node === undefined ? [] : node.children.filter((candidate) => candidate.name === name);
}

export function textOf(node: XmlNode | undefined): string {
  return node?.text.trim() ?? "";
}

export function numberText(node: XmlNode | undefined): number | undefined {
  const text = textOf(node);
  if (text.length === 0) return undefined;
  const value = Number(text);
  return Number.isFinite(value) ? value : undefined;
}
