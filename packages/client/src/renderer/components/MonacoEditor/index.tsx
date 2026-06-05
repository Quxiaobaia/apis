/**
 * MonacoEditor wrapper - Replaces AceEditor
 */
import React from 'react';
import Editor from '@monaco-editor/react';

interface MonacoEditorProps {
  language?: string;
  value?: string;
  height?: string;
  readOnly?: boolean;
  onChange?: (value: string | undefined) => void;
}

const MonacoEditor: React.FC<MonacoEditorProps> = ({
  language = 'json',
  value = '',
  height = '300px',
  readOnly = false,
  onChange,
}) => {
  return (
    <Editor
      height={height}
      language={language}
      value={value}
      options={{
        readOnly,
        minimap: { enabled: false },
        fontSize: 13,
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        automaticLayout: true,
        tabSize: 2,
      }}
      onChange={onChange}
      theme="vs-dark"
    />
  );
};

export default MonacoEditor;
