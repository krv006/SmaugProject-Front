import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  editor,
  languages,
  Range,
  KeyCode,
  KeyMod,
} from "monaco-editor/esm/vs/editor/editor.api";
import "monaco-editor/esm/vs/basic-languages/sql/sql.contribution";
import "monaco-editor/esm/vs/editor/browser/coreCommands.js";
import "monaco-editor/esm/vs/editor/contrib/bracketMatching/browser/bracketMatching.js";
import "monaco-editor/esm/vs/editor/contrib/clipboard/browser/clipboard.js";
import "monaco-editor/esm/vs/editor/contrib/find/browser/findController.js";
import "monaco-editor/esm/vs/editor/contrib/linesOperations/browser/linesOperations.js";
import "monaco-editor/esm/vs/editor/contrib/snippet/browser/snippetController2.js";
import "monaco-editor/esm/vs/editor/contrib/suggest/browser/suggestController.js";
import "monaco-editor/esm/vs/editor/contrib/tokenization/browser/tokenization.js";
import "monaco-editor/esm/vs/editor/contrib/toggleTabFocusMode/browser/toggleTabFocusMode.js";
import "monaco-editor/esm/vs/base/browser/ui/codicons/codiconStyles.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker.js?worker";
import { useTheme } from "@/shared/theme";
import type { SchemaOut, SourceEngine } from "@/shared/api";
import { qualifiedIdentifier } from "./model";
import { useLabels } from "./labels";

const browser = globalThis as typeof globalThis & {
  MonacoEnvironment?: import("monaco-editor").Environment;
};
browser.MonacoEnvironment = {
  ...browser.MonacoEnvironment,
  getWorker: () => new EditorWorker(),
};

const palette = {
  light: {
    base: "vs",
    background: "#ffffff",
    fg: "#18181b",
    muted: "#63636e",
    line: "#f4f4f5",
    selection: "#dbeafe",
    accent: "4338CA",
    string: "15803D",
    number: "9A3412",
  },
  dark: {
    base: "vs-dark",
    background: "#18181b",
    fg: "#f4f4f5",
    muted: "#a1a1aa",
    line: "#202024",
    selection: "#312e81",
    accent: "A5B4FC",
    string: "86EFAC",
    number: "FDBA74",
  },
} as const;
for (const [theme, p] of Object.entries(palette)) {
  editor.defineTheme("smaug-" + theme, {
    base: p.base,
    inherit: true,
    colors: {
      "editor.background": p.background,
      "editor.foreground": p.fg,
      "editorLineNumber.foreground": p.muted,
      "editor.lineHighlightBackground": p.line,
      "editor.selectionBackground": p.selection,
      "editorWidget.background": p.line,
      "editorSuggestWidget.background": p.line,
      "editorSuggestWidget.selectedBackground": p.selection,
      "editorSuggestWidget.selectedForeground": p.fg,
      "editorSuggestWidget.highlightForeground": "#" + p.accent,
    },
    rules: [
      { token: "keyword", foreground: p.accent },
      { token: "string", foreground: p.string },
      { token: "number", foreground: p.number },
    ],
  });
}

const keywords = [
  "SELECT",
  "WITH",
  "AS",
  "FROM",
  "WHERE",
  "GROUP BY",
  "HAVING",
  "ORDER BY",
  "ASC",
  "DESC",
  "LIMIT",
  "OFFSET",
  "TOP",
  "FETCH NEXT",
  "DISTINCT",
  "JOIN",
  "LEFT JOIN",
  "INNER JOIN",
  "ON",
  "UNION ALL",
  "AND",
  "OR",
  "NOT",
  "NULL",
  "IS NULL",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "COUNT",
  "AVG",
  "MIN",
  "MAX",
  "SUM",
  "OVER",
  "PARTITION BY",
];

export type EditorHandle = { insert: (text: string) => void; find: () => void };
type Props = {
  value: string;
  engine?: SourceEngine;
  schemas: SchemaOut[];
  onChange: (value: string) => void;
  onSelection: (value: string) => void;
  onExecute: (selected: string, editorText: string) => void;
};

function suggestions(
  model: editor.ITextModel,
  position: import("monaco-editor").Position,
  schemas: SchemaOut[],
  engine?: SourceEngine,
) {
  const word = model.getWordUntilPosition(position);
  const range = new Range(
    position.lineNumber,
    word.startColumn,
    position.lineNumber,
    word.endColumn,
  );
  const prefix = word.word.toLowerCase();
  const qualifier = model
    .getLineContent(position.lineNumber)
    .slice(0, word.startColumn - 1)
    .match(/([\w$]+)\.$/)?.[1]
    ?.toLowerCase();
  const result: languages.CompletionItem[] = [];
  const seen = new Set<string>();
  const add = (
    label: string,
    insertText: string,
    kind: languages.CompletionItemKind,
    detail?: string,
    parent?: string,
  ) => {
    if (
      result.length >= 250 ||
      !label.toLowerCase().includes(prefix) ||
      (qualifier && parent?.toLowerCase() !== qualifier)
    )
      return;
    const key = kind + ":" + label + ":" + insertText;
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ label, insertText, kind, detail, range, filterText: label });
  };
  if (!qualifier)
    for (const keyword of keywords)
      add(keyword, keyword, languages.CompletionItemKind.Keyword);
  if (!engine) return result;
  const quote = (...parts: string[]) => qualifiedIdentifier(engine, ...parts);
  for (const schema of schemas) {
    if (schema.name)
      add(schema.name, quote(schema.name), languages.CompletionItemKind.Module);
    for (const table of schema.tables) {
      add(
        table.name,
        qualifier ? quote(table.name) : quote(schema.name, table.name),
        table.type === "view"
          ? languages.CompletionItemKind.Interface
          : languages.CompletionItemKind.Struct,
        schema.name,
        schema.name,
      );
      for (const field of table.columns)
        add(
          field.name,
          qualifier ? quote(field.name) : quote(table.name, field.name),
          languages.CompletionItemKind.Field,
          [schema.name, table.name, field.db_type].filter(Boolean).join(" · "),
          table.name,
        );
    }
  }
  return result;
}

const SqlEditor = forwardRef<EditorHandle, Props>(
  function SqlEditor(props, ref) {
    const { l } = useLabels();
    const ariaLabel = l("editor");
    const { resolved } = useTheme();
    const host = useRef<HTMLDivElement>(null);
    const instance = useRef<editor.IStandaloneCodeEditor>();
    const current = useRef(props);
    const updating = useRef(false);
    const [position, setPosition] = useState({
      lineNumber: 1,
      column: 1,
      count: 0,
    });
    useLayoutEffect(() => {
      current.current = props;
    });
    useEffect(() => {
      const model = editor.createModel(current.current.value, "sql");
      const code = editor.create(host.current!, {
        model,
        automaticLayout: true,
        editContext: false,
        fontFamily: '"JetBrains Mono Variable", monospace',
        fontSize: 13,
        lineHeight: 22,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        tabSize: 2,
        insertSpaces: true,
        padding: { top: 10, bottom: 10 },
        bracketPairColorization: { enabled: true },
        renderLineHighlight: "all",
        glyphMargin: false,
        folding: false,
        wordBasedSuggestions: "off",
        suggest: { showWords: false },
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
        ariaLabel: "SQL",
      });
      instance.current = code;
      const provider = languages.registerCompletionItemProvider("sql", {
        triggerCharacters: ["."],
        provideCompletionItems(activeModel, position) {
          if (activeModel !== model) return { suggestions: [] };
          const state = current.current;
          return {
            suggestions: suggestions(
              model,
              position,
              state.schemas,
              state.engine,
            ),
          };
        },
      });
      const selectionText = () => {
        const selection = code.getSelection();
        return selection && !selection.isEmpty()
          ? model.getValueInRange(selection)
          : "";
      };
      const subscriptions = [
        code.onDidChangeModelContent(() => {
          if (!updating.current) current.current.onChange(model.getValue());
        }),
        code.onDidChangeCursorSelection(() => {
          const value = selectionText();
          const cursor = code.getPosition();
          if (cursor) setPosition({ ...cursor, count: value.length });
          current.current.onSelection(value);
        }),
        code.addAction({
          id: "smaug.sql.run",
          label: "Run SQL",
          keybindings: [KeyMod.CtrlCmd | KeyCode.Enter],
          run: () => {
            code.trigger("smaug.sql", "hideSuggestWidget", null);
            current.current.onExecute(selectionText(), model.getValue());
          },
        }),
      ];
      return () => {
        for (const item of subscriptions) item.dispose();
        provider.dispose();
        code.dispose();
        model.dispose();
        instance.current = undefined;
      };
    }, []);
    useEffect(() => {
      const model = instance.current?.getModel();
      if (!model || model.getValue() === props.value) return;
      updating.current = true;
      model.setValue(props.value);
      updating.current = false;
    }, [props.value]);
    useEffect(() => {
      editor.setTheme("smaug-" + resolved);
    }, [resolved]);
    useEffect(() => {
      instance.current?.updateOptions({ ariaLabel });
    }, [ariaLabel]);
    useEffect(() => {
      instance.current?.trigger("schema", "hideSuggestWidget", null);
    }, [props.schemas, props.engine]);
    useImperativeHandle(
      ref,
      () => ({
        insert(text) {
          const code = instance.current;
          const range = code?.getSelection();
          if (!code || !range) return;
          code.pushUndoStop();
          code.executeEdits("schema", [
            { range, text, forceMoveMarkers: true },
          ]);
          code.pushUndoStop();
          code.focus();
        },
        find() {
          instance.current?.focus();
          void instance.current?.getAction("actions.find")?.run();
        },
      }),
      [],
    );
    return (
      <div
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface"
        data-editor-theme={resolved}
      >
        <div ref={host} className="min-h-0 min-w-0 flex-1" />
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 border-t px-3 py-1 font-mono text-xs text-muted-foreground">
          <span>
            {l("line")} {position.lineNumber} · {l("column")} {position.column}
          </span>
          {position.count > 0 && (
            <span>
              {l("selected")} {position.count}
            </span>
          )}
          <span>SQL</span>
        </div>
      </div>
    );
  },
);

export default SqlEditor;
