import React, { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { basicSetup } from 'codemirror';
import { MySQL, PostgreSQL, sql } from '@codemirror/lang-sql';
import { TableSchema } from '../types';

export type ThemeMode = 'light' | 'dark';

interface SqlEditorProps {
  value: string;
  onChange: (val: string) => void;
  onRun: () => void;
  onVerify?: () => void;
  schema: TableSchema[];
  theme: ThemeMode;
  dialect?: 'mysql' | 'postgres';
}

const lightHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#2a5696', fontWeight: '600' },
  { tag: [t.string, t.special(t.string)], color: '#475569' },
  { tag: [t.number, t.bool, t.null], color: '#334155' },
  { tag: [t.function(t.variableName), t.operatorKeyword], color: '#3b6eb8' },
  { tag: t.comment, color: '#94a3b8', fontStyle: 'italic' },
  { tag: t.operator, color: '#64748b' },
  { tag: t.punctuation, color: '#64748b' },
  { tag: t.variableName, color: '#0f172a' },
  { tag: t.propertyName, color: '#1e293b' },
]);

const darkHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#8ab4e8', fontWeight: '500' },
  { tag: [t.string, t.special(t.string)], color: '#b4c5dc' },
  { tag: [t.number, t.bool, t.null], color: '#c4cdd9' },
  { tag: [t.function(t.variableName), t.operatorKeyword], color: '#9ec0eb' },
  { tag: t.comment, color: '#647084', fontStyle: 'italic' },
  { tag: t.operator, color: '#8b95a5' },
  { tag: t.punctuation, color: '#788396' },
  { tag: t.variableName, color: '#e2e6ec' },
  { tag: t.propertyName, color: '#d0d7e2' },
]);

export const SqlEditor: React.FC<SqlEditorProps> = ({
  value,
  onChange,
  onRun,
  onVerify,
  schema,
  theme,
  dialect = 'mysql',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const onVerifyRef = useRef(onVerify);

  onChangeRef.current = onChange;
  onRunRef.current = onRun;
  onVerifyRef.current = onVerify;

  const schemaKey = schema
    .map((tInfo) => `${tInfo.name}:${tInfo.columns.map((c) => c.name).join(',')}`)
    .join('|');

  useEffect(() => {
    if (!hostRef.current) return;

    const schemaObj: Record<string, string[]> = {};
    for (const tbl of schema) {
      schemaObj[tbl.name] = tbl.columns.map((c) => c.name);
    }

    const runKeymap = keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          onRunRef.current();
          return true;
        },
      },
      {
        key: 'Mod-Shift-Enter',
        run: () => {
          if (onVerifyRef.current) onVerifyRef.current();
          return true;
        },
      },
    ]);

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString());
      }
    });

    const isDark = theme === 'dark';
    const editorTheme = EditorView.theme(
      {
        '&': {
          backgroundColor: isDark ? '#11141b' : '#f8fafc',
          color: isDark ? '#e2e6ec' : '#0f172a',
        },
        '.cm-matchingBracket': {
          backgroundColor: isDark
            ? 'rgba(138, 180, 232, 0.2)'
            : 'rgba(59, 110, 184, 0.16)',
          color: isDark ? '#ffffff' : '#0f172a',
        },
      },
      { dark: isDark }
    );

    const state = EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        sql({
          dialect: dialect === 'postgres' ? PostgreSQL : MySQL,
          schema: schemaObj,
          upperCaseKeywords: true,
        }),
        editorTheme,
        syntaxHighlighting(isDark ? darkHighlight : lightHighlight),
        runKeymap,
        updateListener,
        EditorView.lineWrapping,
      ],
    });

    const view = new EditorView({
      state,
      parent: hostRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schemaKey, theme, dialect]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return <div ref={hostRef} className="w-full h-full overflow-hidden" />;
};
