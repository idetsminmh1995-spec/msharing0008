import type { Diagnostic } from "../model.js";

export interface XmlElement {
  readonly name: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly XmlNode[];
  readonly text: string;
}

export type XmlNode = XmlElement | string;

export interface XmlParseResult {
  readonly root?: XmlElement;
  readonly diagnostics: readonly Diagnostic[];
}

export interface XmlLimits {
  readonly maxCharacters?: number;
  readonly maxElements?: number;
  readonly maxDepth?: number;
}

const DEFAULT_LIMITS: Required<XmlLimits> = { maxCharacters: 20_000_000, maxElements: 1_000_000, maxDepth: 200 };

type InvalidEntityReporter = (entity: string) => void;

function decodeCodePoint(value: number, entity: string, report: InvalidEntityReporter | undefined): string {
  if (!Number.isInteger(value) || value < 0 || value > 0x10ffff || (value >= 0xd800 && value <= 0xdfff)) {
    report?.(entity);
    return "\uFFFD";
  }
  return String.fromCodePoint(value);
}

function decodeEntities(value: string, report?: InvalidEntityReporter): string {
  return value.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g, (match, entity: string) => {
    if (entity === "amp") return "&";
    if (entity === "lt") return "<";
    if (entity === "gt") return ">";
    if (entity === "quot") return "\"";
    if (entity === "apos") return "'";
    if (entity.startsWith("#x")) return decodeCodePoint(Number.parseInt(entity.slice(2), 16), match, report);
    return decodeCodePoint(Number.parseInt(entity.slice(1), 10), match, report);
  });
}

function parseAttributes(source: string, report?: InvalidEntityReporter): Record<string, string> {
  const attributes: Record<string, string> = {};
  const pattern = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for (const match of source.matchAll(pattern)) {
    attributes[match[1]!] = decodeEntities(match[2] ?? match[3] ?? "", report);
  }
  return attributes;
}

export function parseXml(source: string, limits: XmlLimits = {}): XmlParseResult {
  const settings = { ...DEFAULT_LIMITS, ...limits };
  const diagnostics: Diagnostic[] = [];
  const invalidEntities = new Set<string>();
  const reportEntity = (entity: string): void => { invalidEntities.add(entity); };
  if (source.length > settings.maxCharacters) {
    return { diagnostics: [{ code: "XML_TOO_LARGE", severity: "error", message: `XML exceeds ${settings.maxCharacters} characters` }] };
  }
  const stack: { element: XmlElement; children: (XmlElement | string)[]; text: string }[] = [];
  let root: XmlElement | undefined;
  let elements = 0;
  let depth = 0;
  let index = 0;
  const tokenPattern = /<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<\/?[^>]+>|[^<]+/g;
  for (const match of source.matchAll(tokenPattern)) {
    const token = match[0];
    if (token.startsWith("<!--") || token.startsWith("<?") || token.startsWith("<!DOCTYPE")) continue;
    if (token.startsWith("<![CDATA[")) {
      const text = token.slice(9, -3);
      if (stack.length > 0) stack[stack.length - 1]!.text += text;
      else if (text.trim().length > 0) diagnostics.push({ code: "XML_TEXT_OUTSIDE_ROOT", severity: "warning", message: "Text outside the root element was ignored" });
      continue;
    }
    if (token.startsWith("</")) {
      const name = token.slice(2, -1).trim().split(/\s+/)[0] ?? "";
      const current = stack.pop();
      if (current === undefined) {
        diagnostics.push({ code: "XML_UNEXPECTED_CLOSE", severity: "error", message: `Unexpected closing tag </${name}>` });
        continue;
      }
      if (current.element.name !== name) {
        diagnostics.push({ code: "XML_MISMATCHED_CLOSE", severity: "error", message: `Expected </${current.element.name}> but found </${name}>` });
      }
      depth = Math.max(0, depth - 1);
      const completed: XmlElement = { ...current.element, children: current.children, text: current.text };
      const parent = stack[stack.length - 1];
      if (parent === undefined) root = completed;
      else parent.children.push(completed);
      continue;
    }
    if (token.startsWith("<")) {
      const selfClosing = /\/>$/.test(token);
      const body = token.slice(1, selfClosing ? -2 : -1).trim();
      const space = body.search(/\s/);
      const name = space === -1 ? body : body.slice(0, space);
      const attributes = space === -1 ? {} : parseAttributes(body.slice(space + 1), reportEntity);
      elements += 1;
      if (elements > settings.maxElements) {
        diagnostics.push({ code: "XML_TOO_MANY_ELEMENTS", severity: "error", message: `XML exceeds ${settings.maxElements} elements` });
        return { ...(root === undefined ? {} : { root }), diagnostics };
      }
      const element: XmlElement = { name, attributes, children: [], text: "" };
      if (selfClosing) {
        const parent = stack[stack.length - 1];
        if (parent === undefined) root = element;
        else parent.children.push(element);
        continue;
      }
      stack.push({ element, children: [], text: "" });
      depth += 1;
      if (depth > settings.maxDepth) {
        diagnostics.push({ code: "XML_TOO_DEEP", severity: "error", message: `XML exceeds ${settings.maxDepth} levels` });
        return { ...(root === undefined ? {} : { root }), diagnostics };
      }
      continue;
    }
    if (stack.length > 0) stack[stack.length - 1]!.text += decodeEntities(token, reportEntity);
    else if (token.trim().length > 0) diagnostics.push({ code: "XML_TEXT_OUTSIDE_ROOT", severity: "warning", message: "Text outside the root element was ignored" });
  }
  for (const entity of invalidEntities) {
    diagnostics.push({ code: "XML_INVALID_ENTITY", severity: "warning", message: `Invalid XML character reference ${entity} was replaced with U+FFFD` });
  }
  if (stack.length > 0) diagnostics.push({ code: "XML_UNCLOSED_ELEMENT", severity: "error", message: `Unclosed XML element ${stack[stack.length - 1]!.element.name}` });
  if (root === undefined) diagnostics.push({ code: "XML_NO_ROOT", severity: "error", message: "XML has no root element" });
  return { ...(root === undefined ? {} : { root }), diagnostics };
}

export function localName(name: string): string {
  const colon = name.indexOf(":");
  return colon === -1 ? name : name.slice(colon + 1);
}

export function child(element: XmlElement | undefined, name: string): XmlElement | undefined {
  if (element === undefined) return undefined;
  return element.children.find((node): node is XmlElement => typeof node !== "string" && localName(node.name) === name);
}

export function children(element: XmlElement | undefined, name: string): XmlElement[] {
  if (element === undefined) return [];
  return element.children.filter((node): node is XmlElement => typeof node !== "string" && localName(node.name) === name);
}

export function descendants(element: XmlElement | undefined, name: string): XmlElement[] {
  if (element === undefined) return [];
  const found: XmlElement[] = [];
  for (const node of element.children) {
    if (typeof node === "string") continue;
    if (localName(node.name) === name) found.push(node);
    found.push(...descendants(node, name));
  }
  return found;
}

export function textOf(element: XmlElement | undefined): string {
  if (element === undefined) return "";
  return `${element.text}${element.children.map((node) => typeof node === "string" ? node : textOf(node)).join("")}`.trim();
}

export function attribute(element: XmlElement | undefined, name: string): string | undefined {
  return element?.attributes[name];
}
